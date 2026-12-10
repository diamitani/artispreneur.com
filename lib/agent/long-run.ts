/**
 * Long-running agent jobs: the backend seam (Agent Standard §1 step 4, §6.3).
 *
 * Today every chat turn runs inline in /api/chat (streamText, up to
 * CHAT_MAX_DURATION_SECONDS). Jobs that outgrow one request (multi-desk
 * campaigns, batch exports, always-on per-artist agents) will run on a
 * durable backend behind this interface, so the chat route and tools don't
 * change when the backend does:
 *
 *   - "inline"                     the current request (not durable, no status)
 *   - "vercel-workflow"            TODO: Vercel Workflow ("use workflow"/"use step"),
 *                                  needs withWorkflow() in next.config and the
 *                                  chat loop split into steps; not added in phase 1
 *   - "cloudflare-durable-object"  the agents Worker (cloudflare/, src/jobs): a
 *                                  Cloudflare Agents SDK Durable Object per artist
 *                                  + one Cloudflare Workflow per job (HMAC-signed
 *                                  HTTP contract below)
 *
 * /api/chat hands long work (EPK builds, file generation, multi-step runs,
 * explicit "background job") to start() when LONG_RUN_BACKEND=cloudflare;
 * otherwise everything stays inline, exactly as before.
 */
import type { JobMeta, JobResult, JobRun } from "./job-contract";
import { MIN_SECRET_LENGTH, signRequest } from "./job-signing";
import { agentsRuntimeSecret, agentsRuntimeUrl } from "./runtime-config";

export type LongRunBackendId = "inline" | "vercel-workflow" | "cloudflare-durable-object";

export interface LongRunJob {
  /** Artispreneur user id; the backend must scope every read to it. */
  userId: string;
  /** Agent kind (main, business, press, release, booking, content, outreach). */
  agentKind: string;
  skillSlug?: string;
  /** The artist's request and any confirmed context; never credentials. */
  input: { prompt: string; attachmentIds?: string[]; context?: Record<string, unknown> };
  /** Idempotency key: the same key never starts two jobs. */
  idempotencyKey: string;
  /** The full agent run (system prompt, history, model, tool specs). Without it the backend uses the agent's soul + prompt. */
  run?: JobRun;
  /** Echoed back on tool calls and the completion callback. */
  meta?: JobMeta;
}

export type LongRunState = "queued" | "running" | "waiting_for_approval" | "succeeded" | "failed" | "cancelled";

export interface LongRunStatus {
  jobId: string;
  state: LongRunState;
  /** 0–1 when the backend knows. */
  progress?: number;
  /** Library item / file ids the job saved (the only proof of delivery). */
  outputs?: { kind: "library_item" | "file"; id: string }[];
  error?: string;
  updatedAt: string;
  /** Model turns finished so far, and the cap. */
  step?: number;
  maxSteps?: number;
  /** One plain-English line about what the agent is doing now. */
  label?: string;
  title?: string;
  agentKind?: string;
  /** Present once the job succeeded: the reply text, files and usage. */
  result?: JobResult;
}

export interface LongRunBackend {
  readonly id: LongRunBackendId;
  /** True when jobs survive the request that started them. */
  readonly durable: boolean;
  start(job: LongRunJob): Promise<{ jobId: string }>;
  status(jobId: string, userId: string): Promise<LongRunStatus>;
  cancel(jobId: string, userId: string): Promise<void>;
}

export class LongRunUnavailableError extends Error {}
/** The Worker rejects these statuses before it starts any job. */
export class LongRunRejectedError extends LongRunUnavailableError {}
export class ArtieJobAbsentError extends LongRunUnavailableError {}

/** The current behaviour: the work happens inside the chat request itself. */
export const inlineBackend: LongRunBackend = {
  id: "inline",
  durable: false,
  async start() {
    throw new LongRunUnavailableError("No durable job backend is configured; run the work in the chat turn.");
  },
  async status(jobId) {
    throw new LongRunUnavailableError(`Inline runs have no status (job ${jobId}).`);
  },
  async cancel() {
    throw new LongRunUnavailableError("Inline runs are cancelled by stopping the chat stream.");
  },
};

/**
 * Client for the agents Worker's /jobs routes (Cloudflare Agents SDK + Workflows). Contract:
 *   POST   {base}/jobs              body LongRunJob          → { jobId, state }
 *   GET    {base}/jobs/{id}?user=…                           → LongRunStatus
 *   DELETE {base}/jobs/{id}?user=…                           → 204
 * Every request is HMAC-signed (lib/agent/job-signing.ts, audience "worker").
 */
export function cloudflareBackend(opts: { baseUrl: string; secret: string; fetchImpl?: typeof fetch; timeoutMs?: number }): LongRunBackend {
  const f = opts.fetchImpl ?? fetch;
  const base = opts.baseUrl.replace(/\/+$/, "");
  const call = async (method: string, path: string, body?: string) => {
    const url = new URL(`${base}${path}`);
    const signed = await signRequest(opts.secret, { audience: "worker", method, path: `${url.pathname}${url.search}`, body: body ?? "" });
    const res = await f(url.toString(), {
      method,
      headers: { ...signed, ...(body ? { "Content-Type": "application/json" } : {}) },
      ...(body ? { body } : {}),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 15_000),
      cache: "no-store",
    });
    if (method === "POST" && [400, 401, 413].includes(res.status)) {
      throw new LongRunRejectedError(`Cloudflare job backend rejected the request (HTTP ${res.status}).`);
    }
    if (method === "GET" && res.status === 404) {
      const payload = await res.clone().json().catch(() => null);
      if (payload?.artieEnqueueDeadlineEnforced === true) throw new ArtieJobAbsentError("Artie job absent (HTTP 404).");
    }
    if (!res.ok) throw new LongRunUnavailableError(`Cloudflare job backend returned HTTP ${res.status}.`);
    return res;
  };
  return {
    id: "cloudflare-durable-object",
    durable: true,
    async start(job) {
      const res = await call("POST", "/jobs", JSON.stringify(job));
      const data = (await res.json()) as { jobId?: unknown };
      if (typeof data.jobId !== "string") throw new LongRunUnavailableError("Cloudflare job backend returned no jobId.");
      return { jobId: data.jobId };
    },
    async status(jobId, userId) {
      const res = await call("GET", `/jobs/${encodeURIComponent(jobId)}?user=${encodeURIComponent(userId)}`);
      return (await res.json()) as LongRunStatus;
    },
    async cancel(jobId, userId) {
      await call("DELETE", `/jobs/${encodeURIComponent(jobId)}?user=${encodeURIComponent(userId)}`);
    },
  };
}

/**
 * LONG_RUN_BACKEND=cloudflare plus the agents Worker URL and a 32+ character
 * secret (lib/agent/runtime-config.ts: CF_AGENTS_WORKER_URL + AGENTS_TICKET_SECRET,
 * or the CF_AGENTS_URL / CF_AGENTS_SECRET overrides) selects the Cloudflare
 * runtime; anything else (or a missing value) stays inline.
 */
export function selectLongRunBackend(env: Record<string, string | undefined> = process.env): LongRunBackend {
  const secret = agentsRuntimeSecret(env);
  const url = agentsRuntimeUrl(env);
  if (env.LONG_RUN_BACKEND?.trim() === "cloudflare" && url && secret && secret.length >= MIN_SECRET_LENGTH) {
    return cloudflareBackend({ baseUrl: url, secret });
  }
  return inlineBackend;
}
