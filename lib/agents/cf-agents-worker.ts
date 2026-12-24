/**
 * Client for the artispreneur-agents Cloudflare Worker (cloudflare/, the 58
 * migrated agents). Server-only: it holds AGENTS_TICKET_SECRET.
 *
 * The app owns entitlement. After its own checks pass, it mints a short-lived,
 * one-time ticket (cloudflare/src/core/ticket.ts) for exactly one agent, artist,
 * scope and subject, and calls the Worker with it. The Worker refuses anything
 * without a valid ticket (fails closed).
 *
 * Off unless every one of these is set (otherwise the existing in-app path runs):
 *   CF_AGENTS_WORKER_ENABLED  "true"
 *   CF_AGENTS_WORKER_URL      https://artispreneur-agents.<subdomain>.workers.dev
 *   AGENTS_TICKET_SECRET      32+ chars, the same value as the Worker secret
 * Optional:
 *   CF_AGENTS_WORKER_AGENTS   comma-separated agent slugs routed to the Worker
 *                             (default "artist-bio": start with one, then widen)
 *   CF_AGENTS_WORKER_TIMEOUT_MS  default 45000 (the execute route caps at 60 s)
 */

/**
 * Ticket signing, byte-for-byte the format of cloudflare/src/core/ticket.ts
 * (v1.<base64url(JSON)>.<base64url(HMAC-SHA256 over "v1.<payload>")>). Kept
 * here rather than imported because cloudflare/ is outside the app's tsconfig;
 * tests/cf-agents-worker.test.ts verifies these tickets with the Worker's own
 * verifyTicket so the two can't drift.
 */
export type TicketScope = "run" | "approve" | "read";
export interface TicketPayload { agent: string; artistId: string; scope: TicketScope; subject: string; exp: number; nonce: string }
/** Must match MAX_TICKET_TTL_SECONDS in cloudflare/src/core/ticket.ts. */
export const MAX_TICKET_TTL_SECONDS = 300;

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function signTicket(secret: string, payload: TicketPayload): Promise<string> {
  if (!secret) throw new Error("ticket secret is required");
  const enc = new TextEncoder();
  const body = `v1.${b64url(enc.encode(JSON.stringify(payload)))}`;
  const key = await crypto.subtle.importKey("raw", enc.encode(secret) as BufferSource, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(body) as BufferSource);
  return `${body}.${b64url(new Uint8Array(sig))}`;
}

export const MIN_TICKET_SECRET_LENGTH = 32;
export const TICKET_HEADER = "x-artispreneur-ticket";
const DEFAULT_AGENTS = ["artist-bio"];
const DEFAULT_TIMEOUT_MS = 45_000;
const TICKET_TTL_SECONDS = 120;

/**
 * Rostr skill id (the app's catalog) → agent slug on the Worker. The skill id
 * is the same on both sides (cloudflare/agents/<slug>/skills/<skill id>).
 */
export const ROSTR_SKILL_TO_WORKER_AGENT: Readonly<Record<string, string>> = {
  "create-an-artist-bio": "artist-bio",
  "generate-social-media-content": "social-content",
  "write-music-video-treatment": "video-treatment",
  // The three contract skills (agents/music-contract, music-license,
  // split-sheet) run on the Worker's Contracts Agent, where each is a
  // "playbook" skill. Still off until CF_AGENTS_WORKER_AGENTS lists
  // "contracts-agent"; tests/cf-agents-worker.test.ts requires every harness
  // skill to have a row here so none is stuck on the in-app path.
  "music-contract-agent": "contracts-agent",
  "license-music": "contracts-agent",
  "create-split-sheet-agreement": "contracts-agent",
};

export interface CfAgentsWorkerConfig {
  baseUrl: string;
  secret: string;
  agents: ReadonlySet<string>;
  timeoutMs: number;
}

/** The Worker config, or null when the flag is off or anything is missing. Never throws. */
export function cfAgentsWorkerConfig(env: Record<string, string | undefined> = process.env): CfAgentsWorkerConfig | null {
  if (env.CF_AGENTS_WORKER_ENABLED?.trim() !== "true") return null;
  const rawUrl = env.CF_AGENTS_WORKER_URL?.trim();
  const secret = env.AGENTS_TICKET_SECRET?.trim();
  if (!rawUrl || !secret || secret.length < MIN_TICKET_SECRET_LENGTH) return null;
  let url: URL;
  try { url = new URL(rawUrl); } catch { return null; }
  if (url.protocol !== "https:") return null;
  const listed = (env.CF_AGENTS_WORKER_AGENTS ?? "").split(",").map((s) => s.trim()).filter((s) => /^[a-z0-9-]+$/.test(s));
  const timeout = Number(env.CF_AGENTS_WORKER_TIMEOUT_MS);
  return {
    baseUrl: `${url.origin}${url.pathname}`.replace(/\/+$/, ""),
    secret,
    agents: new Set(listed.length ? listed : DEFAULT_AGENTS),
    timeoutMs: Number.isFinite(timeout) && timeout >= 1000 && timeout <= 55_000 ? timeout : DEFAULT_TIMEOUT_MS,
  };
}

/** The Worker agent for this Rostr skill when the Worker is enabled for it, else null. */
export function workerAgentForSkill(skillId: string, cfg: CfAgentsWorkerConfig | null): string | null {
  if (!cfg) return null;
  const slug = ROSTR_SKILL_TO_WORKER_AGENT[skillId];
  return slug && cfg.agents.has(slug) ? slug : null;
}

export async function mintTicket(secret: string, t: { agent: string; artistId: string; scope: TicketScope; subject: string; ttlSeconds?: number; nowSeconds?: number }): Promise<string> {
  const now = t.nowSeconds ?? Math.floor(Date.now() / 1000);
  const ttl = Math.min(Math.max(1, t.ttlSeconds ?? TICKET_TTL_SECONDS), MAX_TICKET_TTL_SECONDS);
  return signTicket(secret, {
    agent: t.agent, artistId: t.artistId, scope: t.scope, subject: t.subject,
    exp: now + ttl, nonce: crypto.randomUUID(),
  });
}

export interface WorkerRun {
  runId: string;
  agent: string;
  skill: string;
  status: "draft_pending_review" | "verification_failed" | "approved" | "failed" | string;
  draft: string;
  receipt: { complete: boolean; checks: unknown[]; unverified: string[]; rejected: string[] };
  traceId: string;
  model: string;
}

/** A Worker call that did not produce a run. `code` is the Worker's safe error code; never a response body. */
export class WorkerAgentError extends Error {
  constructor(readonly status: number, readonly code: string) { super(`artispreneur-agents worker: ${status} ${code}`); }
}

type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

async function call(cfg: CfAgentsWorkerConfig, f: FetchLike, method: "GET" | "POST", path: string, ticket: string, body?: unknown): Promise<WorkerRun> {
  let res: Response;
  try {
    res = await f(`${cfg.baseUrl}${path}`, {
      method,
      headers: { [TICKET_HEADER]: ticket, ...(body !== undefined ? { "content-type": "application/json" } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(cfg.timeoutMs),
      cache: "no-store",
    });
  } catch (err) {
    const timedOut = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    throw new WorkerAgentError(0, timedOut ? "timeout" : "unreachable");
  }
  let data: Record<string, unknown> = {};
  try { data = (await res.json()) as Record<string, unknown>; } catch { /* non-JSON */ }
  if (!res.ok) {
    const code = typeof data.error === "string" && /^[a-z_]{1,64}$/.test(data.error) ? data.error : "http_error";
    throw new WorkerAgentError(res.status, code);
  }
  if (typeof data.run_id !== "string" || typeof data.draft !== "string" || typeof data.status !== "string") {
    throw new WorkerAgentError(res.status, "bad_response");
  }
  const receipt = (data.receipt ?? {}) as WorkerRun["receipt"];
  return {
    runId: data.run_id, agent: String(data.agent ?? ""), skill: String(data.skill ?? ""), status: data.status,
    draft: data.draft,
    receipt: { complete: Boolean(receipt.complete), checks: receipt.checks ?? [], unverified: receipt.unverified ?? [], rejected: receipt.rejected ?? [] },
    traceId: String(data.trace_id ?? ""), model: String(data.model ?? ""),
  };
}

/**
 * POST /v1/agents/<agent>/runs. Call only after the app's entitlement check passed.
 * pool "house" runs on the Worker's own model endpoint (HOUSE_MODEL_* on the
 * Worker, e.g. Ollama on the Oracle VM) instead of the paid gateway. The app
 * decides the pool; the Worker refuses "house" when it isn't configured.
 */
export async function runWorkerAgent(cfg: CfAgentsWorkerConfig, input: { agent: string; skill: string; artistId: string; facts: string; goal?: string; pool?: "house" }, f: FetchLike = fetch): Promise<WorkerRun> {
  const ticket = await mintTicket(cfg.secret, { agent: input.agent, artistId: input.artistId, scope: "run", subject: input.skill });
  return call(cfg, f, "POST", `/v1/agents/${encodeURIComponent(input.agent)}/runs`, ticket, {
    skill: input.skill, facts: input.facts, ...(input.goal ? { goal: input.goal } : {}), ...(input.pool === "house" ? { pool: "house" } : {}),
  });
}

/**
 * Artie skill slug (agent_skills) → the Worker agent and skill that run it,
 * for the two original Artie skills (migration 056), whose slugs differ from
 * the Worker's. Every later skill carries its target in spec.worker
 * (migration 067); see specWorkerTarget.
 */
export const ARTIE_SKILL_TO_WORKER: Readonly<Record<string, { agent: string; skill: string }>> = {
  "artist-bio": { agent: "artist-bio", skill: "create-an-artist-bio" },
  "release-plan": { agent: "distribution-manager", skill: "release-plan" },
};

/**
 * The Worker target stored on an agent_skills row (spec.worker, seeded by
 * migration 067 from cloudflare/agents). It is data from the database, so it
 * is checked here: two slug-shaped strings or nothing. The Worker itself
 * still refuses an agent or skill it does not have.
 */
export function specWorkerTarget(value: unknown): { agent: string; skill: string } | null {
  if (!value || typeof value !== "object") return null;
  const { agent, skill } = value as { agent?: unknown; skill?: unknown };
  const slug = /^[a-z0-9][a-z0-9-]{0,63}$/;
  return typeof agent === "string" && typeof skill === "string" && slug.test(agent) && slug.test(skill)
    ? { agent, skill }
    : null;
}

/**
 * ARTIE_VIA_AGENTS_WORKER decides who Artie sends to the Worker:
 *   unset/off  nobody (Artie drafts in the app, as before)
 *   "paid"     paid tiers, on the Worker's main model (the gateway)
 *   "all"      paid tiers as above, plus free tier on the Worker's house pool
 */
export type ArtieWorkerMode = "off" | "paid" | "all";
export function artieWorkerMode(env: Record<string, string | undefined> = process.env): ArtieWorkerMode {
  const v = env.ARTIE_VIA_AGENTS_WORKER?.trim().toLowerCase();
  return v === "paid" || v === "all" ? v : "off";
}

/**
 * Where one Artie run goes. null means "draft in the app". The artist's own
 * key (BYOK) never leaves the app; an unknown tier is treated as free.
 */
export function artieWorkerRoute(input: { mode: ArtieWorkerMode; tier: string | null | undefined; ownKey: boolean; skillSlug: string; cfg: CfAgentsWorkerConfig | null; specWorker?: unknown }): { agent: string; skill: string; pool?: "house" } | null {
  if (input.ownKey || input.mode === "off" || !input.cfg) return null;
  const target = ARTIE_SKILL_TO_WORKER[input.skillSlug] ?? specWorkerTarget(input.specWorker);
  if (!target) return null;
  const paid = input.tier === "all_access" || input.tier === "pro" || input.tier === "label";
  if (paid) return { ...target };
  return input.mode === "all" ? { ...target, pool: "house" } : null;
}

/** GET /v1/agents/<agent>/runs/<runId> (the artist's own run only: the ticket names the artist). */
export async function readWorkerRun(cfg: CfAgentsWorkerConfig, input: { agent: string; runId: string; artistId: string }, f: FetchLike = fetch): Promise<WorkerRun> {
  const ticket = await mintTicket(cfg.secret, { agent: input.agent, artistId: input.artistId, scope: "read", subject: input.runId });
  return call(cfg, f, "GET", `/v1/agents/${encodeURIComponent(input.agent)}/runs/${encodeURIComponent(input.runId)}`, ticket);
}

/** POST /v1/agents/<agent>/runs/<runId>/approve, after the artist approved the draft. */
export async function approveWorkerRun(cfg: CfAgentsWorkerConfig, input: { agent: string; runId: string; artistId: string }, f: FetchLike = fetch): Promise<WorkerRun> {
  const ticket = await mintTicket(cfg.secret, { agent: input.agent, artistId: input.artistId, scope: "approve", subject: input.runId });
  return call(cfg, f, "POST", `/v1/agents/${encodeURIComponent(input.agent)}/runs/${encodeURIComponent(input.runId)}/approve`, ticket);
}
