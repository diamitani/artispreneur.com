import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Locks two production-audit fixes (2026-11-28):
// 1. /api/health must DERIVE geminiFree from the real free-model list, not a
//    hardcoded false that would hide a regression.
// 2. The chat sidebar badge counts saved CHATS; "N saved" alone read as
//    saved documents, which it is not.
test("health route derives geminiFree from GEMINI_FREE_MODELS", () => {
  const source = readFileSync("app/api/health/route.ts", "utf8");
  assert.match(source, /geminiFree: GEMINI_FREE_MODELS\.length > 0/);
  assert.doesNotMatch(source, /geminiFree: false/);
});

test("chat sidebar badge says saved chats, not just saved", () => {
  const source = readFileSync("components/agent/AgentHomeClient.tsx", "utf8");
  assert.doesNotMatch(source, /chats\.length\} saved</);
  assert.match(source, /chats\.length\} saved chats</);
});
