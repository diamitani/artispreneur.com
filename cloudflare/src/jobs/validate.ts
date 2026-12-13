/**
 * Request validation for POST /jobs. Pure, so it is unit tested on Node.
 * Accepts the app's LongRunJob (lib/agent/long-run.ts) and fills a JobRun
 * from the team agent soul when the app sent only a prompt.
 */
import type { JobMeta, JobRun, JobToolSpec, JobTurn } from "../../../lib/agent/job-contract";
import { clampSteps } from "./loop";
import { AGENT_KINDS, fallbackSystemPrompt } from "./souls";

export const MAX_JOB_BODY_BYTES = 900_000;

export interface ValidJob {
  userId: string;
  agentKind: string;
  idempotencyKey: string;
  run: JobRun;
  meta: JobMeta;
}

export type Validation = { ok: true; job: ValidJob } | { ok: false; error: string };

const ID_RE = /^[A-Za-z0-9._:@-]{1,128}$/;

function str(v: unknown, max: number): string | null {
  return typeof v === "string" && v.trim() && v.length <= max ? v : null;
}

function turns(v: unknown): JobTurn[] | null {
  if (!Array.isArray(v)) return null;
  const out: JobTurn[] = [];
  for (const m of v.slice(-40)) {
    if (!m || typeof m !== "object") return null;
    const { role, content } = m as Record<string, unknown>;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return null;
    if (content.trim()) out.push({ role, content: content.slice(0, 60_000) });
  }
  return out;
}

function tools(v: unknown): JobToolSpec[] | null {
  if (v === undefined) return [];
  if (!Array.isArray(v) || v.length > 40) return null;
  const out: JobToolSpec[] = [];
  for (const t of v) {
    if (!t || typeof t !== "object") return null;
    const o = t as Record<string, unknown>;
    const name = str(o.name, 64);
    if (!name || !/^[a-zA-Z0-9_-]+$/.test(name)) return null;
    if (!o.parameters || typeof o.parameters !== "object" || Array.isArray(o.parameters)) return null;
    out.push({ name, description: typeof o.description === "string" ? o.description.slice(0, 4000) : "", parameters: o.parameters as Record<string, unknown>, runs: "app" });
  }
  return out;
}

export function validateJob(body: unknown, defaults: { model: string; maxSteps: number; maxOutputTokens: number }): Validation {
  if (!body || typeof body !== "object") return { ok: false, error: "body must be a JSON object" };
  const b = body as Record<string, unknown>;
  const userId = str(b.userId, 128);
  if (!userId || !ID_RE.test(userId)) return { ok: false, error: "userId is required" };
  const agentKind = str(b.agentKind, 40) ?? "main";
  if (!AGENT_KINDS.includes(agentKind) && agentKind !== "chat") return { ok: false, error: `unknown agentKind; use one of ${AGENT_KINDS.join(", ")}` };
  const idempotencyKey = str(b.idempotencyKey, 200);
  if (!idempotencyKey) return { ok: false, error: "idempotencyKey is required" };
  const input = (b.input && typeof b.input === "object" ? b.input : {}) as Record<string, unknown>;
  const prompt = typeof input.prompt === "string" ? input.prompt.slice(0, 60_000) : "";

  const rawRun = (b.run && typeof b.run === "object" ? b.run : null) as Record<string, unknown> | null;
  let run: JobRun;
  if (rawRun) {
    const system = str(rawRun.system, 400_000);
    const messages = turns(rawRun.messages);
    const specs = tools(rawRun.tools);
    if (!system) return { ok: false, error: "run.system is required" };
    if (!messages || messages.length === 0 || messages[messages.length - 1].role !== "user") return { ok: false, error: "run.messages must end with a user turn" };
    if (!specs) return { ok: false, error: "run.tools is invalid" };
    const appBaseUrl = typeof rawRun.appBaseUrl === "string" ? rawRun.appBaseUrl : undefined;
    run = {
      system,
      messages,
      model: str(rawRun.model, 120) ?? defaults.model,
      maxSteps: clampSteps(rawRun.maxSteps, defaults.maxSteps),
      maxOutputTokens: Math.min(16_000, Math.max(256, Number(rawRun.maxOutputTokens) || defaults.maxOutputTokens)),
      tools: specs,
      ...(appBaseUrl ? { appBaseUrl } : {}),
      ...(rawRun.pool === "house" ? { pool: "house" as const } : {}),
    };
  } else {
    if (!prompt.trim()) return { ok: false, error: "input.prompt (or run) is required" };
    run = {
      system: fallbackSystemPrompt(agentKind),
      messages: [{ role: "user", content: prompt }],
      model: defaults.model,
      maxSteps: defaults.maxSteps,
      maxOutputTokens: defaults.maxOutputTokens,
      tools: [],
    };
  }
  const meta = (b.meta && typeof b.meta === "object" && !Array.isArray(b.meta) ? b.meta : {}) as JobMeta;
  return { ok: true, job: { userId, agentKind, idempotencyKey, run, meta } };
}

/** Deterministic job id: the same (user, idempotency key) is always the same job and workflow instance. */
export async function jobIdFor(userId: string, idempotencyKey: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${userId}\n${idempotencyKey}`));
  const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return `job_${hex.slice(0, 32)}`;
}
