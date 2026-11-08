/** REST + tools: privacy, rate limits, fail-closed runs, REST/MCP parity. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import assert from "node:assert/strict";
import { test } from "node:test";
import { createApp, sameSecret, type AppDeps, type RunsGateway } from "../src/app";
import { containsEmail, confidenceFor, isStale, redactContacts, REDACTED, toDirectoryRecord } from "../src/envelope";
import { decide, nextUtcMidnight } from "../src/limits";
import { buildDirectoryParams, DIRECTORY_SELECT, PostgrestStore, safeTerm, totalFromContentRange } from "../src/store";
import { findVenues, schemas } from "../src/tools";
import { FakeStore, ROWS } from "./fakes";

function deps(over: Partial<AppDeps> = {}, limit = 100): AppDeps & { store: FakeStore; started: unknown[] } {
  let count = 0;
  const started: unknown[] = [];
  const runs: RunsGateway = {
    start: async (id, input) => (started.push({ id, ...input }), { id, status: "queued" }),
    get: async () => null,
    approve: async () => null,
    reject: async () => null,
    retry: async () => null,
  };
  const store = new FakeStore();
  return {
    store,
    started,
    limiter: async () => {
      const r = decide(count, limit);
      count = r.countAfter;
      return { allowed: r.allowed, limit: r.limit, remaining: r.remaining, resetAt: r.resetAt };
    },
    mcp: async () => new Response("mcp"),
    runs,
    config: { runsToken: "secret-token", modelConfigured: true },
    newId: () => "44444444-4444-4444-8444-444444444444",
    ...over,
  } as AppDeps & { store: FakeStore; started: unknown[] };
}

const get = (app: ReturnType<typeof createApp>, path: string, init?: RequestInit) => app.request(path, init);

test("anonymous calls never return an email or phone, even if the store leaks one", async () => {
  const app = createApp(deps());
  for (const path of ["/v1/venues?city=chicago", "/v1/contacts", "/v1/search?q=test", `/v1/venues/${ROWS[0].id}`, `/v1/contacts/${ROWS[1].id}`]) {
    const res = await get(app, path);
    assert.equal(res.status, 200, path);
    const body = await res.json<any>();
    assert.equal(containsEmail(body), false, `${path} leaked an email`);
    assert.doesNotMatch(JSON.stringify(body), /555[ -]?01/, `${path} leaked a phone`);
    assert.doesNotMatch(JSON.stringify(body), /contact_email|contact_phone/, `${path} leaked a contact column`);
  }
});

test("free-text contact details are redacted", () => {
  assert.equal(redactContacts("mail a@b.co now"), `mail ${REDACTED} now`);
  assert.equal(redactContacts("call +1 (312) 555-0199"), `call ${REDACTED}`);
  assert.equal(redactContacts("Capacity 250 since 2019"), "Capacity 250 since 2019");
  assert.equal(redactContacts(null), null);
});

test("every record carries the envelope with a rule-based confidence", () => {
  const now = new Date("2026-11-07T00:00:00Z");
  const r = toDirectoryRecord(ROWS[1], now);
  assert.equal(r.type, "contact");
  assert.equal(r.verification.stale, true);
  assert.equal(r.confidence, 0.4); // unchecked 0.5, stale −0.1
  assert.equal(confidenceFor({ verification_status: "valid", verified: true, last_verified_at: now.toISOString() }, now), 0.95);
  assert.equal(confidenceFor({ verification_status: "bounced", verified: false, last_verified_at: null }, now), 0.1);
  assert.equal(isStale("2026-07-01T00:00:00Z", now), true);
  assert.equal(isStale("2026-10-01T00:00:00Z", now), false);
  assert.ok(r.license.includes("public fields only"));
});

test("venues and contacts query the right categories", async () => {
  const d = deps();
  const app = createApp(d);
  await get(app, "/v1/venues?city=chicago");
  await get(app, "/v1/contacts");
  await get(app, "/v1/contacts?category=Press");
  assert.deepEqual(d.store.queries[0].categories, ["Venues"]);
  assert.deepEqual(d.store.queries[1].excludeCategories, ["Venues"]);
  assert.deepEqual(d.store.queries[2].categories, ["Press"]);
  // A venue id is not served as a contact and vice versa.
  assert.equal((await get(app, `/v1/contacts/${ROWS[0].id}`)).status, 404);
  assert.equal((await get(app, "/v1/venues/not-a-uuid")).status, 404);
});

test("REST and the MCP tool return the same rows", async () => {
  const d = deps();
  const app = createApp(d);
  const rest = await (await get(app, "/v1/venues?city=chicago")).json<any>();
  const tool = await findVenues(d.store, schemas.venues.parse({ city: "chicago" }));
  assert.deepEqual(rest.results.map((r: { id: string }) => r.id), tool.results.map((r) => r.id));
});

test("datasets that are not live say so instead of inventing results", async () => {
  const app = createApp(deps());
  const body = await (await get(app, "/v1/events?city=chicago")).json<any>();
  assert.deepEqual(body.results, []);
  assert.match(body.notice, /No events are loaded yet/);
});

test("anonymous daily limit returns 429 with reset time, and counts once per call", async () => {
  const app = createApp(deps({}, 2));
  const a = await get(app, "/v1/venues");
  assert.equal(a.headers.get("x-ratelimit-remaining"), "1");
  await get(app, "/v1/venues");
  const c = await get(app, "/v1/venues");
  assert.equal(c.status, 429);
  assert.match((await c.json<any>()).message, /2 calls a day/);
  assert.equal((await get(app, "/v1/health")).status, 200, "health is never limited");
});

test("bad input is a 400 with field-level issues", async () => {
  const app = createApp(deps());
  const res = await get(app, "/v1/venues?limit=500");
  assert.equal(res.status, 400);
  assert.equal((await res.json<any>()).issues[0].path, "limit");
  assert.equal((await get(app, "/v1/search")).status, 400, "q is required");
});

test("feedback is filed for human review", async () => {
  const d = deps();
  const app = createApp(d);
  const res = await get(app, "/v1/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "opt_out", message: "Please remove my listing", record_id: ROWS[1].id }) });
  assert.equal(res.status, 201);
  assert.equal(d.store.issues[0].kind, "opt_out");
  assert.equal(d.store.issues[0].client, "rest");
});

test("skills come from the public catalog; unknown slugs are 404", async () => {
  const app = createApp(deps());
  const list = await (await get(app, "/v1/skills")).json<any>();
  assert.ok(list.skills.length > 20);
  assert.ok(list.skills.some((s: { slug: string }) => s.slug === "create-an-artist-bio"));
  assert.equal((await get(app, "/v1/skills/create-an-artist-bio")).status, 200);
  assert.equal((await get(app, "/v1/skills/does-not-exist")).status, 404);
  const agents = await (await get(app, "/v1/agents")).json<any>();
  assert.ok(agents.agents.every((a: { tools: string[]; completion_criteria: string[] }) => a.tools.length === 0 && a.completion_criteria.includes("Artist reviews and approves the draft before using it")));
});

test("runs fail closed: no token configured, missing token, wrong token, no model", async () => {
  const body = JSON.stringify({ skill: "create-an-artist-bio", goal: "Write my bio", requested_by: "artist-1" });
  const post = { method: "POST", headers: { "Content-Type": "application/json" }, body };
  assert.equal((await get(createApp(deps({ config: { runsToken: "", modelConfigured: true } })), "/v1/runs", post)).status, 503);
  const app = createApp(deps());
  assert.equal((await get(app, "/v1/runs", post)).status, 401);
  assert.equal((await get(app, "/v1/runs", { ...post, headers: { ...post.headers, Authorization: "Bearer wrong" } })).status, 401);
  const noModel = createApp(deps({ config: { runsToken: "secret-token", modelConfigured: false } }));
  assert.equal((await get(noModel, "/v1/runs", { ...post, headers: { ...post.headers, Authorization: "Bearer secret-token" } })).status, 503);
});

test("an authorized run starts and is not rate-limited or CORS-exposed", async () => {
  const d = deps({}, 0);
  const app = createApp(d);
  const res = await get(app, "/v1/runs", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer secret-token", Origin: "https://evil.example" },
    body: JSON.stringify({ skill: "create-an-artist-bio", goal: "Write my bio", facts: "Name: Test", requested_by: "artist-1" }),
  });
  assert.equal(res.status, 202);
  assert.equal(res.headers.get("access-control-allow-origin"), null);
  assert.equal((d.started[0] as { requestedBy: string }).requestedBy, "artist-1");
});

test("secret comparison", async () => {
  assert.equal(await sameSecret("abc", "abc"), true);
  assert.equal(await sameSecret("abc", "abd"), false);
  assert.equal(await sameSecret("abc", "abcd"), false);
});

test("store never selects contact columns and escapes filter grammar", () => {
  assert.doesNotMatch(DIRECTORY_SELECT, /contact/);
  const p = buildDirectoryParams({ q: "jazz),or(contact_email.ilike.*", limit: 20, offset: 0 });
  // The attack text stays a literal search string: still exactly two
  // conditions, no extra groups, so it cannot add its own filter.
  const or = p.get("or") ?? "";
  assert.equal(or.split(",").length, 2);
  assert.equal((or.match(/\(/g) ?? []).length, 1);
  assert.equal(safeTerm("a,b(c)*d:e"), "a b c d e");
  assert.equal(totalFromContentRange("0-19/1234"), 1234);
  assert.equal(totalFromContentRange(null), null);
});

test("PostgrestStore reads with the anon key and writes issues with the service key", async () => {
  const calls: { url: string; key: string | null; method: string }[] = [];
  const fakeFetch = (async (url: string, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    calls.push({ url: String(url), key: headers.get("apikey"), method: init?.method ?? "GET" });
    if (String(url).includes("spine_events_public")) return new Response('{"code":"PGRST205"}', { status: 404 });
    if (init?.method === "POST") return Response.json([{ id: "i-1" }], { status: 201 });
    return Response.json([], { headers: { "content-range": "*/0" } });
  }) as typeof fetch;
  const store = new PostgrestStore("https://x.supabase.co", "anon", "service", fakeFetch);
  await store.searchDirectory({ limit: 1, offset: 0 });
  const events = await store.listEvents({ limit: 1, offset: 0 });
  await store.insertIssue({ record_id: null, record_type: null, kind: "other", message: "m", reporter_contact: null, client: "test" });
  assert.equal(calls[0].key, "anon");
  assert.match(calls[0].url, /directory_listings_public/);
  assert.equal(events.unavailable !== undefined, true);
  assert.equal(calls[2].key, "service");
  assert.match(calls[2].url, /data_issues/);
  await assert.rejects(() => new PostgrestStore(undefined, undefined, undefined).searchDirectory({ limit: 1, offset: 0 }), /not configured/);
});

test("rate-limit math", () => {
  const now = new Date("2026-11-07T15:00:00Z");
  assert.deepEqual(decide(0, 2, now), { allowed: true, limit: 2, remaining: 1, resetAt: "2026-11-08T00:00:00.000Z", countAfter: 1 });
  assert.equal(decide(2, 2, now).allowed, false);
  assert.equal(nextUtcMidnight(now), "2026-11-08T00:00:00.000Z");
});
