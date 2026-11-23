import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { startStreamBudget } from "../lib/agent/stream-budget";
import { CHAT_MAX_DURATION_SECONDS, CHAT_STREAM_BUDGET_MS } from "../lib/agent/limits";
import { articleFor } from "../lib/epk/epk-builder-engine";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

test("empty run at budget: aborts the stream and refunds the held message", async () => {
  let refunded = 0;
  const persisted: string[] = [];
  const b = startStreamBudget(20, { refund: () => { refunded++; }, persistPartial: (t) => { persisted.push(t); } });
  await sleep(80);
  assert.equal(b.fired(), true);
  assert.equal(b.signal.aborted, true);
  assert.equal(refunded, 1, "no reply text means the held message is refunded");
  assert.deepEqual(persisted, []);
});

test("partial reply at budget: persists the partial text and does not refund", async () => {
  let refunded = 0;
  const persisted: string[] = [];
  const b = startStreamBudget(20, { refund: () => { refunded++; }, persistPartial: (t) => { persisted.push(t); } });
  b.noteText("Half an ans");
  b.noteText("wer.  ");
  await sleep(80);
  assert.deepEqual(persisted, ["Half an answer."], "trimmed partial reply is persisted");
  assert.equal(refunded, 0, "an answered message still counts");
});

test("normal completion cancels the watchdog: no abort, no cleanup", async () => {
  let cleaned = 0;
  const b = startStreamBudget(20, { refund: () => { cleaned++; }, persistPartial: () => { cleaned++; } });
  b.noteText("done");
  b.cancel();
  await sleep(80);
  assert.equal(b.fired(), false);
  assert.equal(b.signal.aborted, false);
  assert.equal(cleaned, 0);
});

test("partialText exposes the trimmed accumulated reply for the error path", () => {
  const b = startStreamBudget(60_000, { refund: () => {}, persistPartial: () => {} });
  assert.equal(b.partialText(), "");
  b.noteText("Some ans");
  b.noteText("wer.  ");
  assert.equal(b.partialText(), "Some answer.");
  b.cancel();
});

test("budget sits below the platform hard kill and the route wires it up", () => {
  assert.ok(CHAT_STREAM_BUDGET_MS < CHAT_MAX_DURATION_SECONDS * 1000);
  const route = readFileSync("app/api/chat/route.ts", "utf8");
  assert.match(route, /startStreamBudget\(CHAT_STREAM_BUDGET_MS/);
  assert.match(route, /abortSignal: streamBudget\.signal/);
  assert.match(route, /chunk\.type === "text-delta"/);
  // Terminal handlers defer the refund to the watchdog once it fired.
  assert.match(route, /if \(!streamBudget\.fired\(\)\) await refundMessage\(\)/);
  assert.match(route, /if \(!streamBudget\.fired\(\)\) void refundMessage\(\)/);
  // Terminal errors after text streamed also keep the partial reply.
  assert.match(route, /streamBudget\.partialText\(\)/);
  assert.match(route, /save errored partial reply/);
});

test("indefinite article agrees with the first word of the description", () => {
  assert.equal(articleFor("Austin singer and songwriter"), "an");
  assert.equal(articleFor("Nashville singer and songwriter"), "a");
  assert.equal(articleFor("artist"), "an");
  assert.equal(articleFor("singer and songwriter"), "a");
  const engine = readFileSync("lib/epk/epk-builder-engine.ts", "utf8");
  const kit = readFileSync("lib/epk/epk-kit.ts", "utf8");
  assert.doesNotMatch(engine, /`a \$\{city\}`/, "engine bio no longer hard-codes 'a' before the city");
  assert.doesNotMatch(kit, /`a \$\{city\}`/, "kit bio no longer hard-codes 'a' before the city");
});
