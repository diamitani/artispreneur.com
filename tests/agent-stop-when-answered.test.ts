import test from "node:test";
import assert from "node:assert/strict";
import { stopWhenAnswered } from "../lib/agent/final-step";

test("below the cap the loop keeps going regardless of text", () => {
  const stop = stopWhenAnswered(10);
  assert.equal(stop({ steps: [{ text: "hello" }] }), false);
  assert.equal(stop({ steps: Array(9).fill({ text: "" }) }), false);
});

test("at the cap with visible text the loop stops, same as stepCountIs", () => {
  const stop = stopWhenAnswered(10);
  assert.equal(stop({ steps: [...Array(9).fill({ text: "" }), { text: "done" }] }), true);
});

test("at the cap with zero visible text the loop gets one grace step", () => {
  const stop = stopWhenAnswered(10);
  assert.equal(stop({ steps: Array(10).fill({ text: "" }) }), false);
  assert.equal(stop({ steps: Array(10).fill({ text: "  " }) }), false);
});

test("the grace step is the hard stop, text or not", () => {
  const stop = stopWhenAnswered(10);
  assert.equal(stop({ steps: Array(11).fill({ text: "" }) }), true);
  assert.equal(stop({ steps: Array(11).fill({ text: "x" }) }), true);
});
