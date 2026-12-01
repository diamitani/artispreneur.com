/**
 * The REST door (and the router for the other two). Built with Hono, a tiny
 * web framework made for Workers. Everything it needs is passed in
 * (`AppDeps`), so the tests can run it with a fake database.
 */
import { Hono, type Context } from "hono";
import { cors } from "hono/cors";
import { z, ZodError } from "zod";
import { RunInputError } from "./agents/run-engine";
import type { Limiter } from "./limits";
import { openApiDocument, llmsTxt } from "./docs";
import { isUuid, StoreNotConfiguredError, type SpineStore } from "./store";
import { toDirectoryRecord } from "./envelope";
import {
  findContacts,
  findEvents,
  findOpportunities,
  findVenues,
  getSkill,
  listRunnableAgents,
  listSkills,
  reportIssue,
  schemas,
  searchAll,
} from "./tools";

/** How the REST layer talks to durable runs (Durable Object RPC in prod). */
export interface RunsGateway {
  start(id: string, input: { skill: string; goal: string; facts: string; requestedBy: string }): Promise<unknown>;
  get(id: string): Promise<unknown | null>;
  approve(id: string, reviewer: string): Promise<unknown | null>;
  reject(id: string, reviewer: string, reason: string): Promise<unknown | null>;
  retry(id: string): Promise<unknown | null>;
}

export interface AppDeps {
  store: SpineStore;
  limiter: Limiter;
  mcp: (req: Request) => Promise<Response>;
  runs: RunsGateway;
  config: {
    /** Shared secret with artispreneur.com. Empty/undefined = runs switched off. */
    runsToken?: string;
    /** False when AI_GATEWAY_API_KEY is missing: runs are refused up front. */
    modelConfigured: boolean;
  };
  newId?: () => string;
}

const startRunSchema = z.object({
  skill: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/),
  goal: z.string().trim().min(1).max(6000),
  facts: z.string().max(12000).default(""),
  /** Opaque id of the artist the app checked entitlements for. */
  requested_by: z.string().trim().min(1).max(120),
});
const reviewSchema = z.object({ reviewer: z.string().trim().min(1).max(120), reason: z.string().trim().max(500).optional() });

function callerKey(c: Context): string {
  return c.req.header("cf-connecting-ip") ?? c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

function queryObject(c: Context): Record<string, string> {
  return Object.fromEntries(new URL(c.req.url).searchParams.entries());
}

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}
/** Compare secrets in constant time (hash first so lengths always match). */
export async function sameSecret(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export function createApp(deps: AppDeps) {
  const app = new Hono();
  const newId = deps.newId ?? (() => crypto.randomUUID());

  app.onError((err, c) => {
    if (err instanceof ZodError) {
      return c.json({ error: "invalid_request", issues: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, 400);
    }
    if (err instanceof RunInputError) return c.json({ error: "invalid_run", message: err.message }, 400);
    if (err instanceof StoreNotConfiguredError) return c.json({ error: "not_configured", message: err.message }, 503);
    // Structured JSON so Workers Logs can filter by field. Never log request
    // bodies: they can carry artist facts or contact details.
    console.error(JSON.stringify({
      message: "unhandled data-api error",
      method: c.req.method,
      path: c.req.path,
      error: err instanceof Error ? err.message : String(err),
    }));
    return c.json({ error: "internal_error" }, 500);
  });

  app.use("/v1/*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  });

  // Public data is CORS-open; runs are server-to-server only (no CORS).
  const publicCors = cors({ origin: "*", allowMethods: ["GET", "POST", "OPTIONS"], allowHeaders: ["Content-Type", "Authorization"] });

  // ---- Anonymous rate limit (per IP per day) on the public doors ----------
  const limited = async (c: Context, next: () => Promise<void>) => {
    if (c.req.method === "OPTIONS") return next();
    const r = await deps.limiter(callerKey(c));
    c.header("X-RateLimit-Limit", String(r.limit));
    c.header("X-RateLimit-Remaining", String(r.remaining));
    c.header("X-RateLimit-Reset", r.resetAt);
    if (!r.allowed) {
      return c.json({ error: "rate_limited", message: `Free anonymous limit is ${r.limit} calls a day. It resets at ${r.resetAt}.` }, 429);
    }
    await next();
  };

  app.get("/", (c) =>
    c.json({
      name: "Artispreneur data API",
      rest: "/v1",
      mcp: "/mcp",
      docs: ["/openapi.json", "/llms.txt"],
      note: "Read-only and keyless in this phase. Contact details are never returned.",
    }),
  );
  app.get("/v1/health", (c) => c.json({ ok: true }));
  app.get("/openapi.json", (c) => c.json(openApiDocument(new URL(c.req.url).origin)));
  app.get("/llms.txt", (c) => c.text(llmsTxt(new URL(c.req.url).origin)));

  // Every public /v1 route: CORS-open and counted once against the daily
  // limit. Health and the internal runs API are excluded.
  const isPublic = (path: string) => path !== "/v1/health" && path !== "/v1/runs" && !path.startsWith("/v1/runs/");
  app.use("/v1/*", async (c, next) => (isPublic(c.req.path) ? publicCors(c, next) : next()));
  app.use("/v1/*", async (c, next) => (isPublic(c.req.path) ? limited(c, next) : next()));

  app.get("/v1/search", async (c) => c.json(await searchAll(deps.store, schemas.search.parse(queryObject(c)))));
  app.get("/v1/venues", async (c) => c.json(await findVenues(deps.store, schemas.venues.parse(queryObject(c)))));
  app.get("/v1/contacts", async (c) => c.json(await findContacts(deps.store, schemas.contacts.parse(queryObject(c)))));

  const oneDirectory = (type: "venue" | "contact") => async (c: Context) => {
    const id = c.req.param("id") ?? "";
    if (!isUuid(id)) return c.json({ error: "not_found" }, 404);
    const row = await deps.store.getDirectoryRow(id);
    const record = row ? toDirectoryRecord(row) : null;
    if (!record || record.type !== type) return c.json({ error: "not_found" }, 404);
    return c.json(record);
  };
  app.get("/v1/venues/:id", oneDirectory("venue"));
  app.get("/v1/contacts/:id", oneDirectory("contact"));

  app.get("/v1/events", async (c) => c.json(await findEvents(deps.store, schemas.events.parse(queryObject(c)))));
  app.get("/v1/opportunities", async (c) => c.json(await findOpportunities(deps.store, schemas.opportunities.parse(queryObject(c)))));

  app.get("/v1/skills", (c) => c.json(listSkills(schemas.listSkills.parse(queryObject(c)))));
  app.get("/v1/skills/:slug", (c) => {
    const result = getSkill(schemas.getSkill.parse({ slug: c.req.param("slug") }));
    return c.json(result, result.found ? 200 : 404);
  });
  app.get("/v1/agents", (c) => c.json({ agents: listRunnableAgents() }));

  app.post("/v1/feedback", async (c) => {
    const body = schemas.reportIssue.parse(await c.req.json().catch(() => ({})));
    return c.json(await reportIssue(deps.store, body, "rest"), 201);
  });

  // ---- MCP door ---------------------------------------------------------
  app.all("/mcp", limited, (c) => deps.mcp(c.req.raw));

  // ---- Durable runs (internal: artispreneur.com → Worker) ----------------
  // Fail closed: no token configured, no token sent, or a wrong token → refuse.
  app.use("/v1/runs", runsAuth);
  app.use("/v1/runs/*", runsAuth);
  async function runsAuth(c: Context, next: () => Promise<void>) {
    const expected = deps.config.runsToken?.trim();
    if (!expected) return c.json({ error: "runs_disabled", message: "Server-side runs are switched off on this Worker." }, 503);
    const sent = c.req.header("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
    if (!sent || !(await sameSecret(sent, expected))) return c.json({ error: "unauthorized" }, 401);
    await next();
  }

  app.post("/v1/runs", async (c) => {
    if (!deps.config.modelConfigured) return c.json({ error: "model_not_configured" }, 503);
    const body = startRunSchema.parse(await c.req.json().catch(() => ({})));
    const id = newId();
    const run = await deps.runs.start(id, { skill: body.skill, goal: body.goal, facts: body.facts, requestedBy: body.requested_by });
    return c.json(run, 202);
  });

  const withRun = (fn: (id: string, c: Context) => Promise<unknown | null>) => async (c: Context) => {
    const id = c.req.param("id") ?? "";
    if (!isUuid(id)) return c.json({ error: "not_found" }, 404);
    const out = await fn(id, c);
    return out ? c.json(out) : c.json({ error: "not_found" }, 404);
  };
  app.get("/v1/runs/:id", withRun((id) => deps.runs.get(id)));
  app.post("/v1/runs/:id/approve", withRun(async (id, c) => deps.runs.approve(id, reviewSchema.parse(await c.req.json().catch(() => ({}))).reviewer)));
  app.post("/v1/runs/:id/reject", withRun(async (id, c) => {
    const body = reviewSchema.parse(await c.req.json().catch(() => ({})));
    return deps.runs.reject(id, body.reviewer, body.reason ?? "");
  }));
  app.post("/v1/runs/:id/retry", withRun((id) => deps.runs.retry(id)));

  app.notFound((c) => c.json({ error: "not_found" }, 404));
  return app;
}
