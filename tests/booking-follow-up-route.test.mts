import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

let user: string | null = "artist-a";
let duplicate = false;
let unpublish = false;
let limit = false;
let failWrite = false;
let writes: Record<string, unknown>[] = [];
const requests: { table: string; filters: [string, unknown][] }[] = [];
const sb = {
  from(table: string) {
    const filters: [string, unknown][] = [];
    requests.push({ table, filters });
    const q = {
      select: () => q,
      eq: (column: string, value: unknown) => { filters.push([column, value]); return q; },
      filter: (column: string, _op: string, value: unknown) => q.eq(column, value),
      order: () => q,
      limit: async () => table === "agent_runs"
        ? { error: null, data: [{ id: "previous", finished_at: "2026-12-23T00:00:00Z" }] }
        : { error: null, data: filters.some(([column]) => column.endsWith("slug"))
          ? [...(unpublish ? [] : [{ id: "owned", user_id: "artist-a", html: "<p>Press kit</p>" }]), ...(duplicate ? [{ id: "other", user_id: "artist-b", html: "<p>Other kit</p>" }] : [])]
          : [{ id: "owned", slug: "artist-name" }] },
      maybeSingle: async () => ({ error: null, data: filters.some(([key, value]) => key === "id" && value === "owned") && filters.some(([key, value]) => key === "user_id" && value === "artist-a") ? { slug: "artist-name" } : null }),
      insert: async (row: Record<string, unknown>) => { writes.push(row); return { error: failWrite ? { code: "failure" } : null }; },
    };
    return q;
  },
};
mock.module("../lib/supabase/server.ts", { namedExports: {
  isSupabaseConfigured: () => true,
  getRequestUser: async () => user ? { id: user } : null,
  createServiceClient: () => sb,
} });
mock.module("../lib/rate-limit.ts", { namedExports: { checkEndpointRateLimit: async () => ({ allowed: !limit, retryAfterSeconds: 30 }) } });
const { GET, POST } = await import("../app/api/artie/booking-follow-up/route.ts");
const input = { to: "booking@example.net", subject: "Holiday concert", detail: "Holiday concert", epkId: "owned" };
function call(body: object, flags: Record<string, string> = {}) {
  return POST(new NextRequest("https://www.artispreneur.com/api/artie/booking-follow-up", {
    method: "POST", headers: { "Content-Type": "application/json", ...flags }, body: JSON.stringify(body),
  }));
}

test("production handler verifies the published kit and writes a real private receipt without storing draft content", async () => {
  const res = await call(input);
  assert.equal(res.status, 201);
  assert.equal(res.headers.get("cache-control"), "private, no-store");
  const { draft, receipt } = await res.json();
  assert.equal(draft.to, input.to);
  assert.match(draft.body, /Holiday concert/);
  assert.equal(draft.epkUrl, "https://www.artispreneur.com/sites/artist-name");
  assert.equal(draft.status, "draft_pending_review");
  assert.equal(writes[0].id, receipt.id);
  assert.equal(writes[0].user_id, "artist-a");
  assert.doesNotMatch(JSON.stringify(writes[0]), /Holiday|example\.net|artist-name/);
  assert.ok(requests.some((q) => q.table === "epk_packages" && q.filters.some(([key, v]) => key === "user_id" && v === "artist-a")));
  assert.ok(requests.some((q) => q.table === "epk_packages" && q.filters.some(([key, v]) => key.endsWith("published") && v === "true")));
});

test("signed-out, foreign, stale, duplicate and malformed requests do not draft, and a receipt error cannot look successful", async () => {
  const before = writes.length;
  user = null;
  assert.equal((await call(input)).status, 401);
  user = "artist-b";
  assert.equal((await call(input)).status, 422);
  user = "artist-a";
  unpublish = true;
  assert.equal((await call(input)).status, 422);
  unpublish = false;
  duplicate = true;
  assert.equal((await call(input)).status, 422);
  duplicate = false;
  assert.equal((await call(input, { "sec-fetch-site": "cross-site" })).status, 400);
  assert.equal((await call({ ...input, thread: "a".repeat(5000) })).status, 413);
  limit = true;
  assert.equal((await call(input)).status, 429);
  limit = false;
  assert.equal(writes.length, before);
  failWrite = true;
  assert.equal((await call(input)).status, 503);
  failWrite = false;
});

test("GET returns only owner-scoped published kit choices and minimum receipt metadata", async () => {
  const res = await GET();
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { kits: [{ id: "owned", slug: "artist-name" }], runs: [{ id: "previous", at: "2026-12-23T00:00:00Z" }] });
  for (const q of requests.slice(-2)) assert.ok(q.filters.some(([k, v]) => k === "user_id" && v === "artist-a"));
  assert.ok(requests.at(-1)?.filters.some(([k, v]) => k === "input->>kind" && v === "booking-follow-up"));
});
