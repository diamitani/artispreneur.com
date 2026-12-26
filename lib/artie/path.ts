/**
 * The Artie path: the single route every request walks.
 *
 *   1. LISTEN    read the message with the artist's memory attached
 *   2. PLAN      pick one skill from the agent_skills registry, say what will happen
 *   3. CHECK     the gate: authenticated, rate-limited, model configured
 *   4. WORK      the skill runs tool-free (one model call, no side effects)
 *   5. APPROVE   outbound actions pause here; v1 skills are internal documents
 *   6. DELIVER   the result lands in Files as a real document, not chat text
 *   7. REMEMBER  agent_runs + ledger receipt, thread messages, memory update
 *
 * Pure addition beside the existing harness: reads/writes only the tables
 * from migration 055 plus agent_threads / agent_messages / agent_files.
 */
import "server-only";
import { runWorkerAgent, WorkerAgentError, type CfAgentsWorkerConfig } from "@/lib/agents/cf-agents-worker";
import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import type { SupabaseClient } from "@supabase/supabase-js";
import { paidModel, userModel } from "@/lib/ai/provider";
import type { UserKey } from "@/lib/ai/user-key";
import {
  ARTIE_RUN_BUDGET_MS,
  ArtieContinue,
  modelAttemptMs,
  type ArtieProvider,
} from "@/lib/artie/budget";
import { renderFile } from "@/lib/files/render";
import { storeAgentFile } from "@/lib/files/store";
import { ARTIST_SPECIALISTS, CANONICAL_PRO_SKILLS } from "@/lib/agents/specialists";
import { deskSoul } from "@/lib/desks/soul";
import { workflowBrief } from "@/lib/agents/workflows";
import { ARTIE_WORKER_PLAYBOOKS } from "@/lib/artie/worker-playbooks.generated";
import { runSkillTools } from "@/lib/artie/tools";

export const ARTIE_AGENT_ID = "artie";
const MODEL = "openai/gpt-4o-mini";
const MAX_GOAL = 6000;

export interface ArtieSkillRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  spec: {
    instructions?: string;
    keywords?: string[];
    format?: "docx" | "pdf";
    /** The agents Worker agent + skill that run this skill (migration 067). */
    worker?: { agent: string; skill: string };
    /** Read-only tools run before the draft (lib/artie/tools.ts), e.g. ["search_directory"]. */
    tools?: string[];
  } | null;
  enabled: boolean;
}

/** Model-first skill routing result: the slug the model picked, and whether
 * the message needs more than the single-shot document path (multiple
 * deliverables, or tools like web research that the tool-free path cannot run). */
export interface SkillClassification {
  slug: string | null;
  multi: boolean;
}

/** Parse the classifier's reply strictly: first JSON object only, slug must be
 * in the registry, anything unparseable returns null so the keyword fallback runs. */
export function parseSkillClassification(raw: string, validSlugs: Set<string>): SkillClassification | null {
  const m = /\{[\s\S]*?\}/.exec(raw);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]) as { skill?: unknown; multi?: unknown };
    const slug = typeof j.skill === "string" && validSlugs.has(j.skill) ? j.skill : null;
    return { slug, multi: j.multi === true };
  } catch {
    return null;
  }
}

/** No-model heuristic for "this needs the agent loop": several requested
 * steps, or work the tool-free path cannot do (research, web search). Only
 * consulted when the classifier is unreachable - then a multi-step-looking
 * message must NOT fall back to keyword routing, which misroutes it. */
export function looksMultiStep(message: string): boolean {
  const t = message.toLowerCase();
  if (/\b(?:and then|then |, then|after that|without stopping|do both|both steps|step 2|second step)/i.test(t)) return true;
  if (/\b(?:research|search the web|web search|look up|google|browse)\b/i.test(t)) return true;
  return false;
}

/** True for a question that asks for nothing to be made ("what should I do?
 * Find me three venues."). Those are answered in chat: the single-shot path
 * cannot answer them, it can only save a file. */
export function isPlainQuestion(message: string): boolean {
  const t = message.trim().toLowerCase();
  if (/\b(write|create|draft|make|generate|build|prepare|put together|design|compose)\b(?! (?:money|a living|it|sense|sure))/.test(t) &&
      !/^(what|how|why|should|where|when|who|which)\b/.test(t)) return false;
  return t.includes("?") || /^(what|how|why|should|where|when|who|which)\b/.test(t);
}

export const CLASSIFIER_PROMPT = `You route one artist message to at most one skill.
The single-skill runner can only draft ONE internal document from memory: no web search, no tools, no multi-step work.
Reply with ONLY compact JSON: {"skill": "<slug or null>", "multi": <true|false>}.
skill: the slug that best matches, or null if no skill fits.
multi: true when the message asks for more than one distinct deliverable, or needs research/web search/tools, or says to do several steps.`;

/** Runs the classifier over the free model chain only - never the paid
 * gateway - so routing stays no-spend. Returns null on any failure and the
 * caller falls back to keyword matching. */
export async function classifySkillFreeChain(
  message: string,
  skills: { slug: string; name: string; description: string | null }[],
  credential?: UserKey | null,
  deadline = Date.now() + ARTIE_RUN_BUDGET_MS,
): Promise<SkillClassification | null> {
  const list = skills.map((s) => `- ${s.slug}: ${s.name}. ${s.description ?? ""}`.slice(0, 220)).join("\n");
  const prompt = `${CLASSIFIER_PROMPT}\n\nSkills:\n${list}\n\nMessage:\n${message.slice(0, MAX_GOAL)}`;
  // One shot, no SDK retries. The draft still has to run after routing, and
  // the whole request has to answer before the 60s function kill.
  const classifierMs = (): number | null => {
    const ms = modelAttemptMs(deadline);
    if (ms === null || ms < 4_000) return null;
    return Math.min(8_000, ms);
  };
  const attempt = async (model: Parameters<typeof generateText>[0]["model"]): Promise<string> => {
    const ms = classifierMs();
    if (ms === null) throw new Error("classifier_budget");
    const result = await generateText({ model, maxOutputTokens: 150, prompt, maxRetries: 0, abortSignal: AbortSignal.timeout(ms) });
    return result.text;
  };
  const slugs = new Set(skills.map((s) => s.slug));
  try {
    if (credential && classifierMs()) {
      try { return parseSkillClassification(await attempt(userModel(credential)), slugs); } catch (err) {
        if (err instanceof Error && err.message === "classifier_budget") return null;
      }
    }
    if (process.env.ARTIE_HOUSE_MODEL_ENABLED === "true" && process.env.ARTIE_HOUSE_MODEL_URL && classifierMs()) {
      try {
        const houseBase = process.env.ARTIE_HOUSE_MODEL_URL.replace(/\/+$/, "") + "/v1";
        const house = createOpenAI({ apiKey: process.env.ARTIE_HOUSE_MODEL_TOKEN ?? "house", baseURL: houseBase });
        return parseSkillClassification(await attempt(house.chat(process.env.ARTIE_HOUSE_MODEL?.trim() || "qwen3:8b")), slugs);
      } catch (err) {
        if (err instanceof Error && err.message === "classifier_budget") return null;
      }
    }
    if (!process.env.OPENROUTER_API_KEY || !classifierMs()) return null;
    const openrouter = createOpenAI({ apiKey: process.env.OPENROUTER_API_KEY, baseURL: "https://openrouter.ai/api/v1" });
    const first = process.env.ARTISPRENEUR_OPENROUTER_MODEL ?? FREE_MODELS[0];
    try {
      return parseSkillClassification(await attempt(openrouter.chat(first)), slugs);
    } catch {
      return null; // slow or capped free pool: keyword fallback, never stall the reply
    }
  } catch {
    return null;
  }
}

export interface PathStep {
  step: "listen" | "plan" | "check" | "tools" | "work" | "approve" | "deliver" | "remember";
  detail: string;
}

/** The team member who executes a run behind the Artie front door. */
export interface ArtieTeamMember {
  id: string;
  name: string;
  desk: string;
  mission: string;
}

/**
 * Which team member runs a skill: the specialist whose skill list carries the
 * slug (canonical P.R.O. aliases applied). No specialist match means the
 * Manager (main desk) runs it, so every skill always has exactly one owner.
 */
export function teamForSkill(skillSlug: string): ArtieTeamMember {
  const canonical = CANONICAL_PRO_SKILLS[skillSlug] ?? skillSlug;
  const hit = ARTIST_SPECIALISTS.find((s) => s.skills.includes(canonical) || s.skills.includes(skillSlug));
  const member = hit ?? ARTIST_SPECIALISTS.find((s) => s.desk === "main") ?? ARTIST_SPECIALISTS[0];
  return { id: member.id, name: member.name, desk: member.desk, mission: member.mission };
}

/**
 * The skill's drafting instructions: its own spec.instructions when the row
 * has them (the original Artie skills), else the Worker playbook bundled in
 * lib/artie/worker-playbooks.generated.ts (skills seeded by migration 067).
 */
export function skillInstructions(skill: ArtieSkillRow): string {
  return (
    skill.spec?.instructions ||
    ARTIE_WORKER_PLAYBOOKS[skill.spec?.worker?.skill ?? ""] ||
    ARTIE_WORKER_PLAYBOOKS[skill.slug] ||
    `You are Artie, the Artispreneur agent. Skill: ${skill.name}.`
  );
}

/**
 * System prompt for the work step: the skill's own instructions first (they
 * win on conflict), then the executing team member's desk soul and workflow
 * brief, then the artist's memory and the output contract.
 */
export function teamSystemPrompt(skill: ArtieSkillRow, team: ArtieTeamMember, memory: Record<string, unknown>[]): string {
  const memoryBlock = memory.length
    ? "What you remember about this artist:\n" +
      memory.map((m) => `- ${String(m.key)}: ${JSON.stringify(m.value)}`).join("\n")
    : "You have no saved memories about this artist yet.";
  const teamBlock =
    `\n\nAGENT SOUL (you are "${team.name}" on the artist's AI agent team; the rules above still win on any conflict):\n` +
    `${deskSoul(team.desk)}\n${workflowBrief(team.desk)}`;
  return [
    skillInstructions(skill),
    teamBlock,
    memoryBlock,
    "Output clean Markdown for a document the artist keeps. No preamble, no sign-off.",
  ].join("\n\n");
}

export interface ArtieResult {
  run_id: string;
  thread_id: string;
  skill: string;
  team: ArtieTeamMember;
  plan: string;
  steps: PathStep[];
  document: { file_id: string; file_name: string; download_url: string } | null;
  model: string;
  tokens: { input: number; output: number };
}

/** Steps 1-2: attach memory, then pick one skill and say the plan out loud. */
export async function listenAndPlan(
  sb: SupabaseClient,
  userId: string,
  message: string,
  explicitSkill?: string,
  classify?: (msg: string, skills: ArtieSkillRow[]) => Promise<SkillClassification | null>,
): Promise<{ memory: Record<string, unknown>[]; skill: ArtieSkillRow | null; team: ArtieTeamMember | null; plan: string; steps: PathStep[]; multi: boolean }> {
  const steps: PathStep[] = [];

  const { data: memRows } = await sb
    .from("artist_memory")
    .select("kind, key, value")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(20);
  const memory = (memRows ?? []) as Record<string, unknown>[];
  steps.push({ step: "listen", detail: `Read the message with ${memory.length} memor${memory.length === 1 ? "y" : "ies"} attached.` });

  const { data: skillRows } = await sb.from("agent_skills").select("id, slug, name, description, spec").eq("enabled", true);
  const skills = (skillRows ?? []) as ArtieSkillRow[];
  let skill: ArtieSkillRow | null = null;
  let multi = false;
  if (explicitSkill) {
    skill = skills.find((s) => s.slug === explicitSkill) ?? null;
  } else if (isPlainQuestion(message)) {
    return { memory, skill: null, team: null, plan: "", steps, multi };
  } else {
    // Model-first routing: the classifier sees every skill's name and
    // description, so near-misses no longer hijack the run ("playlist
    // curators" routed to Release plan on a keyword substring). It also flags
    // messages the tool-free single-shot path cannot serve (research, web
    // search, several steps) - those fall through to the agent loop instead
    // of stopping after one document. Any failure falls back to keywords.
    const classified = classify ? await classify(message, skills).catch(() => null) : null;
    if (classified) {
      multi = classified.multi;
      if (classified.slug) skill = skills.find((s) => s.slug === classified.slug!) ?? null;
    } else if (looksMultiStep(message)) {
      // Classifier unreachable: never let a multi-step or tool-needing
      // message fall into keyword routing - that is the misroute that shipped
      // a Release plan for a playlist-curator request. Send it to the loop.
      multi = true;
    }
    if (!skill && !multi) {
      const text = message.toLowerCase();
      skill = skills.find((s) => (s.spec?.keywords ?? []).some((k) => text.includes(k.toLowerCase()))) ?? null;
    }
  }
  if (!skill) {
    // multi must survive: a multi-step request with no skill match still goes
    // to the agent loop, never to a keyword-shot document.
    return { memory, skill: null, team: null, plan: "", steps, multi };
  }
  const team = teamForSkill(skill.slug);
  const plan = `I'll use the "${skill.name}" skill: ${skill.description ?? "produce a document for your workspace"}. ` +
    `${team.name} on your AI agent team runs it: one draft pass with your memory attached, saved as a file. Nothing leaves your account.`;
  steps.push({ step: "plan", detail: plan });
  return { memory, skill, team, plan, steps, multi };
}

/**
 * Model chain for the work step, in order:
 *   1. the artist's own key (BYOK) when one is stored - their key, their limits;
 *   2. the site's AI gateway;
 *   3. OpenRouter's free router plus a small list of free fallbacks
 *      (free models flake and rate-limit, so each gets one slot in turn).
 */
// Verified live Dec 11 2026 (OpenRouter models API + probe completions):
// llama-3.3-70b was retired from the free tier; openrouter/free returns empty
// content and gemma-4-31b errors. The first three answer real content today;
// the last two stay only as tail fallbacks.
export const FREE_MODELS = [
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "recursive/flint-v1.1:free",
  "nvidia/nemotron-3.5-super-vl:free",
  "openrouter/free",
  "google/gemma-4-31b-it:free",
];

/** True when a run burned the shared account-level OpenRouter free pool
 * (capped for the whole account, unlike BYOK). Used for the trial allowance. */
export function isSharedFreeModel(label: string | null | undefined): boolean {
  return !!label && (FREE_MODELS.includes(label) || label.startsWith("openrouter/"));
}

function isTimeout(err: unknown): boolean {
  if (err instanceof ArtieContinue) return false;
  const name = err instanceof Error ? err.name : "";
  const msg = err instanceof Error ? err.message : String(err);
  return name === "AbortError" || name === "TimeoutError" || /timeout|aborted/i.test(msg);
}

async function draftText(
  system: string,
  prompt: string,
  credential?: UserKey | null,
  run?: { deadline?: number; skipModels?: readonly string[]; skipProviders?: readonly ArtieProvider[] },
): Promise<{ text: string; model: string; inputTokens: number; outputTokens: number }> {
  const deadline = run?.deadline ?? Date.now() + ARTIE_RUN_BUDGET_MS;
  const triedModels = [...(run?.skipModels ?? [])];
  const triedProviders: ArtieProvider[] = [...(run?.skipProviders ?? [])];
  const skipModels = new Set(triedModels);
  const attempt = async (model: Parameters<typeof generateText>[0]["model"], label: string) => {
    const ms = modelAttemptMs(deadline);
    if (ms === null) throw new ArtieContinue(triedModels, triedProviders);
    // maxRetries 0: a provider error fails this slot once. The SDK default
    // (two retries, three attempts) is what burned the 60s kill.
    const result = await generateText({
      model,
      maxOutputTokens: 1500,
      system,
      prompt,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(ms),
    });
    const text = result.text.trim().slice(0, 12000);
    if (!text) throw new Error("empty_model_output");
    return {
      text,
      model: label,
      inputTokens: Math.max(0, Math.round(result.usage?.inputTokens ?? 0)),
      outputTokens: Math.max(0, Math.round(result.usage?.outputTokens ?? 0)),
    };
  };
  const isKeyProblem = (err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    return /unauth|invalid.*key|api.?key|401|403/i.test(msg);
  };
  const failures: string[] = [];

  if (credential && !triedProviders.includes("byok")) {
    try {
      return await attempt(userModel(credential), `${credential.provider}/byok`);
    } catch (err) {
      if (err instanceof ArtieContinue) throw err;
      triedProviders.push("byok");
      failures.push(`byok: ${String(err).slice(0, 80)}`);
      if (!isKeyProblem(err) && !isTimeout(err)) throw err;
    }
  }
  // House model: Artispreneur's own Ollama VM behind HTTPS + a bearer token.
  // Flag-gated and off by default; per-artist limits ride on the run
  // allowance separately. Failure falls through to the shared free pool.
  if (process.env.ARTIE_HOUSE_MODEL_ENABLED === "true" && process.env.ARTIE_HOUSE_MODEL_URL && !triedProviders.includes("house")) {
    try {
      const houseBase = process.env.ARTIE_HOUSE_MODEL_URL.replace(/\/+$/, "") + "/v1";
      const houseModel = process.env.ARTIE_HOUSE_MODEL?.trim() || "qwen3:8b";
      const house = createOpenAI({ apiKey: process.env.ARTIE_HOUSE_MODEL_TOKEN ?? "house", baseURL: houseBase });
      return await attempt(house.chat(houseModel), `house/${houseModel}`);
    } catch (err) {
      if (err instanceof ArtieContinue) throw err;
      triedProviders.push("house");
      failures.push(`house: ${String(err).slice(0, 80)}`);
      console.warn(JSON.stringify({ event: "artie_house_model_fallback", reason: String(err).slice(0, 120) }));
    }
  }
  if (process.env.AI_GATEWAY_API_KEY && !triedProviders.includes("gateway")) {
    try {
      return await attempt(paidModel(MODEL), MODEL);
    } catch (err) {
      if (err instanceof ArtieContinue) throw err;
      triedProviders.push("gateway");
      failures.push(`gateway: ${String(err).slice(0, 80)}`);
      // A timeout or a bad gateway key can still be served by the free pool.
      // Any other gateway failure stays a hard stop when there is no free key.
      if (!isTimeout(err) && (!isKeyProblem(err) || !process.env.OPENROUTER_API_KEY)) throw err;
      console.warn(JSON.stringify({ event: "artie_gateway_fallback", reason: String(err).slice(0, 120) }));
    }
  }
  if (!process.env.OPENROUTER_API_KEY) throw new Error("model_not_configured");
  const openrouter = createOpenAI({ apiKey: process.env.OPENROUTER_API_KEY, baseURL: "https://openrouter.ai/api/v1" });
  const preferred = process.env.ARTISPRENEUR_OPENROUTER_MODEL;
  const chain = (preferred ? [preferred, ...FREE_MODELS.filter((m) => m !== preferred)] : FREE_MODELS)
    .filter((m) => !skipModels.has(m));
  let lastErr: unknown = new Error("model_not_configured");
  for (const free of chain) {
    try {
      return await attempt(openrouter.chat(free), free);
    } catch (err) {
      if (err instanceof ArtieContinue) throw err;
      triedModels.push(free);
      lastErr = err;
      failures.push(`${free}: ${String(err).slice(0, 80)}`);
      console.warn(JSON.stringify({ event: "artie_free_model_retry", model: free, reason: String(err).slice(0, 120) }));
    }
  }
  console.warn(JSON.stringify({ event: "artie_all_models_failed", failures }));
  throw lastErr;
}

/** The agents Worker run for one Artie turn (see artieWorkerRoute). */
export interface ArtieWorkerTarget {
  cfg: CfAgentsWorkerConfig;
  agent: string;
  skill: string;
  pool?: "house";
  /** true: a Worker failure fails the run instead of drafting on the shared free pool. */
  noFallback?: boolean;
}

/** Steps 4-7: run the skill, deliver a document, write the receipt. */
export async function workDeliverRemember(
  sb: SupabaseClient,
  userId: string,
  message: string,
  memory: Record<string, unknown>[],
  skill: ArtieSkillRow,
  team: ArtieTeamMember,
  steps: PathStep[],
  credential?: UserKey | null,
  budget?: { deadline?: number; skipModels?: readonly string[]; skipProviders?: readonly ArtieProvider[] },
  worker?: ArtieWorkerTarget | null,
): Promise<ArtieResult> {
  // 4. WORK — one model call, no side effects. Read-only tools named in
  // spec.tools may run first (below); nothing here writes, sends or posts.
  // The team member's soul and workflow brief shape the draft.
  // When the route picked the agents Worker (the one agent runtime), it drafts
  // first; any Worker failure falls back to the in-app draft unless the
  // caller said no fallback (a free artist past the shared-pool trial).
  // Read-only tools the skill names (spec.tools) run first, in the app, with
  // the artist's own entitlements; their results are source data for the
  // draft, so a target list comes from real listings, not the model.
  const toolResults = await runSkillTools(sb, userId, skill.spec?.tools, message);
  for (const t of toolResults) steps.push({ step: "tools", detail: t.detail });
  const toolFacts = toolResults.map((t) => t.facts).join("\n\n");
  const system = toolFacts
    ? `${teamSystemPrompt(skill, team, memory)}\n\nSOURCE DATA (from Artispreneur tools; the only listings you may name):\n${toolFacts}`
    : teamSystemPrompt(skill, team, memory);
  let result: Awaited<ReturnType<typeof draftText>> | null = null;
  if (worker) {
    try {
      const facts = [message, ...memory.map((m) => `${String(m.key)}: ${JSON.stringify(m.value)}`), toolFacts].filter(Boolean).join("\n").slice(0, 8000);
      const w = await runWorkerAgent(worker.cfg, { agent: worker.agent, skill: worker.skill, artistId: userId, facts, goal: message, ...(worker.pool ? { pool: worker.pool } : {}) });
      const text = w.draft.trim().slice(0, 12000);
      if (!text) throw new WorkerAgentError(200, "empty_draft");
      // The Worker does not report token usage yet: recorded as 0.
      result = { text, model: `${worker.pool === "house" ? "cloudflare-house" : "cloudflare"}/${w.model || worker.agent}`, inputTokens: 0, outputTokens: 0 };
    } catch (err) {
      const code = err instanceof WorkerAgentError ? `${err.status} ${err.code}` : "client_error";
      console.warn(JSON.stringify({ event: "artie_agents_worker_fallback", agent: worker.agent, pool: worker.pool ?? "main", code }));
      if (worker.noFallback) throw new Error("house_model_unavailable");
    }
  }
  if (!result) result = await draftText(system, message, credential, budget);
  const text = result.text;
  const tokensIn = result.inputTokens;
  const tokensOut = result.outputTokens;
  steps.push({ step: "work", detail: `${team.name} drafted it (${result.model}, ${tokensIn + tokensOut} tokens, team soul applied, ${toolResults.length ? `drafted from ${toolResults.map((t) => t.tool).join(", ")} results` : "no tools used"}).` });

  // 5. APPROVE — v1 skills only produce internal documents, so nothing here
  // leaves the building and no approval pause is needed. Recorded honestly.
  steps.push({ step: "approve", detail: "Internal document only; nothing sent, posted or filed outside the artist's workspace." });

  // 6. DELIVER — a real document in the artist's Files, owner-checked URL.
  const format = skill.spec?.format === "pdf" ? "pdf" : "docx";
  const bytes = await renderFile(format, { title: `${skill.name} — ${new Date().toISOString().slice(0, 10)}`, markdown: text });
  const stored = await storeAgentFile(sb, {
    userId,
    title: `${skill.name} — ${new Date().toISOString().slice(0, 10)}`,
    format,
    bytes,
    source: "create_file",
  });
  steps.push({ step: "deliver", detail: `Saved ${stored.file_name} to Files.` });

  // 7. REMEMBER — thread, run record, ledger receipt, memory update.
  const { data: thread } = await sb
    .from("agent_threads")
    .insert({ user_id: userId, agent_id: ARTIE_AGENT_ID, title: message.slice(0, 80), status: "active" })
    .select("id")
    .single();
  const threadId: string | null = thread?.id ?? null;

  const { data: run } = await sb
    .from("agent_runs")
    .insert({
      user_id: userId,
      skill_id: skill.id,
      thread_id: threadId,
      status: "succeeded",
      input: { message: message.slice(0, MAX_GOAL) },
      output: { file_id: stored.file_id, format, model: result.model, team: { id: team.id, name: team.name, desk: team.desk }, tokens: { input: tokensIn, output: tokensOut } },
      started_at: new Date().toISOString(),
      finished_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  const runId: string | null = run?.id ?? null;

  if (runId) {
    await sb.from("ledger").insert({
      user_id: userId,
      entry_type: "charge",
      amount: 0,
      currency: "credits",
      ref_type: "run",
      ref_id: runId,
      note: `artie/${skill.slug} via ${team.id} on ${result.model}: ${tokensIn}+${tokensOut} tokens, 0 credits`,
    });
  }
  if (threadId) {
    await sb.from("agent_messages").insert([
      { thread_id: threadId, role: "user", content: message.slice(0, MAX_GOAL) },
      { thread_id: threadId, role: "assistant", content: `${skill.name} done. Document: /api/files/${stored.file_id}` },
    ]);
  }
  await sb.from("artist_memory").upsert(
    {
      user_id: userId,
      kind: "fact",
      key: `skill:${skill.slug}:last_run`,
      value: { at: new Date().toISOString(), run_id: runId, file_id: stored.file_id, team: team.id },
      source: "artie",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,kind,key" },
  );
  steps.push({
    step: "remember",
    detail: threadId
      ? "Receipt written (run + ledger), thread saved, memory updated."
      : "Receipt written (run + ledger), memory updated. Thread storage unavailable for this account.",
  });

  return {
    run_id: runId ?? "",
    thread_id: threadId ?? "",
    skill: skill.slug,
    team,
    plan: steps.find((s) => s.step === "plan")?.detail ?? "",
    steps,
    document: { file_id: stored.file_id, file_name: stored.file_name, download_url: stored.download_url },
    model: result.model,
    tokens: { input: tokensIn, output: tokensOut },
  };
}
