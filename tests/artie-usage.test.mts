/**
 * Fix 4: the free plan gets exactly 20 answered Ask Artie messages a day;
 * failed requests don't count; the limit is a friendly card with a reset time.
 * Free turns route to the free pool (mocked here) and NEVER reserve against
 * the paid token budget — that is the token-burn fix.
 * Runs the REAL /api/chat handler and /api/chat/usage; only the edges are
 * faked (session, database, rate limiter, model, analytics).
 *
 * Run: node --experimental-test-module-mocks --conditions=react-server \
 *        --import tsx --test tests/artie-usage.test.mts
 */
import { test, mock, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { MockLanguageModelV3 } from "ai/test";
import { fakeSupabase, type FakeDb } from "./helpers/fake-supabase.ts";
import { FREE_DAILY_MESSAGES, formatReset, limitMessage, messageLimitFor, nextUtcMidnight, usageFrom, usageLine } from "../lib/agent/usage.ts";

const USER = "55555555-5555-4555-8555-555555555555";
process.env.AI_GATEWAY_API_KEY = "test-key";
delete process.env.ARTISPRENEUR_CREDITS_ENABLED;
delete process.env.ARTISPRENEUR_BYOK_ENABLED;

const state = { model: "ok" as "ok" | "throws" | "empty", tokensUsed: 0, tokenCap: 0 };

function makeDb(tier = "free"): FakeDb {
  return fakeSupabase({ profiles: [{ user_id: USER, tier }] }, [], {
    // Same semantics as migration 031 (proved against Postgres in tests/harness/artie-sql.test.sh).
    chat_reserve_message: ({ p_user_id, p_limit }, d) => {
      const day = new Date().toISOString().slice(0, 10);
      const rows = (d.tables.chat_message_usage ??= []);
      let row = rows.find((r) => r.user_id === p_user_id && r.usage_date === day);
      if (!row) rows.push((row = { user_id: p_user_id, usage_date: day, used: 0 }));
      if ((row.used as number) < (p_limit as number)) {
        row.used = (row.used as number) + 1;
        return { data: [{ allowed: true, used_count: row.used, usage_day: day }], error: null };
      }
      return { data: [{ allowed: false, used_count: row.used, usage_day: day }], error: null };
    },
    chat_refund_message: ({ p_user_id, p_day }, d) => {
      const row = (d.tables.chat_message_usage ?? []).find((r) => r.user_id === p_user_id && r.usage_date === p_day);
      if (row) row.used = Math.max(0, (row.used as number) - 1);
      return { data: null, error: null };
    },
    legacy_reserve_tokens: ({ p_tokens, p_cap }) => {
      state.tokenCap = p_cap as number;
      if (state.tokensUsed + (p_tokens as number) > (p_cap as number)) return { data: { allowed: false, used: state.tokensUsed }, error: null };
      state.tokensUsed += p_tokens as number;
      return { data: { allowed: true, used: state.tokensUsed, reservation_id: `r-${state.tokensUsed}` }, error: null };
    },
    legacy_settle_tokens: () => ({ data: null, error: null }),
  });
}
let db = makeDb();

function mockModel() {
  return new MockLanguageModelV3({
    doStream: async () => {
      if (state.model === "throws") throw new Error("provider down");
      const text = state.model === "empty" ? [] : [
        { type: "text-start", id: "1" },
        { type: "text-delta", id: "1", delta: "Here's your next step." },
        { type: "text-end", id: "1" },
      ];
      return {
        stream: new ReadableStream({
          start(c) {
            for (const p of [{ type: "stream-start", warnings: [] }, ...text, {
              type: "finish", finishReason: { unified: "stop", raw: "stop" },
              usage: { inputTokens: { total: 9000, noCache: 9000, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 600, text: 600, reasoning: 0 } },
            }]) c.enqueue(p);
            c.close();
          },
        }),
      };
    },
  });
}

mock.module("../lib/supabase/server.ts", { namedExports: {
  getRequestUser: async () => ({ id: USER }),
  createServiceClient: () => db.client,
  createServerAuthClient: () => db.client,
  isSupabaseConfigured: () => true,
} });
mock.module("../lib/rate-limit.ts", { namedExports: {
  checkEndpointRateLimit: async () => ({ allowed: true, retryAfterSeconds: 0, window: "minute" }),
  takeToken: async () => ({ allowed: true }),
} });
mock.module("../lib/ai/user-key.ts", { namedExports: { getUserKey: async () => null, validProvider: () => false, saveUserKey: async () => {}, deleteUserKey: async () => {} } });
mock.module("../lib/ai/provider.ts", { namedExports: {
  paidModel: () => mockModel(),
  userModel: () => mockModel(),
  userModelId: () => "test",
  providerError: () => ({ status: 502, message: "AI request failed. Try again later." }),
} });
mock.module("../lib/ai/free-pool.ts", { namedExports: {
  getFreePoolRoute: () => ({ provider: "gemini-free", modelId: "gemini/gemini-2.5-flash", model: mockModel(), supportsTools: true }),
  freePoolConfigured: () => true,
  geminiFreeKey: () => "test-key",
  openRouterKey: () => null,
} });
mock.module("../lib/cost.ts", { namedExports: { logRun: async () => undefined, safeTokens: (v: unknown) => (typeof v === "number" ? v : 0), extractRostrCost: () => null } });
mock.module("../lib/analytics/posthog-server.ts", { namedExports: { trackAndFlush: async () => undefined } });
mock.module("../lib/observability/langfuse.ts", { namedExports: { flushLangfuse: async () => undefined, isLangfuseConfigured: () => false, getLangfuseSpanProcessor: () => null } });

const { POST } = await import("../app/api/chat/route.ts");
const { GET: usageGET } = await import("../app/api/chat/usage/route.ts");

async function send(text = "What's my next step?") {
  const res = await POST(new Request("http://x/api/chat", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ messages: [{ role: "user", content: text }] }),
  }) as never);
  if (res.body && res.ok) await res.text(); // drain the stream so onEnd runs
  return res;
}
const used = () => (db.tables.chat_message_usage?.[0]?.used as number | undefined) ?? 0;

beforeEach(() => {
  db = makeDb();
  state.model = "ok"; state.tokensUsed = 0; state.tokenCap = 0;
});

test("free plan: exactly 20 answered messages, the 21st gets the limit card", async () => {
  for (let i = 1; i <= FREE_DAILY_MESSAGES; i++) {
    const res = await send();
    assert.equal(res.status, 200, `message ${i} should be answered`);
    assert.equal(used(), i);
  }
  assert.equal(state.tokenCap, 0, "free turns never reserve against the paid token budget");
  const res = await send();
  assert.equal(res.status, 429);
  const body = await res.json();
  assert.equal(body.code, "daily_limit");
  assert.equal(body.limit, 20);
  assert.equal(body.resetsAt, nextUtcMidnight().toISOString());
  assert.ok(body.actions.some((a: { href: string }) => a.href === "/pricing"), "offers the plans page");
  assert.equal(used(), 20, "the refused message isn't counted");
});

test("failed requests don't count", async () => {
  state.model = "throws";
  await send();
  assert.equal(used(), 0, "model error refunded");
  state.model = "empty";
  await send();
  assert.equal(used(), 0, "empty reply refunded");
  const bad = await POST(new Request("http://x/api/chat", { method: "POST", body: "not json" }) as never);
  assert.equal(bad.status, 400);
  assert.equal(used(), 0, "bad request refunded");
  state.model = "ok";
  await send();
  assert.equal(used(), 1);
});

test("usage endpoint: '17 of 20 left' and paid plans have no count", async () => {
  for (let i = 0; i < 3; i++) await send();
  const u = await (await usageGET(new Request("http://localhost/api/chat/usage"))).json();
  assert.deepEqual([u.limited, u.limit, u.used, u.remaining], [true, 20, 3, 17]);
  assert.equal(usageLine(u), "17 of 20 messages left today");
  db = makeDb("all_access");
  const paid = await (await usageGET(new Request("http://localhost/api/chat/usage"))).json();
  assert.equal(paid.limited, false);
});

test("paid plans aren't message-counted", async () => {
  db = makeDb("all_access");
  for (let i = 0; i < 9; i++) assert.equal((await send()).status, 200);
  assert.equal(db.tables.chat_message_usage, undefined);
});

test("reset time reads in the artist's own timezone", () => {
  const now = new Date("2026-10-19T15:00:00Z");
  const resetsAt = nextUtcMidnight(now).toISOString();
  assert.equal(resetsAt, "2026-10-20T00:00:00.000Z");
  assert.equal(formatReset(resetsAt, now, "America/Chicago"), "today at 7:00 PM");
  assert.equal(formatReset(resetsAt, now, "Europe/London"), "tomorrow at 1:00 AM");
  assert.match(limitMessage({ limit: 20, resetsAt }, now, "America/Chicago"), /all 20 .* reset today at 7:00 PM \(your time\)/);
  assert.equal(messageLimitFor("free"), 20);
  assert.equal(messageLimitFor("label"), null);
  assert.deepEqual(usageFrom(20, 25, now).remaining, 0);
});

