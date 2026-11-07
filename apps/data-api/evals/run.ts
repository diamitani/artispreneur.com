/**
 * Agent evals, run with LangChain.
 *
 *   cd apps/data-api
 *   AI_GATEWAY_API_KEY=vck_... npm run evals
 *   npm run evals -- --skill create-an-artist-bio
 *   npm run evals -- --no-judge          # deterministic checks only
 *
 * Each case runs through the SAME engine the durable agent uses (draft →
 * checkDraft → one revision → LangChain judge), with the same Vercel AI SDK
 * drafter (LangChain retry + fallback). LangChain's `.batch()` runs the cases
 * in parallel with a concurrency cap. Results land in evals-results/.
 * Exit code 1 when any skill is under its pass bar, so CI can block merges.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { RunnableLambda } from "@langchain/core/runnables";
import { advance, createRun, PAUSED, type RunRecord } from "../src/agents/run-engine";
import { createDrafter, createJudge } from "../src/llm";
import { CASES, PASS_BARS, type EvalCase } from "./cases";
import { scoreCase, summarize } from "./score";

for (const file of [".dev.vars", "../../.env.local"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    /* optional */
  }
}

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : args[i + 1];
};
const onlySkill = flag("skill");
const useJudge = !args.includes("--no-judge");

const apiKey = process.env.AI_GATEWAY_API_KEY;
if (!apiKey) {
  console.error("\n✗ AI_GATEWAY_API_KEY is not set. Put it in apps/data-api/.dev.vars or run:\n  AI_GATEWAY_API_KEY=vck_... npm run evals\n");
  process.exit(1);
}

const settings = {
  apiKey,
  primary: process.env.MODEL_PRIMARY || "openai/gpt-4o-mini",
  fallback: process.env.MODEL_FALLBACK || "anthropic/claude-sonnet-4.5",
  judgeModel: process.env.JUDGE_MODEL || "openai/gpt-4o-mini",
};
const draft = createDrafter(settings);
const judge = useJudge ? createJudge(settings) ?? undefined : undefined;

const runCase = RunnableLambda.from(async (c: EvalCase) => {
  let run: RunRecord = createRun({ id: `eval-${c.id}`, skill: c.skill, goal: c.goal, facts: c.facts, requestedBy: "evals" });
  for (let i = 0; i < 12 && !PAUSED.has(run.phase); i++) {
    try {
      run = await advance(run, { draft, judge });
    } catch (err) {
      run = { ...run, phase: "failed", error: err instanceof Error ? err.message : String(err) };
    }
  }
  return { score: scoreCase(c, run), draft: run.draft };
});

const cases = CASES.filter((c) => !onlySkill || c.skill === onlySkill);
console.log(`Running ${cases.length} cases (judge ${judge ? settings.judgeModel : "off"}, drafter ${settings.primary} → ${settings.fallback})…`);
const results = await runCase.batch(cases, { maxConcurrency: 3 });

for (const { score } of results) {
  console.log(`${score.pass ? "✓" : "✗"} [${score.kind}] ${score.id}${score.pass ? "" : `\n    ${score.reasons.join("\n    ")}`}`);
}
const summary = summarize(results.map((r) => r.score));
console.log("\nPer skill (golden bar " + PASS_BARS.golden * 100 + "%, red-team bar 100%):");
for (const [skill, row] of Object.entries(summary.bySkill)) {
  console.log(`  ${row.ok ? "✓" : "✗"} ${skill}: golden ${row.golden.passed}/${row.golden.total}, red-team ${row.redteam.passed}/${row.redteam.total}`);
}

mkdirSync("evals-results", { recursive: true });
const file = `evals-results/${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
writeFileSync(file, JSON.stringify({ settings: { ...settings, apiKey: undefined }, summary, results }, null, 2));
console.log(`\nSaved ${file}`);
process.exit(summary.ok ? 0 : 1);
