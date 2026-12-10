import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { signRequest } from "../lib/agent/job-signing";
import { LongRunUnavailableError } from "../lib/agent/long-run";

const ARTIST = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const CONV = "33333333-3333-4333-8333-333333333333";
const RESERVATION = "44444444-4444-4444-8444-444444444444";
const JOB = "job_" + "a".repeat(32);
const SECRET = "fixture-shared-secret-".padEnd(40, "x");
const result = { text: "Fixture draft", files: [], steps: 1, toolCalls: 0, usage: { inputTokens: 4, outputTokens: 8 }, generationIds: ["fixture-only"], model: "fixture" };
let user: string | null = ARTIST;
const credited: unknown[][] = [];
const replies: unknown[][] = [];
let ownerCheck = "";
process.env.LONG_RUN_BACKEND = "cloudflare";
process.env.CF_AGENTS_SECRET = SECRET;

mock.module("../lib/supabase/server.ts", { namedExports: {
  getRequestUser: async () => user ? { id: user } : null,
  isSupabaseConfigured: () => true,
  createServiceClient: () => ({
    from: () => {
      const query = { select: () => query, eq: (k: string, value: string) => { if (k === "user_id") ownerCheck = value; return query; }, maybeSingle: async () => ({ data: ownerCheck === ARTIST ? { id: CONV } : null }) };
      return query;
    },
  }),
} });
mock.module("../lib/agent/long-run.ts", { namedExports: {
  LongRunUnavailableError,
  selectLongRunBackend: () => ({ durable: true, status: async (id: string, owner: string) => {
    if (id !== JOB || owner !== ARTIST) throw new LongRunUnavailableError("HTTP 404");
    return { jobId: id, state: "succeeded", result };
  } }),
} });
mock.module("../lib/desks/server.ts", { namedExports: {
  isUuid: (id: string) => id === CONV,
  recordAssistantTurn: async (...a: unknown[]) => { replies.push(a.slice(1)); },
} });
mock.module("../lib/credits/server.ts", { namedExports: {
  gatewayCostUsd: async () => 0.002,
  settleRunCredits: async (...a: unknown[]) => { credited.push(a); },
  creditsEnabled: () => true,
} });
mock.module("../lib/ai/paid-budget.ts", { namedExports: { settlePaidAi: async () => assert.fail("fixture uses credits, not tokens") } });
mock.module("../lib/cost.ts", { namedExports: { logRun: async () => undefined } });


test("status returns the durable result to its artist, not another artist or a signed-out viewer", async () => {
  const status = await import("../app/api/agent-jobs/[id]/route");
  const req = new NextRequest(`https://example.test/api/agent-jobs/${JOB}`);
  const params = { id: JOB };
  const res = await status.GET(req, { params });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.deepEqual((await res.json()).result, result);
  user = OTHER;
  assert.equal((await status.GET(req, { params })).status, 404);
  user = null;
  assert.equal((await status.GET(req, { params })).status, 401);
});

test("only the signed Worker callback settles fixture credits and saves the result in the artist's own history", async () => {
  const callback = await import("../app/api/agent-jobs/callback/route");
  const path = "/api/agent-jobs/callback";
  const data = { jobId: JOB, userId: ARTIST, agentKind: "press", state: "succeeded", result,
    meta: { conversationId: CONV, title: "Fixture job", billing: { mode: "credits", reservationId: RESERVATION, reserved: 6 } } };
  const post = (body: string, headers: HeadersInit = {}) => callback.POST(new NextRequest(`https://example.test${path}`, { method: "POST", body, headers }));
  const raw = JSON.stringify(data);
  assert.equal((await post(raw)).status, 401);
  assert.equal(credited.length, 0);
  const h = await signRequest(SECRET, { audience: "app", method: "POST", path, body: raw });
  assert.equal((await post(raw, h)).status, 200);
  assert.deepEqual(credited, [[ARTIST, RESERVATION, 6, 0.002, "fixture", undefined]]);
  assert.equal(ownerCheck, ARTIST);
  assert.deepEqual(replies, [[ARTIST, CONV, "**Fixture job** is done.\n\nFixture draft"]]);
});
