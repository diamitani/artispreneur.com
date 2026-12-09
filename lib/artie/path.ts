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
import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import type { SupabaseClient } from "@supabase/supabase-js";
import { paidModel } from "@/lib/ai/provider";
import { renderFile } from "@/lib/files/render";
import { storeAgentFile } from "@/lib/files/store";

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
  } | null;
  enabled: boolean;
}

export interface PathStep {
  step: "listen" | "plan" | "check" | "work" | "approve" | "deliver" | "remember";
  detail: string;
}

export interface ArtieResult {
  run_id: string;
  thread_id: string;
  skill: string;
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
): Promise<{ memory: Record<string, unknown>[]; skill: ArtieSkillRow | null; plan: string; steps: PathStep[] }> {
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
  if (explicitSkill) {
    skill = skills.find((s) => s.slug === explicitSkill) ?? null;
  } else {
    const text = message.toLowerCase();
    skill = skills.find((s) => (s.spec?.keywords ?? []).some((k) => text.includes(k))) ?? null;
  }
  if (!skill) {
    return { memory, skill: null, plan: "", steps };
  }
  const plan = `I'll use the "${skill.name}" skill: ${skill.description ?? "produce a document for your workspace"}. ` +
    `It runs one draft pass with your memory attached and saves the result as a file. Nothing leaves your account.`;
  steps.push({ step: "plan", detail: plan });
  return { memory, skill, plan, steps };
}

/**
 * Model for the work step: the site's AI gateway first; if the gateway key is
 * missing or rejected, fall back to OpenRouter's free router (free only).
 */
async function draftText(system: string, prompt: string): Promise<{ text: string; model: string; inputTokens: number; outputTokens: number }> {
  const attempt = async (model: Parameters<typeof generateText>[0]["model"], label: string) => {
    const result = await generateText({ model, maxOutputTokens: 1500, system, prompt });
    const text = result.text.trim().slice(0, 12000);
    if (!text) throw new Error("empty_model_output");
    return {
      text,
      model: label,
      inputTokens: Math.max(0, Math.round(result.usage?.inputTokens ?? 0)),
      outputTokens: Math.max(0, Math.round(result.usage?.outputTokens ?? 0)),
    };
  };
  if (process.env.AI_GATEWAY_API_KEY) {
    try {
      return await attempt(paidModel(MODEL), MODEL);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!/unauth|invalid.*key|api.?key/i.test(msg) || !process.env.OPENROUTER_API_KEY) throw err;
      console.warn(JSON.stringify({ event: "artie_gateway_fallback", reason: msg.slice(0, 120) }));
    }
  }
  if (!process.env.OPENROUTER_API_KEY) throw new Error("model_not_configured");
  const openrouter = createOpenAI({ apiKey: process.env.OPENROUTER_API_KEY, baseURL: "https://openrouter.ai/api/v1" });
  return attempt(openrouter.chat(process.env.ARTISPRENEUR_OPENROUTER_MODEL ?? "openrouter/free"), "openrouter/free");
}

/** Steps 4-7: run the skill, deliver a document, write the receipt. */
export async function workDeliverRemember(
  sb: SupabaseClient,
  userId: string,
  message: string,
  memory: Record<string, unknown>[],
  skill: ArtieSkillRow,
  steps: PathStep[],
): Promise<ArtieResult> {
  // 4. WORK — tool-free by contract: one model call, no side effects.
  const memoryBlock = memory.length
    ? "What you remember about this artist:\n" +
      memory.map((m) => `- ${String(m.key)}: ${JSON.stringify(m.value)}`).join("\n")
    : "You have no saved memories about this artist yet.";
  const system = [
    skill.spec?.instructions ?? `You are Artie, the Artispreneur agent. Skill: ${skill.name}.`,
    memoryBlock,
    "Output clean Markdown for a document the artist keeps. No preamble, no sign-off.",
  ].join("\n\n");
  const result = await draftText(system, message);
  const text = result.text;
  const tokensIn = result.inputTokens;
  const tokensOut = result.outputTokens;
  steps.push({ step: "work", detail: `Draft complete (${result.model}, ${tokensIn + tokensOut} tokens, no tools used).` });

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
      output: { file_id: stored.file_id, format, model: result.model, tokens: { input: tokensIn, output: tokensOut } },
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
      note: `artie/${skill.slug} on ${result.model}: ${tokensIn}+${tokensOut} tokens, 0 credits`,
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
      value: { at: new Date().toISOString(), run_id: runId, file_id: stored.file_id },
      source: "artie",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,kind,key" },
  );
  steps.push({ step: "remember", detail: "Receipt written (run + ledger), thread saved, memory updated." });

  return {
    run_id: runId ?? "",
    thread_id: threadId ?? "",
    skill: skill.slug,
    plan: steps.find((s) => s.step === "plan")?.detail ?? "",
    steps,
    document: { file_id: stored.file_id, file_name: stored.file_name, download_url: stored.download_url },
    model: result.model,
    tokens: { input: tokensIn, output: tokensOut },
  };
}
