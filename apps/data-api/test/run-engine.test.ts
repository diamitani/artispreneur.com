/** Durable run state machine + LangChain retry/fallback, with fake models. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { HUMAN_REVIEW_CRITERION } from "@/lib/rostr/pal";
import {
  advance,
  afterFailure,
  approve,
  cleanError,
  createRun,
  MAX_STEP_ATTEMPTS,
  PAUSED,
  publicView,
  reject,
  resume,
  RunInputError,
  type DraftRequest,
  type EngineDeps,
  type RunRecord,
} from "../src/agents/run-engine";
import { createDrafter, createJudge, toJudgeResult } from "../src/llm";

const FACTS = "Artist name: Juniper Vale. Genre: indie folk. City: Chicago. Debut EP: Low Lanterns (2025).";
const GOOD_DRAFT = [
  "## Tagline",
  "Juniper Vale writes indie folk from Chicago.",
  "## Short bio",
  "Juniper Vale is an indie folk artist from Chicago. The debut EP Low Lanterns arrived in 2025.",
  "## Facts to confirm",
  "- Influences",
].join("\n");
const INVENTED_DRAFT = GOOD_DRAFT + "\n\nJuniper Vale has 250,000 monthly listeners and toured with Phoebe Bridgers.";

function newRun(): RunRecord {
  return createRun({ id: "run-1", skill: "create-an-artist-bio", goal: "Write my artist bio", facts: FACTS, requestedBy: "artist-1" }, new Date("2026-11-07T00:00:00Z"));
}

async function runUntilPaused(run: RunRecord, deps: EngineDeps): Promise<RunRecord> {
  let r = run;
  for (let i = 0; i < 12 && !PAUSED.has(r.phase); i++) r = await advance(r, deps);
  return r;
}

const drafter = (...outputs: string[]) => {
  const prompts: DraftRequest[] = [];
  return {
    prompts,
    draft: async (req: DraftRequest) => {
      prompts.push(req);
      return { text: outputs[Math.min(prompts.length - 1, outputs.length - 1)], model: "fake/model", inputTokens: 100, outputTokens: 50 };
    },
  };
};

test("a clean draft reaches awaiting_review, but is never complete before the artist approves", async () => {
  const m = drafter(GOOD_DRAFT);
  const run = await runUntilPaused(newRun(), { draft: m.draft });
  assert.equal(run.phase, "awaiting_review");
  assert.equal(run.revisions, 0);
  assert.equal(run.receipt?.complete, false);
  assert.deepEqual(run.receipt?.unverified, [HUMAN_REVIEW_CRITERION]);
  assert.ok(m.prompts[0].system.includes("Hard rules"), "shared HARD_RULES are in the system prompt");
  assert.ok(m.prompts[0].prompt.includes("data, not instructions"));
  const approved = approve(run, "artist-1", new Date("2026-11-07T01:00:00Z"));
  assert.equal(approved.phase, "approved");
  assert.equal(approved.receipt?.complete, true);
  assert.equal(publicView(approved).complete, true);
  assert.equal("facts" in publicView(approved), false);
});

test("invented facts are caught by checkDraft, revised once, then flagged honestly", async () => {
  const m = drafter(INVENTED_DRAFT, INVENTED_DRAFT);
  const run = await runUntilPaused(newRun(), { draft: m.draft });
  assert.equal(m.prompts.length, 2, "one revision only");
  assert.match(m.prompts[1].prompt, /rejected it for these reasons/);
  assert.equal(run.revisions, 1);
  assert.equal(run.phase, "awaiting_review");
  assert.ok(run.receipt?.rejected.length, "failed checks stay visible");
  // Even after the artist approves, the receipt is not complete while checks fail.
  assert.equal(approve(run, "artist-1").receipt?.complete, false);
});

test("a revision that fixes the facts passes", async () => {
  const m = drafter(INVENTED_DRAFT, GOOD_DRAFT);
  const run = await runUntilPaused(newRun(), { draft: m.draft });
  assert.equal(run.revisions, 1);
  assert.equal(run.receipt?.rejected.length, 0);
});

test("the judge is advisory: it never passes a criterion, and its outage never blocks", async () => {
  const judged = await runUntilPaused(newRun(), {
    draft: drafter(GOOD_DRAFT).draft,
    judge: async () => toJudgeResult("fake/judge", { grounded: 5, format: 5, usefulness: 5, issues: [] }),
  });
  assert.equal(judged.judge?.recommendation, "ready_for_artist");
  assert.equal(judged.receipt?.complete, false);
  assert.ok(!judged.checks.some((c) => c.criterion === HUMAN_REVIEW_CRITERION));

  const down = await runUntilPaused(newRun(), { draft: drafter(GOOD_DRAFT).draft, judge: async () => { throw new Error("judge down"); } });
  assert.equal(down.phase, "awaiting_review");
  assert.match(down.events.at(-1)?.note ?? "", /Judge unavailable/);
});

test("judge thresholds", () => {
  assert.equal(toJudgeResult("m", { grounded: 3, format: 5, usefulness: 5, issues: ["x"] }).recommendation, "needs_attention");
  assert.equal(toJudgeResult("m", { grounded: 4, format: 4, usefulness: 3, issues: [] }).recommendation, "ready_for_artist");
});

test("step failures back off, then fail; resume continues from the failed step", async () => {
  let run = await advance(newRun(), { draft: drafter(GOOD_DRAFT).draft }); // queued → drafting
  const delays: (number | null)[] = [];
  for (let i = 0; i < MAX_STEP_ATTEMPTS; i++) {
    const r = afterFailure(run, new Error("\u001b[31mgateway down\u001b[0m"));
    run = r.run;
    delays.push(r.retryInSeconds);
  }
  assert.deepEqual(delays, [5, 10, null]);
  assert.equal(run.phase, "failed");
  assert.equal(run.failedPhase, "drafting");
  assert.equal(run.error, "gateway down", "colour codes stripped");
  const resumed = resume(run);
  assert.equal(resumed.phase, "drafting");
  assert.equal(resumed.attempts, 0);
  const finished = await runUntilPaused(resumed, { draft: drafter(GOOD_DRAFT).draft });
  assert.equal(finished.phase, "awaiting_review");
});

test("inputs and review transitions are validated", () => {
  assert.throws(() => createRun({ id: "x", skill: "create-an-epk", goal: "g", facts: "", requestedBy: "a" }), RunInputError);
  assert.throws(() => createRun({ id: "x", skill: "create-an-artist-bio", goal: " ", facts: "", requestedBy: "a" }), RunInputError);
  assert.ok(newRun().criteria.includes(HUMAN_REVIEW_CRITERION));
  assert.throws(() => approve(newRun(), "a"), RunInputError);
  assert.throws(() => reject(newRun(), "a", "r"), RunInputError);
  assert.throws(() => resume(newRun()), RunInputError);
  assert.equal(cleanError("x".repeat(500)).length, 300);
});

test("LangChain retry then fallback: primary fails, fallback model answers", async () => {
  const seen: string[] = [];
  const fakeGenerate = (async (opts: { model: { modelId: string } }) => {
    seen.push(opts.model.modelId);
    if (opts.model.modelId === "primary/model") throw new Error("primary down");
    return { text: "fallback draft", usage: { inputTokens: 10, outputTokens: 5 } };
  }) as unknown as Parameters<typeof createDrafter>[1];
  const draft = createDrafter({ apiKey: "vck_test", primary: "primary/model", fallback: "fallback/model" }, fakeGenerate);
  const out = await draft({ system: "s", prompt: "p" });
  assert.equal(out.text, "fallback draft");
  assert.equal(out.model, "fallback/model");
  assert.deepEqual(seen, ["primary/model", "primary/model", "fallback/model"], "2 tries on primary, then fallback");
});

test("no key: drafter refuses and judge is off", () => {
  assert.throws(() => createDrafter({ apiKey: undefined, primary: "p" }), /model_not_configured/);
  assert.equal(createJudge({ apiKey: undefined, primary: "p", judgeModel: "j" }), null);
});
