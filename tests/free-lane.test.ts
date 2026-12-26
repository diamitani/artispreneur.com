import { readFileSync } from "node:fs";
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

test("a large signed-in turn skips Groq, which rejects it, and keeps every other route", async () => {
  const { fitFreeCandidates } = await import("../lib/ai/free-pool");
  const route = (provider: string) => ({ provider }) as never;
  const all = [route("groq-free"), route("openrouter-free"), route("openrouter-free")];
  const names = (r: { provider: string }[]) => r.map((x) => x.provider);
  assert.deepEqual(names(fitFreeCandidates(all, 500)), ["groq-free", "openrouter-free", "openrouter-free"]);
  assert.deepEqual(names(fitFreeCandidates(all, 60_000)), ["openrouter-free", "openrouter-free"]);
  assert.deepEqual(names(fitFreeCandidates([route("groq-free")], 60_000)), ["groq-free"]);
});

test("the privacy page says free providers may keep prompts", () => {
  const page = readFileSync("app/(marketing)/legal/privacy/page.tsx", "utf8");
  assert.match(page, /Free providers may keep prompts and replies and use them to improve their models/);
  assert.match(page, /rosterEnabled\(\) \? \[\.\.\.SECTIONS, ROSTER_SECTION\] : SECTIONS/);
});
