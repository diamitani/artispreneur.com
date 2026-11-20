import { test, mock } from "node:test";
import assert from "node:assert/strict";

// Test-only encryption key (64 hex chars), never a real secret.
process.env.BYOK_ENCRYPTION_KEY = "ab".repeat(32);

// lib/chat-quota imports the Supabase server client (next/headers chain);
// stub it — this suite only exercises pure logic and constants.
mock.module("../lib/supabase/server.ts", {
  namedExports: {
    createServiceClient: () => {
      throw new Error("not used in this suite");
    },
    isSupabaseConfigured: () => false,
    getRequestUser: async () => null,
    createServerAuthClient: () => {
      throw new Error("not used in this suite");
    },
  },
});

const { scoreRequest, isFreeModel, openRouterFreeModelFor, OPENROUTER_FREE_MODELS } =
  await import("../lib/model-router");
const { FREE_DAILY_MESSAGES, messageLimitFor, usageFrom } = await import("../lib/agent/usage");
const { encryptKey, decryptKey } = await import("../lib/ai/key-crypto");
const { pickNudge } = await import("../lib/nudges");
const { ANON_TRIAL_MESSAGES } = await import("../lib/chat-quota");

test("free plan daily limit is 20 messages", () => {
  assert.equal(FREE_DAILY_MESSAGES, 20);
  assert.equal(messageLimitFor("free"), 20);
  assert.equal(messageLimitFor("all_access"), null);
  const usage = usageFrom(20, 20);
  assert.equal(usage.remaining, 0);
  assert.equal(usage.limited, true);
});

test("anonymous trial is capped at 3 messages", () => {
  assert.equal(ANON_TRIAL_MESSAGES, 3);
});

test("OpenRouter routing only ever returns :free allowlist models", () => {
  for (const complexity of ["simple", "standard", "complex"] as const) {
    const model = openRouterFreeModelFor(complexity);
    assert.ok(model.endsWith(":free"), model);
    assert.ok((OPENROUTER_FREE_MODELS as readonly string[]).includes(model), model);
  }
  assert.equal(isFreeModel("nvidia/nemotron-3-ultra-550b-a55b:free"), true);
  assert.equal(isFreeModel("google/gemma-4-31b-it:free"), true);
  assert.equal(isFreeModel("openai/gpt-4o"), false);
  assert.equal(isFreeModel("anthropic/claude-sonnet-4"), false);
  assert.equal(isFreeModel("google/gemini-2.5-pro"), false);
});

test("complexity scorer is deterministic and escalates on documents", () => {
  assert.equal(scoreRequest({ lastUserText: "hi", messageCount: 1 }).complexity, "simple");
  const doc = scoreRequest({
    lastUserText: "Please draft a contract for my producer agreement with a split sheet",
    messageCount: 4,
    historyChars: 7000,
  });
  assert.equal(doc.complexity, "complex");
  assert.ok(doc.reasons.includes("document/deliverable intent"));
  const long = scoreRequest({ lastUserText: "x".repeat(1500), messageCount: 2 });
  assert.equal(long.complexity, "standard");
});

test("BYOK encryption round-trips and is bound to user + provider", () => {
  const envelope = encryptKey("sk-or-test-1234567890", "user-1", "openrouter");
  assert.ok(!envelope.includes("sk-or-test"));
  assert.equal(decryptKey(envelope, "user-1", "openrouter"), "sk-or-test-1234567890");
  assert.throws(() => decryptKey(envelope, "user-2", "openrouter"));
  assert.throws(() => decryptKey(envelope, "user-1", "gemini"));
});

test("nudge rules: cap states win, anonymous quiz invite needs 3 pageviews", () => {
  const none = new Set<string>();
  const base = {
    signedIn: true,
    path: "/app/home",
    secondsOnPage: 10,
    sessionPageviews: 1,
    repeatViews: 0,
    scrollDepthPct: 0,
    freeUsed: 0,
    freeLimit: 20,
  };
  assert.equal(pickNudge({ ...base, freeUsed: 20 }, none)?.id, "cap-reached");
  assert.equal(pickNudge({ ...base, freeUsed: 19 }, none)?.id, "cap-warning");
  assert.equal(pickNudge({ ...base, freeUsed: 15 }, none)?.id, "byok-explainer-15");
  assert.equal(pickNudge({ ...base, signedIn: false, path: "/", sessionPageviews: 3, freeUsed: null, freeLimit: null }, none)?.id, "quiz-invite-3pv");
  assert.equal(pickNudge({ ...base, signedIn: false, path: "/", sessionPageviews: 1, freeUsed: null, freeLimit: null }, none), null);
  // A suppressed rule falls through to the next matching rule.
  assert.equal(
    pickNudge({ ...base, freeUsed: 20 }, new Set(["cap-reached"]))?.id,
    "byok-explainer-15",
  );
});

test("nudges: auth pages never show acquisition nudges; quiz CTAs stop after the plan is seen", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync("components/agent/AgentNudges.tsx", "utf8");
  // Suppressed at both the pick site and the render site.
  assert.match(src, /AUTH_PATH_PREFIXES = \["\/signup", "\/login"\]/);
  assert.match(src, /if \(isAuthPage\) return;/);
  assert.match(src, /if \(!nudge \|\| isAuthPage\) return null;/);
  // Backwards quiz invites are skipped once the plan marker exists.
  assert.match(src, /next\.ctaHref === "\/quiz" && quizPlanSeen\(\)/);
  const quiz = readFileSync("app/(marketing)/quiz/QuizFunnel.tsx", "utf8");
  // The marker is written at the 3-question gate and at full completion.
  assert.equal((quiz.match(/QUIZ_PLAN_SEEN_KEY, "1"/g) ?? []).length, 2);
});

test("pricing surfaces: homepage labels the approved monthly All-Access price", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync("app/(marketing)/page.tsx", "utf8");
  assert.match(src, /All-Access \(\{allAccess\}\/mo\)/);
  assert.doesNotMatch(src, /All-Access \(\{allAccess\}\/(?:year|yr)\)/);
});
