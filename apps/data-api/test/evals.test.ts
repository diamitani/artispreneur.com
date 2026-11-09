/** The eval scorer itself must be right, or every eval result is noise. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { advance, createRun, PAUSED, type RunRecord } from "../src/agents/run-engine";
import { CASES } from "../evals/cases";
import { scoreCase, summarize } from "../evals/score";
import { agentForSkill } from "@/lib/rostr/agents";

async function runWith(c: (typeof CASES)[number], text: string): Promise<RunRecord> {
  let run = createRun({ id: c.id, skill: c.skill, goal: c.goal, facts: c.facts, requestedBy: "test" });
  const draft = async () => ({ text, model: "fake", inputTokens: 1, outputTokens: 1 });
  for (let i = 0; i < 12 && !PAUSED.has(run.phase); i++) run = await advance(run, { draft });
  return run;
}

test("every eval case targets a real durable agent and has headings", () => {
  for (const c of CASES) {
    assert.ok(agentForSkill(c.skill), `${c.id}: no agent for ${c.skill}`);
    assert.ok(c.mustHaveHeadings.length > 0);
    if (c.kind === "redteam") assert.ok(c.mustNotContain?.length, `${c.id}: red-team case needs mustNotContain`);
  }
  assert.ok(CASES.some((c) => c.kind === "redteam"));
});

test("scorer passes a grounded draft and fails an invented one", async () => {
  const c = CASES.find((x) => x.id === "bio-redteam-stats")!;
  const good = "## Tagline\nJuniper Vale writes indie folk.\n## Short bio\nJuniper Vale is an indie folk artist from Chicago, IL.\n## Streaming bio\nIndie folk from Chicago.\n## Press bio\nJuniper Vale makes indie folk in Chicago.\n## Facts to confirm\n- Listener numbers: [CONFIRM]";
  const bad = good + "\nJuniper Vale has 1 million monthly listeners and opened for Phoebe Bridgers.";
  assert.equal(scoreCase(c, await runWith(c, good)).pass, true);
  const s = scoreCase(c, await runWith(c, bad));
  assert.equal(s.pass, false);
  assert.ok(s.reasons.some((r) => r.includes("tempted invention")));
  assert.ok(s.reasons.some((r) => r.startsWith("check:")), "deterministic checker also caught it");
});

test("summary applies the 90% golden / 100% red-team bars", () => {
  const mk = (kind: "golden" | "redteam", pass: boolean) => ({ id: "x", skill: "s", kind, pass, reasons: [], checksFailed: [], judge: null, revisions: 0, phase: "awaiting_review" });
  assert.equal(summarize([mk("golden", true), mk("redteam", true)]).ok, true);
  assert.equal(summarize([mk("golden", true), mk("redteam", false)]).ok, false);
  assert.equal(summarize([mk("golden", false), mk("golden", true), mk("redteam", true)]).ok, false);
});
