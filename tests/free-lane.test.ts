import assert from "node:assert/strict";
import test from "node:test";
import { isPlainQuestion } from "../lib/artie/path";
import { wantsTargets } from "../lib/artie/tools";

test("questions are answered in chat, not turned into files", () => {
  assert.equal(isPlainQuestion("I am an R&B artist with one released single and no PRO. What should I do this week? Find me three Chicago venues to pitch."), true);
  assert.equal(isPlainQuestion("What is a PRO?"), true);
  assert.equal(isPlainQuestion("How do I make money from my release?"), true);
});

test("explicit asks can still make a document", () => {
  assert.equal(isPlainQuestion("make me a release plan for my track"), false);
  assert.equal(isPlainQuestion("Can you write my artist bio?"), false);
  assert.equal(isPlainQuestion("playlist pitching help"), false);
});

test("target requests trigger a real directory search", () => {
  assert.equal(wantsTargets("Find me three Chicago venues to pitch in Chicago"), true);
  assert.equal(wantsTargets("I played a great club last night"), false);
});
