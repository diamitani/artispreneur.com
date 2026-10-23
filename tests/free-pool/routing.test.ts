import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

/**
 * Free-pool routing guarantees (source-level, same style as tests/byok):
 * the pool must never silently burn paid gateway spend, and a failed pool
 * turn must never count against the artist's daily allowance.
 */

test("pool providers are free-tier accounts only, ordered Groq then Google, never the AI Gateway", () => {
  const pool = readFileSync("lib/ai/free-pool.ts", "utf8");
  assert.match(pool, /api\.groq\.com\/openai\/v1/);
  assert.match(pool, /createGoogleGenerativeAI/);
  // The paid gateway must not be constructible from the pool module.
  assert.doesNotMatch(pool, /createGateway|AI_GATEWAY_API_KEY|paidModel/);
  // Pool keys come from dedicated env vars, never from the gateway key.
  assert.match(pool, /FREE_POOL_GROQ_API_KEY/);
  assert.match(pool, /FREE_POOL_GOOGLE_API_KEY/);
  // Groq is attempted before Google (documented order).
  assert.ok(pool.indexOf("groqPool()") < pool.indexOf("googlePool(region)"), "groq first");
  // Gemini leg stays hard-disabled until end-user age-eligibility controls ship.
  assert.match(pool, /GOOGLE_LEG_ELIGIBILITY_CONTROLS_LIVE = false/);
  // Kill switch restores the gateway path.
  assert.match(pool, /ARTISPRENEUR_FREE_CHAT_PATH === "gateway"/);
});

test("pool turns never reserve or settle paid budget and are refunded on failure", () => {
  const chat = readFileSync("app/api/chat/route.ts", "utf8");
  // No gateway reservation for pool turns.
  assert.match(chat, /credential \|\| usePool\s*\n?\s*\? \{ allowed: true, storeError: false, needsKey: false \}/);
  // settle() is a no-op for pool turns - no paid usage can be recorded.
  assert.match(chat, /if \(credential \|\| usePool \|\| settled\) return;/);
  // Every failure path refunds the reserved message: sync catch, stream
  // onError, and the all-providers-busy card.
  const refunds = (chat.match(/refundMessage\(\)/g) ?? []).length;
  assert.ok(refunds >= 4, `expected refund on every failure path, found ${refunds}`);
  // Pool saturation is an honest 429 with a BYOK action, never a silent
  // hop to the paid gateway.
  assert.match(chat, /code: "free_pool_busy"/);
  assert.match(chat, /Add your own AI key/);
  const busy = chat.slice(chat.indexOf("function freePoolBusyResponse"), chat.indexOf("export async function POST"));
  assert.doesNotMatch(busy, /paidModel|createGateway/);
});

test("pool turns get only the cost-free toolset and capped agentic loops", () => {
  const chat = readFileSync("app/api/chat/route.ts", "utf8");
  assert.match(chat, /tools: credential \|\| usePool \? byokTools : tools/);
  assert.match(chat, /stepCountIs\(usePool \? 4 : 10\)/);
  assert.match(chat, /maxOutputTokens: usePool \? 1200 : 1800/);
  // Pool turns are never traced into Langfuse (same privacy bar as BYOK).
  assert.match(chat, /isEnabled: !credential && !usePool/);
});

test("new BYOK providers are OpenAI-compatible endpoints with env-overridable models, keys stay encrypted", () => {
  const provider = readFileSync("lib/ai/provider.ts", "utf8");
  assert.match(provider, /https:\/\/openrouter\.ai\/api\/v1/);
  assert.match(provider, /https:\/\/api\.groq\.com\/openai\/v1/);
  assert.match(provider, /https:\/\/ollama\.com\/v1/);
  for (const env of ["ARTISPRENEUR_OPENROUTER_MODEL", "ARTISPRENEUR_GROQ_MODEL", "ARTISPRENEUR_OLLAMA_MODEL"]) {
    assert.match(provider, new RegExp(env));
  }
  const userKey = readFileSync("lib/ai/user-key.ts", "utf8");
  for (const p of ["openrouter", "groq", "ollama"]) assert.match(userKey, new RegExp(`"${p}"`));
  // Storage is unchanged: encrypted envelope, service-role only, and a
  // failed read never falls back to Artispreneur's key.
  assert.match(userKey, /encryptKey\(key, userId, provider\)/);
  assert.match(userKey, /if \(error\) throw new Error\("byok_store_unavailable"\)/);
  // The provider-error contract still promises: no silent switch to credits.
  assert.match(provider, /We did not switch to Artispreneur credits\./);
});

test("free allowance is 20 by default with a bounded env override", () => {
  const usage = readFileSync("lib/agent/usage.ts", "utf8");
  assert.match(usage, /ARTISPRENEUR_FREE_DAILY_MESSAGES/);
  assert.match(usage, /raw >= 1 && raw <= 100 \? raw : 20/);
});
