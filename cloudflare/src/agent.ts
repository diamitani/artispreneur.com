/**
 * The Durable Object shell. Thin on purpose: all behavior lives in src/core
 * (pure TS, tested in Node). One instance per (agent, artist), so each
 * artist's runs, approvals and ticket nonces are isolated in their own SQLite.
 */
import { Agent } from "agents";
import type { Env } from "./env";
import { houseModelClient, modelClientFromEnv, pinsDefaultModel } from "./core/model";
import { analyticsSink, consoleSink, createEmitter } from "./core/observability";
import { approveRun, executeRun, readRun, type RunContext } from "./core/run";
import { STATE_NAMESPACES, createTableSql } from "./core/state-schema";
import type { CheckRecord, EngineResult, RunRecord, RunRequest, RunStore } from "./core/types";
import { getAgent } from "./registry";

interface RunRow {
  run_id: string; agent: string; skill: string; artist_hash: string; status: string; goal: string;
  facts: string; draft: string; checks_json: string; error_code: string | null; trace_id: string;
  model: string; created_at: number; updated_at: number;
}

export class ArtispreneurAgent extends Agent<Env> {
  async onStart(): Promise<void> {
    for (const ns of STATE_NAMESPACES) this.ctx.storage.sql.exec(createTableSql(ns));
    this.prune(Date.now());
  }

  private prune(now: number): void {
    for (const ns of STATE_NAMESPACES) {
      const cutoff = now - ns.retentionDays * 86_400_000;
      this.ctx.storage.sql.exec(`DELETE FROM ${ns.table} WHERE ${ns.retentionColumn} < ?`, cutoff);
    }
  }

  private store(): RunStore {
    const sql = this.sql.bind(this);
    const toRun = (r: RunRow): RunRecord => ({
      runId: r.run_id, agent: r.agent, skill: r.skill, artistHash: r.artist_hash, status: r.status as RunRecord["status"],
      goal: r.goal, facts: r.facts, draft: r.draft, checks: JSON.parse(r.checks_json) as CheckRecord[],
      errorCode: r.error_code, traceId: r.trace_id, model: r.model, createdAt: r.created_at, updatedAt: r.updated_at,
    });
    return {
      claimNonce: (nonce, now) => {
        const hit = sql<{ nonce: string }>`SELECT nonce FROM ticket_nonces WHERE nonce = ${nonce}`;
        if (hit.length) return false;
        sql`INSERT INTO ticket_nonces (nonce, used_at) VALUES (${nonce}, ${now})`;
        return true;
      },
      insertRun: (r) => {
        sql`INSERT INTO runs (run_id, agent, skill, artist_hash, status, goal, facts, draft, checks_json, error_code, trace_id, model, created_at, updated_at)
            VALUES (${r.runId}, ${r.agent}, ${r.skill}, ${r.artistHash}, ${r.status}, ${r.goal}, ${r.facts}, ${r.draft},
                    ${JSON.stringify(r.checks)}, ${r.errorCode}, ${r.traceId}, ${r.model}, ${r.createdAt}, ${r.updatedAt})`;
      },
      getRun: (id) => {
        const rows = sql<RunRow>`SELECT * FROM runs WHERE run_id = ${id}`;
        return rows.length ? toRun(rows[0]) : null;
      },
      updateRun: (r) => {
        sql`UPDATE runs SET status = ${r.status}, draft = ${r.draft}, checks_json = ${JSON.stringify(r.checks)},
            error_code = ${r.errorCode}, updated_at = ${r.updatedAt} WHERE run_id = ${r.runId}`;
      },
      insertApproval: (id, at) => {
        sql`INSERT OR REPLACE INTO approvals (run_id, approved_at) VALUES (${id}, ${at})`;
      },
    };
  }

  private deps(slug: string, pool?: "house") {
    const agent = getAgent(slug);
    if (!agent) throw new Error(`unknown agent ${slug}`);
    const house = pool === "house";
    // The house endpoint and own (ollama) endpoints serve only their one model.
    const defaultModel = house ? (this.env.HOUSE_MODEL ?? "").trim() : this.env.DEFAULT_MODEL;
    const pinModel = house || pinsDefaultModel(this.env);
    const model = pinModel ? defaultModel : (agent.model ?? defaultModel);
    return {
      agent,
      store: this.store(),
      model: house ? houseModelClient(this.env) : modelClientFromEnv(this.env),
      emit: createEmitter(agent.id, [consoleSink, analyticsSink(this.env.AGENT_EVENTS, { population: agent.population, model })]),
      env: { defaultModel, pinModel },
      now: () => Date.now(),
      uuid: () => crypto.randomUUID(),
    };
  }

  /** RPC entry points. Called only by src/index.ts after the ticket is verified. */
  async handleRun(slug: string, ctx: RunContext, body: RunRequest): Promise<EngineResult> {
    this.prune(Date.now());
    return executeRun(this.deps(slug, body.pool === "house" ? "house" : undefined), body, ctx);
  }
  async handleApprove(slug: string, runId: string, ctx: RunContext): Promise<EngineResult> {
    return approveRun(this.deps(slug), runId, ctx);
  }
  async handleRead(slug: string, runId: string, ctx: RunContext): Promise<EngineResult> {
    return readRun(this.deps(slug), runId, ctx);
  }
}
