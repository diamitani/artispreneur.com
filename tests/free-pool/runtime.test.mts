/**
 * Runtime tests for the free-pool chat path: the REAL /api/chat POST handler
 * runs with only the edges faked (auth, rate limit, Supabase usage counters,
 * credits, logging) and a controllable streamText standing in for the model
 * providers. Proves: pool failover order, refund-on-failure (message does not
 * count), no silent paid-gateway fallback (429 free_pool_busy), BYOK single
 * attempt + refund on provider failure, and key-crypto round trips for the new
 * BYOK providers.
 *
 * Run: node --experimental-test-module-mocks --conditions=react-server \
 *        --import tsx --test tests/free-pool/runtime.test.mts
 */
import { test, mock, beforeEach } from "node:test";
import assert from "node:assert/strict";

const USER = "12345678-1234-4234-8234-123456789abc";
process.env.AI_GATEWAY_API_KEY = "test-gateway-key";
process.env.FREE_POOL_GROQ_API_KEY = "test-groq-key";
process.env.FREE_POOL_GOOGLE_API_KEY = "test-google-key";
// Gemini leg gates (fail-closed): terms ack + live disclosure + known non-EEA region.
process.env.FREE_POOL_GOOGLE_TERMS_ACK = "accepted";
process.env.NEXT_PUBLIC_FREE_POOL_NOTICE = "1";
process.env.BYOK_ENCRYPTION_KEY = "a".repeat(64);
delete process.env.ARTISPRENEUR_FREE_CHAT_PATH;
delete process.env.ARTISPRENEUR_BYOK_ENABLED;

// ---------------------------------------------------------------- fakes
const db = {
  byok: null as null | { provider: string; key: string },
  reserved: 0,
  refunds: 0,
  streamCalls: [] as Array<{ modelId: string }>,
  /** Per-call behavior: "error" emits an error stream part (provider 429), "ok" emits text. */
  streamPlan: [] as Array<"error" | "ok">,
};
beforeEach(() => {
  db.byok = null; db.reserved = 0; db.refunds = 0; db.streamCalls = []; db.streamPlan = [];
});

function fakeSupabase() {
  const chain: Record<string, unknown> = {};
  for (const m of ["select", "eq", "limit", "upsert", "delete", "insert", "update"]) chain[m] = () => chain;
  chain.maybeSingle = async () => ({ data: null, error: null });
  chain.then = (resolve: (v: unknown) => unknown) => resolve({ data: [], error: null });
  return { from: () => chain };
}

mock.module("../../lib/supabase/server.ts", { namedExports: {
  getRequestUser: async () => ({ id: USER }),
  createServiceClient: () => fakeSupabase(),
  isSupabaseConfigured: () => true,
} });
mock.module("../../lib/rate-limit.ts", { namedExports: {
  checkEndpointRateLimit: async () => ({ allowed: true, retryAfterSeconds: 0, window: "minute" }),
} });
mock.module("../../lib/ai/user-key.ts", { namedExports: {
  getUserKey: async () => db.byok,
} });
mock.module("../../lib/agent/usage-server.ts", { namedExports: {
  reserveChatMessage: async () => { db.reserved += 1; return { ok: true as const, day: "2026-10-23" }; },
  refundChatMessage: async () => { db.refunds += 1; },
} });
mock.module("../../lib/entitlements.ts", { namedExports: { getTier: async () => "free" } });
mock.module("../../lib/credits/server.ts", { namedExports: {
  creditsEnabled: () => false,
  gatewayCostUsd: async () => 0,
  settleRunCredits: async () => undefined,
} });
const realCost = await import("../../lib/cost.ts");
mock.module("../../lib/cost.ts", { namedExports: { ...realCost, logRun: async () => undefined } });
mock.module("../../lib/observability/langfuse.ts", { namedExports: {
  flushLangfuse: async () => undefined,
  withLangfuseTrace: (_a: unknown, fn: () => unknown) => fn(),
} });
mock.module("@langfuse/tracing", { namedExports: {
  propagateAttributes: (_attrs: unknown, fn: () => unknown) => fn(),
} });
mock.module("../../lib/rag/index.ts", { namedExports: {
  retrieve: async () => [],
  formatRagContext: () => "",
  ragCitationSummary: () => null,
} });
mock.module("../../lib/rag/retrieve.ts", { namedExports: { retrieveKeyword: async () => [] } });
mock.module("../../lib/artist-context.ts", { namedExports: {
  getArtistContext: async () => null,
  formatArtistContextForSystem: () => "",
} });
mock.module("../../lib/roadmap-server.ts", { namedExports: { loadArtistState: async () => null } });
mock.module("../../lib/agent/proposals.ts", { namedExports: { listPendingProposals: async () => [] } });
mock.module("../../lib/skills/access.ts", { namedExports: { getSkillAccessMap: async () => new Map() } });
mock.module("../../lib/agent/account-context.ts", { namedExports: { buildAccountContext: async () => "" } });
const realTools = await import("../../app/api/chat/tools.ts");
mock.module("../../app/api/chat/tools.ts", { namedExports: {
  ...(realTools as Record<string, unknown>),
  getChatToolContext: async () => null,
} });

// Controllable streamText over the real "ai" module.
const realAi = await import("ai");
function fakeStreamText(opts: { model: { modelId?: string } }) {
  const modelId = (opts.model as { modelId?: string }).modelId ?? "unknown";
  db.streamCalls.push({ modelId });
  const behavior = db.streamPlan[db.streamCalls.length - 1] ?? "ok";
  const parts = behavior === "error"
    ? [{ type: "error", error: new Error("provider 429: quota exhausted") }]
    : [{ type: "text-delta", textDelta: "pool answer" }, { type: "finish" }];
  async function* stream() { for (const p of parts) yield p; }
  return {
    fullStream: stream(),
    toUIMessageStreamResponse: ({ headers }: { headers?: Record<string, string> }) =>
      new Response("data: pool answer\n\n", { status: 200, headers }),
  };
}
mock.module("ai", { namedExports: { ...(realAi as Record<string, unknown>), streamText: fakeStreamText } });

const { POST } = await import("../../app/api/chat/route.ts");

async function chat() {
  const req = new Request("http://test/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", "x-vercel-ip-country": "US" },
    body: JSON.stringify({ messages: [{ role: "user", content: "hello artie" }] }),
  });
  const res = await POST(req as never);
  const text = await res.text();
  let json: Record<string, unknown> | null = null;
  try { json = JSON.parse(text); } catch { /* streamed success body */ }
  return { status: res.status, json, text };
}

test("pool failover: Groq error falls through to Gemini and the message still counts", async () => {
  db.streamPlan = ["error", "ok"];
  const res = await chat();
  assert.equal(res.status, 200);
  assert.equal(db.streamCalls.length, 2);
  assert.match(db.streamCalls[0].modelId, /gpt-oss-120b/);
  assert.match(db.streamCalls[1].modelId, /flash-lite/);
  assert.equal(db.refunds, 0, "answered message must not be refunded");
});

test("all pool providers down: 429 free_pool_busy, message refunded, no paid-gateway fallback", async () => {
  db.streamPlan = ["error", "error"];
  const res = await chat();
  assert.equal(res.status, 429);
  assert.equal(db.streamCalls.length, 2, "exactly one attempt per pool provider");
  assert.equal(db.refunds, 1, "busy pool must not consume the daily message");
  assert.ok(res.json, "expected JSON error body");
  assert.match(String((res.json as Record<string, unknown>).code ?? (res.json as Record<string, unknown>).error), /free_pool_busy/);
});

test("BYOK (openrouter): single attempt, no pool failover, free counter untouched", async () => {
  db.byok = { provider: "openrouter", key: "sk-or-test" };
  db.streamPlan = ["error"];
  const res = await chat();
  assert.equal(db.streamCalls.length, 1, "BYOK gets exactly one attempt");
  assert.equal(db.reserved, 0, "BYOK turns never touch the free daily counter");
  assert.equal(db.refunds, 0, "nothing was held, so nothing is refunded");
  assert.equal(res.status, 200, "streamed response: provider failure surfaces as an in-stream error via the route's onError (providerError), not a synthetic error status");
});

test("key-crypto: new BYOK providers round-trip and reject wrong user/provider", async () => {
  const { encryptKey, decryptKey } = await import("../../lib/ai/key-crypto.ts");
  for (const provider of ["openrouter", "groq", "ollama"]) {
    const ct = encryptKey("sk-test-secret", USER, provider);
    assert.ok(!ct.includes("sk-test-secret"), "ciphertext must not contain the key");
    assert.equal(decryptKey(ct, USER, provider), "sk-test-secret");
    assert.throws(() => decryptKey(ct, "other-user", provider));
    assert.throws(() => decryptKey(ct, USER, "google"));
    assert.throws(() => decryptKey(ct.slice(0, -2) + "xx", USER, provider), "tamper must fail");
  }
});

test("free-pool env wiring: provider order + gateway kill switch", async () => {
  const { freePoolProviders, freeChatPath } = await import("../../lib/ai/free-pool.ts");
  const providers = freePoolProviders({ country: "US" });
  assert.deepEqual(providers.map(p => p.provider), ["groq", "google"]);
  assert.equal(freeChatPath(), "pool");
  process.env.ARTISPRENEUR_FREE_CHAT_PATH = "gateway";
  assert.equal(freeChatPath(), "gateway");
  delete process.env.ARTISPRENEUR_FREE_CHAT_PATH;
});

test("Gemini leg fails closed: no ack, no disclosure, unknown or EEA region -> Groq only", async () => {
  const { freePoolProviders, googleLegAllowed } = await import("../../lib/ai/free-pool.ts");
  // Region gating with ack + disclosure set (they are, suite-wide):
  assert.deepEqual(freePoolProviders({ country: "DE" }).map(p => p.provider), ["groq"], "EEA fails closed");
  assert.deepEqual(freePoolProviders({ country: "GB" }).map(p => p.provider), ["groq"], "UK fails closed");
  assert.deepEqual(freePoolProviders({ country: "CH" }).map(p => p.provider), ["groq"], "Switzerland fails closed");
  assert.deepEqual(freePoolProviders({ country: null }).map(p => p.provider), ["groq"], "unknown region fails closed");
  assert.equal(googleLegAllowed({ country: "US" }).ok, true);
  delete process.env.FREE_POOL_GOOGLE_TERMS_ACK;
  assert.equal(googleLegAllowed({ country: "US" }).reason, "terms_not_acknowledged");
  process.env.FREE_POOL_GOOGLE_TERMS_ACK = "accepted";
  delete process.env.NEXT_PUBLIC_FREE_POOL_NOTICE;
  assert.equal(googleLegAllowed({ country: "US" }).reason, "disclosure_not_live");
  process.env.NEXT_PUBLIC_FREE_POOL_NOTICE = "1";
});
