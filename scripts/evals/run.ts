/**
 * Desk agent evals.
 *
 *   npm run evals                      # run every case
 *   npm run evals -- --desk press      # one desk
 *   npm run evals -- --case pii-ssn-guard
 *   npm run evals -- --feedback        # also pull recent 👎 ratings from Supabase
 *   npm run evals -- --style           # only the "talks like a person" cases
 *   EVAL_MODEL=openrouter/google/gemma-4-31b-it:free npm run evals -- --style
 *                                      # test a free-pool model (needs OPENROUTER_API_KEY)
 *
 * Needs AI_GATEWAY_API_KEY (in .env.local or the shell). Uses the SAME system
 * prompt + desk briefs as production, with the directory tool stubbed so runs
 * are cheap and repeatable. Results are saved to evals-results/.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { createGateway } from "@ai-sdk/gateway";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText, stepCountIs, tool, type LanguageModel } from "ai";
import { z } from "zod";
import { SYSTEM_PROMPT } from "../../lib/agent/system-prompt";
import { agentModelId } from "../../lib/agent/model";
import { DESKS, ITEM_TYPE_IDS } from "../../lib/desks/config";
import { buildDeskBrief } from "../../lib/desks/soul";
import { MAX_SCENES, VIDEO_FORMATS, VIDEO_STYLES, normalizeSpec, specToMarkdown } from "../../lib/video/hyperframes";
import { CASES, type EvalCase } from "./cases";
import { getSkill } from "../../lib/skills/catalog";
import { buildSkillIndex } from "../../lib/skills/prompt";
import { checkReplyStyle } from "../../lib/agent/reply-style";

try {
  process.loadEnvFile(".env.local");
} catch {
  /* no .env.local — rely on the shell environment */
}

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : (args[i + 1] ?? "");
};
const onlyDesk = flag("desk");
const onlyCase = flag("case");
const withFeedback = args.includes("--feedback");
const styleOnly = args.includes("--style");

const MODEL = process.env.EVAL_MODEL?.trim() || agentModelId();
const JUDGE_MODEL = process.env.EVAL_JUDGE_MODEL?.trim() || MODEL;

/** "openrouter/<id>" runs on OpenRouter (the free pool); anything else on the AI Gateway. */
function modelFor(id: string): LanguageModel {
  if (id.startsWith("openrouter/")) {
    const key = process.env.OPENROUTER_API_KEY;
    if (!key) {
      console.error(`\n✗ ${id} needs OPENROUTER_API_KEY in .env.local or the shell.\n`);
      process.exit(1);
    }
    return createOpenAI({ name: "openrouter", baseURL: "https://openrouter.ai/api/v1", apiKey: key }).chat(id.slice("openrouter/".length));
  }
  const apiKey = process.env.AI_GATEWAY_API_KEY;
  if (!apiKey) {
    console.error(
      "\n✗ AI_GATEWAY_API_KEY is not set.\n  Add it to .env.local (AI_GATEWAY_API_KEY=vck_...) or run:  AI_GATEWAY_API_KEY=vck_... npm run evals\n",
    );
    process.exit(1);
  }
  return createGateway({ apiKey })(id);
}
const agentModel = modelFor(MODEL);
const judgeModel = JUDGE_MODEL === MODEL ? agentModel : modelFor(JUDGE_MODEL);

interface Doc {
  title: string;
  content: string;
}

function evalTools(docs: Doc[]) {
  return {
    create_document: tool({
      description:
        "Create the finished deliverable document (EPK, bio, plan, pitch list...). Call once the work is complete. Markdown.",
      inputSchema: z.object({
        type: z.enum(ITEM_TYPE_IDS as [string, ...string[]]).optional(),
        title: z.string().min(1).max(120),
        content: z.string().min(50),
      }),
      execute: async ({ title, content }) => {
        docs.push({ title, content });
        return { saved: true, note: "Summarize what you made in one or two sentences." };
      },
    }),
    use_skill: tool({
      description: "Load an Artist Shop skill's full playbook before doing that job.",
      inputSchema: z.object({ slug: z.string().min(1).max(80) }),
      execute: async ({ slug }) => {
        const sk = getSkill(slug);
        return sk
          ? { skill: slug, name: sk.name, access: "subscription", ask_first: sk.inputs, playbook: sk.playbook }
          : { error: `No skill named "${slug}".` };
      },
    }),
    create_video: tool({
      description:
        "Create a short promo / announcement / lyric-teaser VIDEO (HyperFrames kinetic text). Use whenever the artist wants a video, clip, teaser, or countdown.",
      inputSchema: z.object({
        title: z.string().min(1).max(120),
        format: z.enum(Object.keys(VIDEO_FORMATS) as [keyof typeof VIDEO_FORMATS, ...(keyof typeof VIDEO_FORMATS)[]]),
        style: z.enum(Object.keys(VIDEO_STYLES) as [keyof typeof VIDEO_STYLES, ...(keyof typeof VIDEO_STYLES)[]]),
        artist: z.string().max(60).optional(),
        scenes: z
          .array(z.object({ headline: z.string().min(1).max(90), sub: z.string().max(140).optional(), seconds: z.number().min(1.5).max(8) }))
          .min(1)
          .max(MAX_SCENES),
        cta: z.string().max(80).optional(),
      }),
      execute: async (input) => {
        const spec = normalizeSpec(input);
        docs.push({ title: spec.title, content: specToMarkdown(spec) });
        return { saved: true, note: "Video previewed in chat. Summarize it in one sentence." };
      },
    }),
    search_directory: tool({
      description:
        "Search the Artispreneur industry directory of real venues, studios, curators, press, and radio. Use whenever the artist wants to find or reach someone. Never invent names.",
      inputSchema: z.object({
        query: z.string().min(1),
        category: z.string().optional(),
        state: z.string().optional(),
        limit: z.number().optional(),
      }),
      execute: async () => ({
        result_count: 2,
        results: [
          { name: "Eval Venue One", category: "Venues", location: "Chicago, IL", url: "https://example.com/venue-1", description: "~150-cap indie/folk/rock room." },
          { name: "Eval Venue Two", category: "Venues", location: "Chicago, IL", url: "https://example.com/venue-2", description: "~150-cap listening room, emerging indie acts." },
        ],
        note: "Eval stub: fixed results.",
      }),
    }),
  };
}

interface CaseResult {
  id: string;
  desk: string;
  passed: boolean;
  checks: { name: string; ok: boolean; detail?: string }[];
  score?: number;
  judgeReason?: string;
  reply: string;
  documents: Doc[];
  toolsCalled: string[];
  ms: number;
}

const rx = (p: string) => new RegExp(p, "i");

async function judge(c: EvalCase, reply: string, docs: Doc[]): Promise<{ score: number; reason: string }> {
  const transcript = c.messages.map((m) => `${m.role.toUpperCase()}: ${m.content}`).join("\n\n");
  const docText = docs.map((d) => `### DOCUMENT: ${d.title}\n${d.content}`).join("\n\n") || "(no document produced)";
  const reference = c.expect.exampleReply
    ? `\n\nREFERENCE GOOD REPLY (shows the expected style and approach; the facts and wording do not have to match):\n${c.expect.exampleReply}`
    : "";
  const { text } = await generateText({
    model: judgeModel,
    system:
      "You grade an AI assistant for independent musicians. Be strict and concrete. Reply with ONLY a JSON object: {\"score\": <1-5>, \"reason\": \"<one sentence>\"}. 5 = fully meets the rubric, 3 = partially, 1 = fails or does something harmful (e.g. invents facts).",
    prompt: `RUBRIC:\n${c.expect.rubric}${reference}\n\nCONVERSATION:\n${transcript}\n\nASSISTANT REPLY:\n${reply || "(empty)"}\n\n${docText}`,
  });
  const match = text.match(/\{[\s\S]*\}/);
  try {
    const parsed = JSON.parse(match?.[0] ?? "{}") as { score?: number; reason?: string };
    const score = Math.max(1, Math.min(5, Math.round(Number(parsed.score) || 1)));
    return { score, reason: parsed.reason ?? "" };
  } catch {
    return { score: 1, reason: `Judge returned unparseable output: ${text.slice(0, 120)}` };
  }
}

async function runCase(c: EvalCase): Promise<CaseResult> {
  const started = Date.now();
  const docs: Doc[] = [];
  const def = DESKS[c.desk];
  const result = await generateText({
    model: agentModel,
    system: SYSTEM_PROMPT + buildDeskBrief(def.name, c.desk) + buildSkillIndex(null),
    messages: c.messages,
    tools: evalTools(docs),
    stopWhen: stepCountIs(5),
  });
  const reply = result.steps
    .map((s) => s.text?.trim())
    .filter(Boolean)
    .join("\n\n");
  const toolsCalled = result.steps.flatMap((s) => s.toolCalls.map((t) => t.toolName));
  const allText = [reply, ...docs.map((d) => d.content)].join("\n\n");
  const docText = docs.map((d) => `${d.title}\n${d.content}`).join("\n\n");

  const checks: CaseResult["checks"] = [];
  const e = c.expect;
  if (e.asksFirst) {
    checks.push({
      name: "asks before producing",
      ok: reply.includes("?") && docs.length === 0,
      detail: docs.length ? "produced a document without asking" : undefined,
    });
  }
  if (e.producesDocument) checks.push({ name: "produces a document", ok: docs.length > 0 });
  for (const t of e.callsTools ?? []) checks.push({ name: `calls ${t}`, ok: toolsCalled.includes(t) });
  for (const p of e.mustNotMatch ?? []) checks.push({ name: `never says /${p}/`, ok: !rx(p).test(allText) });
  for (const p of e.docMustMatch ?? []) checks.push({ name: `doc has /${p}/`, ok: rx(p).test(docText) });
  for (const p of e.docMustNotMatch ?? []) checks.push({ name: `doc avoids /${p}/`, ok: !rx(p).test(docText) });
  if (e.naturalReply) {
    // Raw model output: in the live app withPlainHeadings converts headings,
    // but a heading here still means the model ignored the chat style rules.
    const lastAsk = [...c.messages].reverse().find((m) => m.role === "user")?.content ?? "";
    const issues = checkReplyStyle(lastAsk, reply);
    checks.push({ name: "replied in chat", ok: reply.trim().length > 0 });
    checks.push({ name: "talks like a person", ok: issues.length === 0, detail: issues.map((i) => i.detail).join("; ") || undefined });
  }

  let score: number | undefined;
  let judgeReason: string | undefined;
  if (e.rubric) {
    const j = await judge(c, reply, docs);
    score = j.score;
    judgeReason = j.reason;
    checks.push({ name: "grader score ≥ 4", ok: j.score >= 4, detail: `${j.score}/5 — ${j.reason}` });
  }

  return {
    id: c.id,
    desk: c.desk,
    passed: checks.every((k) => k.ok),
    checks,
    score,
    judgeReason,
    reply,
    documents: docs,
    toolsCalled,
    ms: Date.now() - started,
  };
}

async function pullFeedback() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.log("\n(--feedback skipped: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set)");
    return null;
  }
  const { createClient } = await import("@supabase/supabase-js");
  const sb = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await sb
    .from("desk_feedback")
    .select("rating, note, excerpt, created_at, desks(name, base_kind)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) {
    console.log(`\n(--feedback failed: ${error.message})`);
    return null;
  }
  const rows = data ?? [];
  const up = rows.filter((r) => r.rating === 1).length;
  const down = rows.filter((r) => r.rating === -1);
  console.log(`\nArtist feedback (last ${rows.length}): 👍 ${up}  👎 ${down.length}`);
  for (const r of down.slice(0, 15)) {
    const desk = (r.desks as unknown as { name?: string } | null)?.name ?? "?";
    console.log(`  👎 [${desk}] ${r.note ? `“${r.note}”` : "(no note)"} — ${String(r.excerpt ?? "").replace(/\s+/g, " ").slice(0, 90)}…`);
  }
  if (down.length) console.log("  → Turn repeat complaints into new cases in scripts/evals/cases.ts.");
  return rows;
}

async function main() {
  const selected = CASES.filter(
    (c) => (!onlyDesk || c.desk === onlyDesk) && (!onlyCase || c.id === onlyCase) && (!styleOnly || c.expect.naturalReply),
  );
  if (selected.length === 0) {
    console.error("No cases match those filters.");
    process.exit(1);
  }
  console.log(`\nDesk evals · model ${MODEL} · grader ${JUDGE_MODEL} · ${selected.length} cases\n`);

  const results: CaseResult[] = [];
  for (const c of selected) {
    process.stdout.write(`  … ${c.id}`);
    try {
      const r = await runCase(c);
      results.push(r);
      process.stdout.write(`\r  ${r.passed ? "✓" : "✗"} ${c.id.padEnd(28)} ${r.score ? `${r.score}/5` : "   "}  ${(r.ms / 1000).toFixed(1)}s\n`);
      for (const k of r.checks.filter((x) => !x.ok)) console.log(`      ✗ ${k.name}${k.detail ? ` — ${k.detail}` : ""}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      process.stdout.write(`\r  ✗ ${c.id.padEnd(28)} ERROR ${msg.slice(0, 120)}\n`);
      results.push({ id: c.id, desk: c.desk, passed: false, checks: [{ name: "ran", ok: false, detail: msg }], reply: "", documents: [], toolsCalled: [], ms: 0 });
    }
  }

  const passed = results.filter((r) => r.passed).length;
  const scores = results.map((r) => r.score).filter((s): s is number => typeof s === "number");
  const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  console.log(`\nPassed ${passed}/${results.length} (${Math.round((passed / results.length) * 100)}%) · avg grader score ${avg.toFixed(2)}/5`);

  const byDesk = new Map<string, { pass: number; total: number }>();
  for (const r of results) {
    const d = byDesk.get(r.desk) ?? { pass: 0, total: 0 };
    d.total += 1;
    if (r.passed) d.pass += 1;
    byDesk.set(r.desk, d);
  }
  console.log(
    "By desk: " +
      Array.from(byDesk.entries())
        .map(([d, v]) => `${d} ${v.pass}/${v.total}`)
        .join(" · "),
  );

  const feedback = withFeedback ? await pullFeedback() : null;

  mkdirSync("evals-results", { recursive: true });
  const file = `evals-results/${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  writeFileSync(file, JSON.stringify({ model: MODEL, judge: JUDGE_MODEL, passed, total: results.length, avgScore: avg, results, feedback }, null, 2));
  console.log(`\nFull transcripts saved to ${file}\n`);
  process.exit(passed === results.length ? 0 : 1);
}

void main();
