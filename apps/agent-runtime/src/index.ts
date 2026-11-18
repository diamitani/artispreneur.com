/**
 * Artispreneur agent runtime (Cloudflare Worker).
 *
 *   GET    /health                       no auth
 *   POST   /jobs                         start (idempotent)          → 202 { jobId, state }
 *   GET    /jobs/:id?user=<userId>       status + result             → LongRunStatus
 *   DELETE /jobs/:id?user=<userId>       cancel                      → 204
 *   GET    /jobs?user=<userId>           recent jobs for one artist
 *
 * Every /jobs call must carry an HMAC signature from the Next app
 * (lib/agent/job-signing.ts, audience "worker"). Fails closed: no secret, no jobs.
 */
import { getAgentByName } from "agents";
import { verifyRequest, SIGNATURE_HEADER, TIMESTAMP_HEADER } from "@/lib/agent/job-signing";
import type { LongRunStatus } from "@/lib/agent/long-run";
import { JobAgent, type JobView } from "./job-agent";
import { MAX_JOB_BODY_BYTES, jobIdFor, validateJob } from "./validate";
import { isAllowedAppOrigin, parseAllowedOrigins } from "./app-bridge";

export { JobAgent } from "./job-agent";
export { AgentJobWorkflow } from "./workflow";

const VERSION = "0.1.0";

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

export function toStatus(v: JobView): LongRunStatus {
  return {
    jobId: v.jobId,
    state: v.state,
    progress: v.progress,
    step: v.step,
    maxSteps: v.maxSteps,
    label: v.label,
    title: v.title ?? undefined,
    agentKind: v.agentKind,
    outputs: (v.result?.files ?? []).map((f) => ({ kind: "file" as const, id: f.file_id })),
    ...(v.result ? { result: v.result } : {}),
    ...(v.error ? { error: v.error } : {}),
    updatedAt: v.updatedAt,
  };
}

function intVar(raw: string | undefined, fallback: number): number {
  const n = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(n) ? n : fallback;
}

async function agentFor(env: Env, userId: string): Promise<DurableObjectStub<JobAgent>> {
  return getAgentByName<Env, JobAgent>(env.JobAgent, `user:${userId}`);
}

export async function handle(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname === "/health" && request.method === "GET") {
    return json({ ok: true, service: "artispreneur-agent-runtime", version: VERSION, configured: Boolean(env.AGENTS_SHARED_SECRET && env.MODEL_API_KEY) });
  }
  if (url.pathname !== "/jobs" && !url.pathname.startsWith("/jobs/")) return json({ error: "not found" }, 404);

  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_JOB_BODY_BYTES) return json({ error: "job too large" }, 413);
  const body = request.method === "POST" ? await request.text() : "";
  if (body.length > MAX_JOB_BODY_BYTES) return json({ error: "job too large" }, 413);

  const auth = await verifyRequest(env.AGENTS_SHARED_SECRET, {
    audience: "worker",
    method: request.method,
    path: `${url.pathname}${url.search}`,
    body,
    timestamp: request.headers.get(TIMESTAMP_HEADER),
    signature: request.headers.get(SIGNATURE_HEADER),
  });
  if (!auth.ok) return json({ error: auth.reason === "no_secret" ? "runtime not configured" : "unauthorized" }, auth.reason === "no_secret" ? 503 : 401);

  if (url.pathname === "/jobs" && request.method === "POST") {
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { return json({ error: "body must be JSON" }, 400); }
    const v = validateJob(parsed, {
      model: env.DEFAULT_MODEL,
      maxSteps: intVar(env.MAX_STEPS, 25),
      maxOutputTokens: intVar(env.MAX_OUTPUT_TOKENS, 4096),
    });
    if (!v.ok) return json({ error: v.error }, 400);
    if (v.job.run.appBaseUrl && !isAllowedAppOrigin(v.job.run.appBaseUrl, parseAllowedOrigins(env.ALLOWED_APP_ORIGINS))) {
      return json({ error: "appBaseUrl is not an allowed origin" }, 400);
    }
    const jobId = await jobIdFor(v.job.userId, v.job.idempotencyKey);
    const agent = await agentFor(env, v.job.userId);
    const started = await agent.startJob({ jobId, ...v.job });
    console.log(JSON.stringify({ event: "job_start", jobId, agentKind: v.job.agentKind, created: started.created, tools: v.job.run.tools.length }));
    return json(started, started.created ? 202 : 200);
  }

  const userId = url.searchParams.get("user") ?? "";
  if (!userId) return json({ error: "user is required" }, 400);
  const agent = await agentFor(env, userId);

  if (url.pathname === "/jobs" && request.method === "GET") {
    const jobs = await agent.listJobs(intVar(url.searchParams.get("limit") ?? undefined, 20));
    return json({ jobs: jobs.filter((j) => j.userId === userId).map(toStatus) });
  }

  const jobId = decodeURIComponent(url.pathname.slice("/jobs/".length));
  if (!/^job_[a-f0-9]{32}$/.test(jobId)) return json({ error: "not found" }, 404);
  if (request.method === "GET") {
    const job = await agent.getJob(jobId);
    if (!job || job.userId !== userId) return json({ error: "not found" }, 404);
    return json(toStatus(job));
  }
  if (request.method === "DELETE") {
    const job = await agent.getJob(jobId);
    if (!job || job.userId !== userId) return json({ error: "not found" }, 404);
    await agent.cancelJob(jobId);
    return new Response(null, { status: 204 });
  }
  return json({ error: "method not allowed" }, 405);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await handle(request, env);
    } catch (err) {
      console.error(JSON.stringify({ event: "unhandled", error: err instanceof Error ? err.message : String(err) }));
      return json({ error: "internal error" }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
