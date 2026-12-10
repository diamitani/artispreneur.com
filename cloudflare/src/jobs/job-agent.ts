/**
 * JobAgent: one Durable Object (Cloudflare Agents SDK) per artist. It owns
 * that artist's background jobs in its own SQLite database and starts one
 * Cloudflare Workflow per job. Every read is scoped to the artist because
 * the instance *is* the artist (addressed by user id), and the router
 * re-checks the user id on each call.
 */
import { Agent } from "agents";
import type { Env } from "../env";
import type { JobMeta, JobResult, JobRun } from "../../../lib/agent/job-contract";
import type { LoopProgress } from "./loop";

export type JobState = "queued" | "running" | "succeeded" | "failed" | "cancelled";
const TERMINAL: readonly JobState[] = ["succeeded", "failed", "cancelled"];

export interface StartJobInput {
  jobId: string;
  userId: string;
  agentKind: string;
  idempotencyKey: string;
  run: JobRun;
  meta: JobMeta;
}

export interface JobView {
  jobId: string;
  userId: string;
  agentKind: string;
  state: JobState;
  progress: number;
  step: number;
  maxSteps: number;
  label: string;
  title: string | null;
  result: JobResult | null;
  error: string | null;
  callbackDelivered: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface JobPayload {
  jobId: string;
  userId: string;
  agentKind: string;
  run: JobRun;
  meta: JobMeta;
}

type Row = {
  id: string; user_id: string; agent_kind: string; idem: string; state: string; progress: number; step: number;
  max_steps: number; label: string; title: string | null; payload: string; result: string | null; error: string | null;
  callback_ok: number; created_at: string; updated_at: string;
};

export const JOB_WORKFLOW_BINDING = "AGENT_JOB_WORKFLOW";

export class JobAgent extends Agent<Env> {
  private schemaReady = false;

  private ensureSchema() {
    if (this.schemaReady) return;
    this.sql`CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, agent_kind TEXT NOT NULL, idem TEXT NOT NULL UNIQUE,
      state TEXT NOT NULL, progress REAL NOT NULL DEFAULT 0, step INTEGER NOT NULL DEFAULT 0,
      max_steps INTEGER NOT NULL DEFAULT 0, label TEXT NOT NULL DEFAULT 'Queued', title TEXT,
      payload TEXT NOT NULL, result TEXT, error TEXT, callback_ok INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`;
    this.schemaReady = true;
  }

  private row(jobId: string): Row | null {
    this.ensureSchema();
    return this.sql<Row>`SELECT * FROM jobs WHERE id = ${jobId}`[0] ?? null;
  }

  private view(r: Row): JobView {
    return {
      jobId: r.id,
      userId: r.user_id,
      agentKind: r.agent_kind,
      state: r.state as JobState,
      progress: r.progress,
      step: r.step,
      maxSteps: r.max_steps,
      label: r.label,
      title: r.title,
      result: r.result ? (JSON.parse(r.result) as JobResult) : null,
      error: r.error,
      callbackDelivered: r.callback_ok === 1,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  /** Idempotent: the same idempotency key returns the existing job. */
  async startJob(input: StartJobInput): Promise<{ jobId: string; state: JobState; created: boolean }> {
    this.ensureSchema();
    const existing = this.sql<Row>`SELECT * FROM jobs WHERE idem = ${input.idempotencyKey} OR id = ${input.jobId}`[0];
    if (existing) return { jobId: existing.id, state: existing.state as JobState, created: false };
    if (input.idempotencyKey.startsWith("artie:") && (!Number.isSafeInteger(input.meta.enqueueBy) || input.meta.enqueueBy! < Date.now())) {
      throw new Error("artie_enqueue_deadline_expired");
    }
    const now = new Date().toISOString();
    const payload: JobPayload = { jobId: input.jobId, userId: input.userId, agentKind: input.agentKind, run: input.run, meta: input.meta };
    this.sql`INSERT INTO jobs (id, user_id, agent_kind, idem, state, max_steps, label, title, payload, created_at, updated_at)
      VALUES (${input.jobId}, ${input.userId}, ${input.agentKind}, ${input.idempotencyKey}, 'queued', ${input.run.maxSteps},
              'Queued', ${input.meta.title ?? null}, ${JSON.stringify(payload)}, ${now}, ${now})`;
    try {
      await this.runWorkflow(JOB_WORKFLOW_BINDING, { jobId: input.jobId, userId: input.userId }, {
        id: input.jobId,
        metadata: { userId: input.userId, agentKind: input.agentKind },
      });
    } catch (err) {
      if (input.idempotencyKey.startsWith("artie:")) {
        // A workflow start may have succeeded despite a lost acknowledgement.
        // Preserve the row for late completion or operator reconciliation.
        throw err;
      }
      this.sql`DELETE FROM jobs WHERE id = ${input.jobId}`;
      throw err;
    }
    return { jobId: input.jobId, state: "queued", created: true };
  }

  async getJob(jobId: string): Promise<JobView | null> {
    const r = this.row(jobId);
    return r ? this.view(r) : null;
  }

  async listJobs(limit = 20): Promise<JobView[]> {
    this.ensureSchema();
    const n = Math.min(100, Math.max(1, Math.floor(limit)));
    return this.sql<Row>`SELECT * FROM jobs ORDER BY created_at DESC LIMIT ${n}`.map((r) => this.view(r));
  }

  // ---- called by AgentJobWorkflow (RPC) ----

  async getJobPayload(jobId: string): Promise<JobPayload | null> {
    const r = this.row(jobId);
    return r ? (JSON.parse(r.payload) as JobPayload) : null;
  }

  /** Returns false when the job is already finished or cancelled (the workflow then stops). */
  async markRunning(jobId: string): Promise<boolean> {
    const r = this.row(jobId);
    if (!r || TERMINAL.includes(r.state as JobState)) return false;
    this.sql`UPDATE jobs SET state = 'running', label = 'Starting', updated_at = ${new Date().toISOString()} WHERE id = ${jobId}`;
    return true;
  }

  async recordProgress(jobId: string, p: LoopProgress): Promise<void> {
    this.ensureSchema();
    this.sql`UPDATE jobs SET progress = ${p.percent}, step = ${p.step}, label = ${p.label.slice(0, 160)},
      updated_at = ${new Date().toISOString()} WHERE id = ${jobId} AND state = 'running'`;
  }

  async completeJob(jobId: string, result: JobResult): Promise<void> {
    this.ensureSchema();
    this.sql`UPDATE jobs SET state = 'succeeded', progress = 1, step = ${result.steps}, label = 'Done',
      result = ${JSON.stringify(result)}, updated_at = ${new Date().toISOString()} WHERE id = ${jobId} AND state != 'cancelled'`;
  }

  async failJob(jobId: string, error: string): Promise<void> {
    this.ensureSchema();
    this.sql`UPDATE jobs SET state = 'failed', label = 'Failed', error = ${error.slice(0, 500)},
      updated_at = ${new Date().toISOString()} WHERE id = ${jobId} AND state IN ('queued', 'running')`;
  }

  async markCallbackDelivered(jobId: string): Promise<void> {
    this.ensureSchema();
    this.sql`UPDATE jobs SET callback_ok = 1 WHERE id = ${jobId}`;
  }

  async cancelJob(jobId: string): Promise<JobView | null> {
    const r = this.row(jobId);
    if (!r) return null;
    if (!TERMINAL.includes(r.state as JobState)) {
      this.sql`UPDATE jobs SET state = 'cancelled', label = 'Cancelled', updated_at = ${new Date().toISOString()} WHERE id = ${jobId}`;
      try {
        await this.terminateWorkflow(jobId);
      } catch (err) {
        // Already finished on the Workflows side: the row above is the truth.
        console.warn(JSON.stringify({ event: "terminate_failed", jobId, error: err instanceof Error ? err.message : String(err) }));
      }
    }
    return this.getJob(jobId);
  }

  async onWorkflowError(_workflowName: string, workflowId: string, error: string): Promise<void> {
    await this.failJob(workflowId, error || "The job stopped with an error.");
  }
}
