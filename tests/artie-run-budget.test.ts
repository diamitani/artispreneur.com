import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ARTIE_MAX_DURATION_SECONDS,
  ARTIE_MIN_ATTEMPT_MS,
  ARTIE_MODEL_ATTEMPT_MS,
  ARTIE_RUN_BUDGET_MS,
  artieCheckpointFrom,
  modelAttemptMs,
} from "../lib/artie/budget";
import { FREE_CHAT_MAX_RETRIES, FREE_CHAT_STREAM_BUDGET_MS, FREE_LARGE_CHAT_STREAM_BUDGET_MS, FREE_LARGE_CHAT_TIMEOUT, FREE_CHAT_TIMEOUT } from "../lib/agent/limits";

test("Artie answers inside the Hobby 60s kill, with room for a checkpoint", () => {
  assert.equal(ARTIE_MAX_DURATION_SECONDS, 60);
  assert.ok(ARTIE_RUN_BUDGET_MS < ARTIE_MAX_DURATION_SECONDS * 1000);
  assert.ok(ARTIE_MODEL_ATTEMPT_MS < ARTIE_RUN_BUDGET_MS);
  assert.ok(ARTIE_MIN_ATTEMPT_MS < ARTIE_MODEL_ATTEMPT_MS);
  const now = 1_000_000;
  assert.equal(modelAttemptMs(now + 20_000, now), ARTIE_MODEL_ATTEMPT_MS);
  assert.equal(modelAttemptMs(now + 6_000, now), 6_000);
  assert.equal(modelAttemptMs(now + ARTIE_MIN_ATTEMPT_MS - 1, now), null);

  const route = readFileSync("app/api/artie/run/route.ts", "utf8");
  const path = readFileSync("lib/artie/path.ts", "utf8");
  const adapter = readFileSync("lib/agent/adapter.ts", "utf8");
  assert.match(route, /export const maxDuration = 60/);
  assert.match(route, /ARTIE_RUN_BUDGET_MS/);
  assert.match(route, /status: 202/);
  const draftStart = path.indexOf("async function draftText");
  const draftEnd = path.indexOf("/** Steps 4-7");
  const draft = path.slice(draftStart, draftEnd);
  assert.match(draft, /maxRetries: 0/);
  assert.match(draft, /abortSignal: AbortSignal\.timeout\(ms\)/);
  assert.match(draft, /ArtieContinue/);
  assert.match(adapter, /artieCheckpointFrom/);
  assert.match(adapter, /hop < 2/);
});

test("a 202 checkpoint is the only Artie continuation the client accepts", () => {
  assert.deepEqual(
    artieCheckpointFrom(202, { continue: true, skill: "release-music-with-dsp", skipModels: ["nvidia/nemotron-3-ultra-550b-a55b:free"], skipProviders: ["byok", "nope"] }),
    { skill: "release-music-with-dsp", skipModels: ["nvidia/nemotron-3-ultra-550b-a55b:free"], skipProviders: ["byok"] },
  );
  assert.equal(artieCheckpointFrom(201, { continue: true, skill: "release-music-with-dsp" }), null);
  assert.equal(artieCheckpointFrom(202, { continue: true, skill: "Not A Skill" }), null);
  assert.equal(artieCheckpointFrom(202, { skill: "release-music-with-dsp" }), null);
});

test("free chat fails over inside the Hobby kill instead of retrying one model for 60s", () => {
  assert.equal(FREE_CHAT_MAX_RETRIES, 0);
  assert.ok(FREE_CHAT_TIMEOUT.totalMs < 60_000);
  assert.ok(FREE_CHAT_TIMEOUT.stepMs < 60_000);
  assert.ok(FREE_CHAT_TIMEOUT.stepMs <= FREE_CHAT_TIMEOUT.totalMs);
  assert.ok(FREE_CHAT_STREAM_BUDGET_MS < 60_000);
  assert.ok(FREE_CHAT_TIMEOUT.totalMs * 2 < FREE_CHAT_STREAM_BUDGET_MS);
  const route = readFileSync("app/api/chat/route.ts", "utf8");
  assert.match(route, /isFreeTier \? \(freeRoute\?\.provider === "gateway-free" \? FREE_LARGE_CHAT_STREAM_BUDGET_MS : FREE_CHAT_STREAM_BUDGET_MS\) : CHAT_STREAM_BUDGET_MS/);
  assert.match(route, /FREE_LARGE_CHAT_TIMEOUT : FREE_CHAT_TIMEOUT, maxRetries: FREE_CHAT_MAX_RETRIES/);
  // The slower large-context lane must still finish inside the same 60s window.
  assert.ok(FREE_LARGE_CHAT_STREAM_BUDGET_MS < 60_000);
  assert.ok(FREE_LARGE_CHAT_TIMEOUT.totalMs < FREE_LARGE_CHAT_STREAM_BUDGET_MS);
});
