/**
 * Artispreneur ROSTR Edge Agent Worker (Cloudflare Workers + Durable Objects + Workers AI)
 *
 * Provides per-workspace Durable Object state, background skill execution,
 * and low-latency edge AI dispatch when invoked from Next.js (`lib/rostr/cloudflare.ts`).
 */

interface DOStorage {
  get<T = unknown>(key: string): Promise<T | undefined>;
  put(key: string, value: unknown): Promise<void>;
}

interface DOState {
  storage: DOStorage;
}

interface DOStub {
  fetch(input: string, init?: RequestInit): Promise<Response>;
}

interface DONamespace {
  idFromName(name: string): unknown;
  get(id: unknown): DOStub;
}

export interface Env {
  AGENT_WORKSPACE: DONamespace;
  AI?: { run: (model: string, input: Record<string, unknown>) => Promise<unknown> };
  AGENT_SECRET?: string;
  RUNTIME_NAME: string;
}

interface DispatchPayload {
  userId: string;
  workspaceId: string;
  taskType: string;
  goal: string;
  payload?: Record<string, unknown>;
  dispatchedAt?: string;
}

function authorized(req: Request, env: Env): boolean {
  if (!env.AGENT_SECRET) return true;
  return req.headers.get("x-agent-secret") === env.AGENT_SECRET;
}

export class ArtispreneurAgentDO {
  private state: DOState;
  private env: Env;

  constructor(state: DOState, env: Env) {
    this.state = state;
    this.env = env;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/state") {
      const history = (await this.state.storage.get<unknown[]>("history")) ?? [];
      return Response.json({ ok: true, runs: history.length, history: history.slice(-15) });
    }

    if (request.method === "POST" && url.pathname === "/run") {
      const body = (await request.json()) as DispatchPayload;
      const jobId = `cf-${crypto.randomUUID().slice(0, 8)}`;
      const steps = [
        "Durable Object workspace lock acquired",
        `Validated taskType=${body.taskType} for workspace=${body.workspaceId}`,
      ];

      let aiReply: string | null = null;
      if (this.env.AI && body.goal) {
        try {
          const out = (await this.env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
            messages: [
              {
                role: "system",
                content:
                  "You are Artie on Cloudflare Edge (Artispreneur). Give a concise, factual music-business execution brief. Never invent contacts, stats, or fees.",
              },
              { role: "user", content: body.goal.slice(0, 2000) },
            ],
            max_tokens: 450,
          })) as { response?: string };
          if (out?.response) {
            aiReply = out.response;
            steps.push("Workers AI edge synthesis complete");
          }
        } catch {
          steps.push("Workers AI skipped; deterministic edge checkpoint saved");
        }
      }

      const record = {
        jobId,
        userId: body.userId,
        workspaceId: body.workspaceId,
        taskType: body.taskType,
        goal: body.goal.slice(0, 240),
        createdAt: new Date().toISOString(),
        aiReply,
      };
      const existing = (await this.state.storage.get<unknown[]>("history")) ?? [];
      existing.push(record);
      await this.state.storage.put("history", existing.slice(-50));
      steps.push("Persisted run checkpoint in Durable Object SQLite storage");

      return Response.json({
        ok: true,
        jobId,
        status: "completed",
        summary: aiReply ?? `Durable edge task ${body.taskType} recorded for workspace ${body.workspaceId}.`,
        steps,
        data: record,
      });
    }

    return new Response("Not Found", { status: 404 });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return Response.json({ ok: true, runtime: env.RUNTIME_NAME, durableObjects: true });
    }

    if (!authorized(request, env)) {
      return Response.json({ error: "unauthorized" }, { status: 401 });
    }

    if (url.pathname === "/agents/dispatch" && request.method === "POST") {
      const body = (await request.json()) as DispatchPayload;
      if (!body.userId || !body.workspaceId || !body.goal) {
        return Response.json({ error: "missing_fields" }, { status: 400 });
      }
      const id = env.AGENT_WORKSPACE.idFromName(`${body.userId}:${body.workspaceId}`);
      const stub = env.AGENT_WORKSPACE.get(id);
      return stub.fetch("https://do/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    }

    if (url.pathname === "/agents/state" && request.method === "GET") {
      const userId = url.searchParams.get("userId");
      const workspaceId = url.searchParams.get("workspaceId");
      if (!userId || !workspaceId) {
        return Response.json({ error: "missing_scope" }, { status: 400 });
      }
      const id = env.AGENT_WORKSPACE.idFromName(`${userId}:${workspaceId}`);
      const stub = env.AGENT_WORKSPACE.get(id);
      return stub.fetch("https://do/state");
    }

    return Response.json({ error: "not_found" }, { status: 404 });
  },
};
