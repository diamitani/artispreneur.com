/**
 * Worker entry point. Wires real Cloudflare bindings into the app:
 *   - Supabase (PostgREST) store            → src/store.ts
 *   - RateLimiter Durable Object             → src/rate-limit.ts
 *   - Stateless MCP handler (Agents SDK)     → src/mcp.ts
 *   - SkillRunAgent durable agents           → src/agents/skill-run-agent.ts
 */
import { getAgentByName, routeAgentRequest } from "agents";
import { createMcpHandler } from "agents/mcp/server";
import { createApp, type RunsGateway } from "./app";
import { RunInputError } from "./agents/run-engine";
import { SkillRunAgent, type RunError } from "./agents/skill-run-agent";
import type { Env } from "./env";
import { createMcpServer } from "./mcp";
import { durableLimiter, RateLimiter } from "./rate-limit";
import { PostgrestStore } from "./store";
import { createStudioApi } from "./studio/api";
import { authorizeAgentRoute } from "./studio/gate";
import { StudioAgent } from "./studio/studio-agent";

export { SkillRunAgent, RateLimiter, StudioAgent };

function unwrap<T>(result: T | RunError): T {
  if (result && typeof result === "object" && "error" in result && (result as RunError).error === "invalid_run") {
    throw new RunInputError((result as RunError).message);
  }
  return result as T;
}

function runsGateway(env: Env): RunsGateway {
  const ns = env.SkillRunAgent as unknown as DurableObjectNamespace<SkillRunAgent>;
  const agent = (id: string) => getAgentByName<Env, SkillRunAgent>(ns, id);
  return {
    start: async (id, input) => unwrap(await (await agent(id)).start({ id, ...input })),
    get: async (id) => (await agent(id)).getRun(),
    approve: async (id, reviewer) => unwrap(await (await agent(id)).approveRun(reviewer)),
    reject: async (id, reviewer, reason) => unwrap(await (await agent(id)).rejectRun(reviewer, reason)),
    retry: async (id) => unwrap(await (await agent(id)).retryRun()),
  };
}

function hostnames(list: string): string[] {
  return list
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      try {
        return new URL(s).hostname;
      } catch {
        return s;
      }
    });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const path = new URL(request.url).pathname;

    // Agent Studio: persistent agents over WebSocket/HTTP, token-gated.
    if (path.startsWith("/agents/")) {
      const gate = (req: Request, route: { className: string; name: string }) => authorizeAgentRoute(req, route, env.STUDIO_SESSION_SECRET);
      return (await routeAgentRequest(request, env, { onBeforeConnect: gate, onBeforeRequest: gate })) ?? Response.json({ error: "not_found" }, { status: 404 });
    }
    if (path.startsWith("/studio-api/")) {
      const api = createStudioApi({
        secret: env.STUDIO_SESSION_SECRET,
        devMode: env.STUDIO_DEV_MODE === "true",
        modelReady: Boolean(env.AI_GATEWAY_API_KEY),
        shell: Boolean(env.LOADER),
        data: Boolean(env.SUPABASE_URL && env.SUPABASE_ANON_KEY),
        model: env.STUDIO_MODEL,
      });
      return api.fetch(new Request(request.url.replace("/studio-api", ""), request), env, ctx);
    }

    const store = new PostgrestStore(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, env.SUPABASE_SERVICE_ROLE_KEY);
    const limit = Math.max(1, Number(env.ANON_DAILY_LIMIT) || 100);
    const mcpHandler = createMcpHandler(() => createMcpServer(store), {
      route: "/mcp",
      // Browser callers must come from our own sites; AI clients send no Origin.
      allowedOriginHostnames: hostnames(env.ALLOWED_ORIGINS),
    });
    const app = createApp({
      store,
      limiter: durableLimiter(env.RateLimiter as unknown as DurableObjectNamespace<RateLimiter>, limit),
      mcp: (req) => mcpHandler(req, env, ctx),
      runs: runsGateway(env),
      config: { runsToken: env.RUNS_INTERNAL_TOKEN, modelConfigured: Boolean(env.AI_GATEWAY_API_KEY) },
    });
    return app.fetch(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
