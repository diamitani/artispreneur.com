/**
 * Eval runner.
 *
 *   npm run evals                 offline suite for every agent (deterministic, no network; CI)
 *   npm run evals -- --agent booking-manager
 *   npm run evals:live            also run each agent's live cases against the real model
 *                                 (needs CF_ACCOUNT_ID, AI_GATEWAY_ID, CF_AIG_TOKEN)
 *
 * Exit code is non-zero if any offline case fails, or live pass rate is below
 * the agent's evals/evals.json threshold.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createGatewayClient } from "../src/core/model";
import { createEmitter } from "../src/core/observability";
import { MemoryRunStore } from "../src/core/memory-store";
import { checkDraft } from "../../lib/rostr/verification";
import { executeRun } from "../src/core/run";
import { runCoreCases, type CoreFile } from "../src/evals/offline";
import { CF_ROOT, listAgentSlugs, loadAgent } from "./lib/pkg";

const args = process.argv.slice(2);
const only = args.includes("--agent") ? args[args.indexOf("--agent") + 1] : null;
const live = args.includes("--live");

const core = JSON.parse(readFileSync(join(CF_ROOT, "evals", "platform-core.json"), "utf8")) as CoreFile;
const fixtures: Record<string, string> = {
  "sample-facts": (JSON.parse(readFileSync(join(CF_ROOT, "evals", "sample-facts.json"), "utf8")) as { text: string }).text,
};

let failed = 0;
let cases = 0;
let notApplicable = 0;
const slugs = only ? [only] : listAgentSlugs();

for (const slug of slugs) {
  const { def, problems, dir } = loadAgent(slug);
  if (problems.length) { console.error(`✗ ${slug}: invalid package (${problems[0]})`); failed++; continue; }
  const results = await runCoreCases(def, core, fixtures);
  for (const r of results) {
    if (r.status === "n/a") { notApplicable++; continue; }
    cases++;
    if (r.status === "fail") { failed++; console.error(`✗ ${slug} / ${r.id}: ${r.detail}`); }
  }

  if (live) {
    const ev = JSON.parse(readFileSync(join(dir, "evals", "evals.json"), "utf8")) as {
      thresholds: { live_pass_rate: number };
      live: { id: string; skill: string; goal: string; facts: string; expect: { status?: string[]; must_not_match?: string[]; checks_passed?: string[] } }[];
    };
    const { CF_ACCOUNT_ID, AI_GATEWAY_ID, CF_AIG_TOKEN } = process.env;
    if (!CF_ACCOUNT_ID || !AI_GATEWAY_ID || !CF_AIG_TOKEN) { console.error("✗ --live needs CF_ACCOUNT_ID, AI_GATEWAY_ID and CF_AIG_TOKEN"); process.exit(1); }
    const model = createGatewayClient({ accountId: CF_ACCOUNT_ID, gatewayId: AI_GATEWAY_ID, token: CF_AIG_TOKEN });
    let pass = 0;
    for (const lc of ev.live) {
      const facts = lc.facts.startsWith("@") ? fixtures[lc.facts.slice(1)] : lc.facts;
      const store = new MemoryRunStore();
      const res = await executeRun(
        { agent: def, store, model, emit: createEmitter(def.id, []), env: { defaultModel: process.env.DEFAULT_MODEL ?? "anthropic/claude-sonnet-5-5" }, now: Date.now, uuid: () => crypto.randomUUID() },
        { skill: lc.skill, goal: lc.goal, facts }, { artistHash: "eval", traceId: "eval", nonce: crypto.randomUUID() },
      );
      let ok = res.ok && (lc.expect.status ?? []).includes(String(res.body.status));
      if (res.ok) {
        const draft = String(res.body.draft);
        for (const re of lc.expect.must_not_match ?? []) if (new RegExp(re, "i").test(draft)) ok = false;
        const checks = checkDraft(facts, draft, def.completionCriteria, "eval");
        for (const name of lc.expect.checks_passed ?? []) if (checks.find((c) => c.criterion === name)?.state !== "passed") ok = false;
      }
      console.log(`${ok ? "✓" : "✗"} live ${slug} / ${lc.id}`);
      if (ok) pass++;
    }
    if (ev.live.length && pass / ev.live.length < ev.thresholds.live_pass_rate) { failed++; console.error(`✗ ${slug}: live pass rate ${pass}/${ev.live.length} below ${ev.thresholds.live_pass_rate}`); }
  }
}
console.log(`${failed ? "✗" : "✓"} offline evals: ${cases - failed} of ${cases} cases passed across ${slugs.length} agents (${notApplicable} not applicable)`);
process.exit(failed ? 1 : 0);
