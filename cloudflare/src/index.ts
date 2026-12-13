/**
 * Worker entry. Routes, authenticates (signed ticket), then hands the verified
 * request to the per-artist Durable Object over RPC.
 *
 * Deliberately NOT using the Agents SDK's routeAgentRequest(): that would
 * expose each agent over a public /agents/... path with no entitlement check.
 * Here the only way to reach an agent is a ticket minted by the Artispreneur
 * app, which fails closed (see src/core/ticket.ts).
 */
import { getAgentByName } from "agents";
import { ArtispreneurAgent } from "./agent";
import type { Env } from "./env";
import { createEmitter, consoleSink } from "./core/observability";
import { hashArtistId, verifyTicket, type TicketScope } from "./core/ticket";
import type { EngineResult, RunRequest } from "./core/types";
import { getAgent, listAgents } from "./registry";
import { houseConfigured, modelConfigured, modelProvider } from "./core/model";
import { isJobsPath } from "./jobs/paths";
import { handleJobs } from "./jobs/routes";
import { jobsSecret } from "./jobs/secret";

export { ArtispreneurAgent };
// Durable background jobs (the former apps/agent-runtime), on the same Worker.
export { JobAgent } from "./jobs/job-agent";
export { AgentJobWorkflow } from "./jobs/workflow";

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}
function fail(status: number, error: string, message: string, traceId: string): Response {
  return json({ error, message, trace_id: traceId }, status);
}
function traceIdOf(request: Request): string {
  const tp = request.headers.get("traceparent")?.split("-")[1];
  return tp && /^[0-9a-f]{32}$/.test(tp) ? tp : request.headers.get("cf-ray") ?? crypto.randomUUID().replace(/-/g, "");
}
function engineResponse(result: EngineResult, traceId: string): Response {
  return result.ok ? json(result.body, result.status) : fail(result.status, result.error, result.message, traceId);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const traceId = traceIdOf(request);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (request.method === "GET" && path === "/healthz") {
      return json({
        ok: true, agents: listAgents().length, configured: Boolean(env.AGENTS_TICKET_SECRET) && modelConfigured(env), model_provider: modelProvider(env),
        jobs_configured: Boolean(jobsSecret(env)) && modelConfigured(env),
        house_configured: houseConfigured(env),
      });
    }
    if (isJobsPath(path)) {
      try {
        return await handleJobs(request, env);
      } catch (err) {
        console.error(JSON.stringify({ event: "jobs_unhandled", trace_id: traceId, error: err instanceof Error ? err.message : String(err) }));
        return fail(500, "internal_error", "Internal error.", traceId);
      }
    }
    if (request.method === "GET" && path === "/v1/agents") {
      return json({
        agents: listAgents().map((a) => ({
          id: a.id, name: a.name, population: a.population, department: a.department,
          skills: a.skills.map((s) => ({ id: s.id, name: s.name, maturity: s.maturity })),
        })),
      });
    }

    const m = path.match(/^\/v1\/agents\/([a-z0-9-]+)\/runs(?:\/([0-9a-f-]{36})(\/approve)?)?$/);
    if (!m) return fail(404, "not_found", "No such route.", traceId);
    const [, slug, runId, approveSuffix] = m;
    const agent = getAgent(slug);
    const emit = createEmitter(slug, [consoleSink]);
    const rejected = (status: number, reason: string, message: string, extra: Record<string, unknown> = {}) => {
      emit("agent.run.rejected", { agent: slug, reason, status, trace_id: traceId, ...extra });
      return fail(status, reason, message, traceId);
    };
    if (!agent) return rejected(404, "unknown_agent", `Unknown agent "${slug}".`);
    if (!env.AGENTS_TICKET_SECRET) {
      return rejected(503, "service_unconfigured", "Agent backend is not configured.");
    }

    let scope: TicketScope;
    let body: RunRequest | null = null;
    let subject: string;
    if (!runId && request.method === "POST") {
      scope = "run";
      try { body = (await request.json()) as RunRequest; } catch { return rejected(400, "bad_request", "Body must be JSON."); }
      if (!body || typeof body.skill !== "string") return rejected(400, "bad_request", "skill is required.");
      if (body.pool !== undefined && body.pool !== "house") return rejected(400, "bad_request", "pool must be \"house\" or left out.");
      subject = body.skill;
    } else if (runId && approveSuffix && request.method === "POST") {
      scope = "approve"; subject = runId;
    } else if (runId && !approveSuffix && request.method === "GET") {
      scope = "read"; subject = runId;
    } else {
      return fail(405, "method_not_allowed", "Method not allowed.", traceId);
    }

    const checked = await verifyTicket(env.AGENTS_TICKET_SECRET, request.headers.get("x-artispreneur-ticket"), {
      agent: slug, scope, subject, nowSeconds: Math.floor(Date.now() / 1000),
    });
    if (!checked.ok) return rejected(401, `ticket_${checked.reason}`, "A valid entitlement ticket is required.");
    // The model endpoint this run needs must be configured (reads and approvals call no model).
    if (scope === "run" && !(body?.pool === "house" ? houseConfigured(env) : modelConfigured(env))) {
      return rejected(503, body?.pool === "house" ? "house_unconfigured" : "service_unconfigured", "Agent backend is not configured.");
    }

    const artistHash = await hashArtistId(checked.payload.artistId);
    const ctx = { artistHash, traceId, nonce: checked.payload.nonce };
    const stub = await getAgentByName<Env, ArtispreneurAgent>(env.ARTISPRENEUR_AGENT, `${slug}:${checked.payload.artistId}`);
    if (scope === "run") return engineResponse(await stub.handleRun(slug, ctx, body as RunRequest), traceId);
    if (scope === "approve") return engineResponse(await stub.handleApprove(slug, subject, ctx), traceId);
    return engineResponse(await stub.handleRead(slug, subject, ctx), traceId);
  },
} satisfies ExportedHandler<Env>;
