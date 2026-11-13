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
 *   - "cloudflare-durable-object"  a Cloudflare Agents / Durable Object worker
 *                                  speaking the HTTP contract below (client only,
 *                                  nothing deployed; see cloudflare/)
 *
 * Nothing in the app calls start() yet; selection defaults to "inline".
 */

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
 * Client for a Cloudflare Agents / Durable Object worker. Contract:
 *   POST   {base}/jobs              body LongRunJob          → { jobId }
 *   GET    {base}/jobs/{id}?user=…                           → LongRunStatus
 *   DELETE {base}/jobs/{id}?user=…                           → 204
 * Authorization: Bearer {secret}. One Durable Object per job (or per artist).
 */
export function cloudflareBackend(opts: { baseUrl: string; secret: string; fetchImpl?: typeof fetch }): LongRunBackend {
  const f = opts.fetchImpl ?? fetch;
  const base = opts.baseUrl.replace(/\/+$/, "");
  const headers = { Authorization: `Bearer ${opts.secret}`, "Content-Type": "application/json" };
  const call = async (path: string, init: RequestInit) => {
    const res = await f(`${base}${path}`, { ...init, headers });
    if (!res.ok) throw new LongRunUnavailableError(`Cloudflare job backend returned HTTP ${res.status}.`);
    return res;
  };
  return {
    id: "cloudflare-durable-object",
    durable: true,
    async start(job) {
      const res = await call("/jobs", { method: "POST", body: JSON.stringify(job) });
      const data = (await res.json()) as { jobId?: unknown };
      if (typeof data.jobId !== "string") throw new LongRunUnavailableError("Cloudflare job backend returned no jobId.");
      return { jobId: data.jobId };
    },
    async status(jobId, userId) {
      const res = await call(`/jobs/${encodeURIComponent(jobId)}?user=${encodeURIComponent(userId)}`, { method: "GET" });
      return (await res.json()) as LongRunStatus;
    },
    async cancel(jobId, userId) {
      await call(`/jobs/${encodeURIComponent(jobId)}?user=${encodeURIComponent(userId)}`, { method: "DELETE" });
    },
  };
}

/**
 * LONG_RUN_BACKEND=cloudflare with CF_AGENTS_URL + CF_AGENTS_SECRET selects the
 * Cloudflare client; anything else (or a missing value) stays inline.
 */
export function selectLongRunBackend(env: Record<string, string | undefined> = process.env): LongRunBackend {
  if (env.LONG_RUN_BACKEND === "cloudflare" && env.CF_AGENTS_URL && env.CF_AGENTS_SECRET) {
    return cloudflareBackend({ baseUrl: env.CF_AGENTS_URL, secret: env.CF_AGENTS_SECRET });
  }
  return inlineBackend;
}
