/**
 * SkillRunAgent — a persistent, durable agent on Cloudflare (Agents SDK).
 *
 * One Durable Object per run. Plain-English: each run gets its own tiny
 * always-available computer with its own database (SQLite). The run's whole
 * record is saved after every step with `setState`, and the next step is
 * queued with `schedule()` (a Durable Object alarm). If Cloudflare restarts
 * the machine mid-step, the alarm fires again and the run picks up from the
 * last saved step. Nothing is lost and nothing is double-charged, because a
 * finished step is never re-run.
 *
 * It only ever writes a REVIEW DRAFT. It has no tools: it cannot send,
 * post, save to the Library, or pay. The artist approves or rejects.
 */
import { Agent } from "agents";
import type { Env } from "../env";
import { createDrafter, createJudge } from "../llm";
import {
  PAUSED,
  advance,
  afterFailure,
  approve,
  createRun,
  publicView,
  reject,
  resume,
  RunInputError,
  type RunRecord,
  type StartInput,
} from "./run-engine";

/** Workers RPC does not keep custom error classes across the Durable Object
 * boundary, so input errors come back as data the Worker re-throws. */
export type RunError = { error: "invalid_run"; message: string };
function asRunError(err: unknown): RunError {
  if (err instanceof RunInputError) return { error: "invalid_run", message: err.message };
  throw err;
}

interface RunState {
  run: RunRecord | null;
}

export class SkillRunAgent extends Agent<Env, RunState> {
  initialState: RunState = { run: null };

  private save(run: RunRecord) {
    this.setState({ run });
    // A small audit trail in the agent's own SQLite, one row per step.
    this.sql`CREATE TABLE IF NOT EXISTS run_log (at TEXT NOT NULL, phase TEXT NOT NULL, note TEXT NOT NULL)`;
    const last = run.events[run.events.length - 1];
    if (last) this.sql`INSERT INTO run_log (at, phase, note) VALUES (${last.at}, ${last.step}, ${last.note})`;
  }

  /** RPC: start a run. Idempotent — calling twice returns the same run. */
  async start(input: StartInput) {
    if (this.state.run) return publicView(this.state.run);
    let run: RunRecord;
    try {
      run = createRun(input);
    } catch (err) {
      return asRunError(err);
    }
    this.save(run);
    await this.schedule(0, "step");
    return publicView(run);
  }

  /** Alarm callback: run one step, save, queue the next. */
  async step() {
    const current = this.state.run;
    if (!current || PAUSED.has(current.phase)) return;
    const env = this.env;
    await this.keepAliveWhile(async () => {
      try {
        const next = await advance(current, {
          draft: createDrafter({ apiKey: env.AI_GATEWAY_API_KEY, primary: env.MODEL_PRIMARY, fallback: env.MODEL_FALLBACK }),
          judge: createJudge({ apiKey: env.AI_GATEWAY_API_KEY, primary: env.MODEL_PRIMARY, judgeModel: env.JUDGE_MODEL }) ?? undefined,
        });
        this.save(next);
        if (!PAUSED.has(next.phase)) await this.schedule(0, "step");
      } catch (err) {
        const { run, retryInSeconds } = afterFailure(current, err);
        this.save(run);
        if (retryInSeconds !== null) await this.schedule(retryInSeconds, "step");
      }
    });
  }

  /** RPC: read the run. */
  async getRun() {
    return this.state.run ? publicView(this.state.run) : null;
  }

  /** RPC: the artist (via artispreneur.com) approves the draft. */
  async approveRun(reviewer: string) {
    if (!this.state.run) return null;
    let run: RunRecord;
    try {
      run = approve(this.state.run, reviewer);
    } catch (err) {
      return asRunError(err);
    }
    this.save(run);
    return publicView(run);
  }

  /** RPC: the artist rejects the draft. */
  async rejectRun(reviewer: string, reason: string) {
    if (!this.state.run) return null;
    let run: RunRecord;
    try {
      run = reject(this.state.run, reviewer, reason);
    } catch (err) {
      return asRunError(err);
    }
    this.save(run);
    return publicView(run);
  }

  /** RPC: resume a run that failed (e.g. after a model outage). */
  async retryRun() {
    if (!this.state.run) return null;
    let run: RunRecord;
    try {
      run = resume(this.state.run);
    } catch (err) {
      return asRunError(err);
    }
    this.save(run);
    await this.schedule(0, "step");
    return publicView(run);
  }
}
