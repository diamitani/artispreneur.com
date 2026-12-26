// Roster API and seat checkout: who can do what, and that an artist's records
// are read only for the scopes they agreed to share.
import { test, mock, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

type Row = Record<string, unknown>;
const MANAGER = { id: "mgr", email: "mgr@x.co" };
const ARTIST = { id: "art", email: "art@x.co" };
const M1 = "11111111-1111-4111-8111-111111111111";
const I1 = "22222222-2222-4222-8222-222222222222";

let user: { id: string; email?: string } | null = MANAGER;
let db: Record<string, Row[]> = {};
let broken = new Set<string>();
let reads: string[] = [];
let rpcs: { name: string; args: Row }[] = [];
let rpcResult: unknown = null;
let stripeCalls: Row[] = [];
let syncedPrice: string | null = "price_label";
let priceMatches = true;

/** Just enough of the Supabase query builder to run the real queries on rows in memory. */
function from(table: string) {
  const filters: ((r: Row) => boolean)[] = [];
  let patch: Row | null = null;
  let single = false;
  let cap = Infinity;
  const run = () => {
    if (broken.has(table)) return { data: null, error: { message: "down" } };
    const rows = (db[table] ?? []).filter((r) => filters.every((f) => f(r))).slice(0, cap);
    if (patch) rows.forEach((r) => Object.assign(r, patch));
    else reads.push(table);
    return { data: single ? rows[0] ?? null : rows, error: null };
  };
  const q: Row = {
    select: () => q, order: () => q,
    limit: (n: number) => { cap = n; return q; },
    eq: (c: string, v: unknown) => { filters.push((r) => r[c] === v); return q; },
    neq: (c: string, v: unknown) => { filters.push((r) => r[c] !== v); return q; },
    gt: (c: string, v: string) => { filters.push((r) => String(r[c]) > v); return q; },
    update: (p: Row) => { patch = p; return q; },
    upsert: (r: Row) => { (db[table] ??= []).push(r); return q; },
    maybeSingle: () => { single = true; return q; },
    then: (ok: (v: unknown) => unknown, no: (e: unknown) => unknown) => Promise.resolve(run()).then(ok, no),
  };
  return q;
}
const sb = { from, rpc: async (name: string, args: Row) => { rpcs.push({ name, args }); return { data: rpcResult, error: broken.has("rpc") ? { message: "down" } : null }; } };

mock.module("../lib/supabase/server.ts", { namedExports: { getRequestUser: async () => user, createServiceClient: () => sb, isSupabaseConfigured: () => true } });
mock.module("../lib/rate-limit.ts", { namedExports: { checkEndpointRateLimit: async () => ({ allowed: true }) } });
mock.module("../lib/analytics/posthog-server.ts", { namedExports: { trackAndFlush: async () => {} } });
mock.module("../lib/stripe.ts", { namedExports: { STRIPE_CONFIGURED: true, getStripe: () => ({
  prices: { list: async () => ({ data: syncedPrice ? [{ id: syncedPrice }] : [] }), retrieve: async () => ({ active: true, unit_amount: priceMatches ? 2500 : 9900 }) },
  checkout: { sessions: { create: async (p: Row) => { stripeCalls.push(p); return { url: "https://checkout.stripe.com/test" }; } } },
}) } });

const roster = await import("../app/api/roster/route.ts");
const invites = await import("../app/api/roster/invites/route.ts");
const invite = await import("../app/api/roster/invites/[id]/route.ts");
const member = await import("../app/api/roster/members/[id]/route.ts");
const accept = await import("../app/api/roster/accept/route.ts");
const exportCsv = await import("../app/api/roster/export/route.ts");
const checkout = await import("../app/api/billing/checkout/route.ts");
const { hashToken, listAccess, loadRosterSnapshot, viewInvite } = await import("../lib/roster/server.ts");
const { readRosterForAgent } = await import("../lib/roster/agent.ts");

const TOKEN = "a".repeat(43);
const req = (body?: unknown) => new NextRequest("https://www.artispreneur.com/api/x", { method: "POST", ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
const at = (id: string) => ({ params: { id } });
const client = sb as never;

beforeEach(() => {
  process.env.ROSTER_WORKSPACE_ENABLED = "true";
  process.env.LABEL_CHECKOUT_ENABLED = "true";
  user = MANAGER; broken = new Set(); reads = []; rpcs = []; rpcResult = null; stripeCalls = []; priceMatches = true;
  db = {
    profiles: [{ user_id: "mgr", email: "mgr@x.co", tier: "free", subscription_status: null, subscription_seats: 1 }],
    label_workspaces: [{ id: "w1", owner_user_id: "mgr", name: "North" }, { id: "w2", owner_user_id: "other", name: "South" }],
    roster_members: [{ id: M1, workspace_id: "w1", artist_user_id: "art", status: "active", display_name: "Ada", invited_email: "art@x.co", scopes: ["catalog"], consented_at: "2026-12-01" }],
    roster_invites: [{ id: I1, workspace_id: "w1", email: "art@x.co", artist_label: "Ada", status: "pending", token_hash: hashToken(TOKEN), expires_at: "2099-01-01T00:00:00Z" }],
    catalog_tracks: [{ id: "t1", user_id: "art", title: "Mine", isrc: null, status: "released" }, { id: "t2", user_id: "stranger", title: "Not yours", isrc: null, status: "released" }],
    catalog_splits: [], artist_contracts: [{ user_id: "art", title: "Secret deal", status: "sent" }], spine_audit_runs: [], spine_findings: [], project_workspaces: [],
  };
});

test("switched off, every route says no and touches nothing", async () => {
  delete process.env.ROSTER_WORKSPACE_ENABLED;
  const all = await Promise.all([
    roster.POST(req({ name: "x" })), invites.POST(req({ name: "x", email: "a@x.co" })), invite.DELETE(req(), at(I1)),
    member.PATCH(req({ scopes: ["catalog"] }), at(M1)), member.DELETE(req(), at(M1)), accept.POST(req({ token: TOKEN, scopes: ["catalog"] })), exportCsv.GET(),
  ]);
  assert.deepEqual(all.map((r) => r.status), Array(7).fill(404));
  assert.equal(reads.length + rpcs.length, 0);
});

test("signed out gets 401", async () => {
  user = null;
  assert.equal((await roster.POST(req({ name: "x" }))).status, 401);
  assert.equal((await exportCsv.GET()).status, 401);
});

test("only the scopes the artist agreed to are read, and only their rows", async () => {
  const snap = (await loadRosterSnapshot(client, "mgr"))!;
  assert.equal(reads.includes("artist_contracts"), false, "contracts were not shared, so they must not be read");
  assert.equal(reads.includes("spine_audit_runs"), false);
  assert.equal(JSON.stringify(snap).includes("Secret deal"), false);
  assert.equal(JSON.stringify(snap).includes("Not yours"), false);
  assert.deepEqual(snap.artists[0].songs, { total: 1, complete: 0 });
  assert.equal(snap.artists[0].name, "Ada");
});

test("records that fail to load are reported as unavailable, never as empty", async () => {
  broken.add("catalog_tracks");
  const snap = (await loadRosterSnapshot(client, "mgr"))!;
  assert.deepEqual(snap.artists[0].unavailable, ["catalog"]);
  assert.equal(snap.artists[0].songs, null);
  assert.deepEqual(snap.actions, []);
});

test("an account holding several artists' songs is not shown as one artist", async () => {
  db.project_workspaces = [{ user_id: "art", agent_setup: { rostrRuntime: { workspaces: [{ mode: "enterprise" }] } } }];
  assert.deepEqual((await loadRosterSnapshot(client, "mgr"))!.artists[0].unavailable, ["catalog"]);
});

test("the storage being down is an error, not an empty roster", async () => {
  broken.add("roster_members");
  await assert.rejects(loadRosterSnapshot(client, "mgr"));
  assert.equal((await exportCsv.GET()).status, 503);
  assert.equal((await readRosterForAgent(client, "mgr")).ok, false);
});

test("an invite returns a link once and stores only its hash", async () => {
  rpcResult = [{ result: "created", invite_id: I1 }];
  const res = await invites.POST(req({ name: "Ada", email: "New@X.co" }));
  assert.equal(res.status, 201);
  const { path } = await res.json();
  const token = path.split("/").pop();
  const sent = rpcs[0].args;
  assert.equal(sent.p_token_hash, hashToken(token));
  assert.equal(JSON.stringify(sent).includes(token), false);
  assert.equal(sent.p_owner, "mgr");
  assert.equal(sent.p_email, "new@x.co");
  assert.equal(sent.p_seat_limit, 3);
});

test("full rosters, own email and bad input are refused", async () => {
  rpcResult = [{ result: "no_seats" }];
  assert.equal((await invites.POST(req({ name: "Ada", email: "a@x.co" }))).status, 409);
  assert.equal((await invites.POST(req({ name: "Me", email: "MGR@x.co" }))).status, 422);
  assert.equal((await invites.POST(req({ name: "", email: "a@x.co" }))).status, 422);
  assert.equal((await invites.POST(req({ name: "Ada", email: "nope" }))).status, 422);
});

test("a manager can't cancel another roster's invite", async () => {
  user = { id: "other", email: "o@x.co" };
  assert.equal((await invite.DELETE(req(), at(I1))).status, 404);
  assert.equal(db.roster_invites[0].status, "pending");
  user = MANAGER;
  assert.equal((await invite.DELETE(req(), at(I1))).status, 200);
  assert.equal(db.roster_invites[0].status, "revoked");
});

test("only the invited email sees who the invite is from", async () => {
  assert.deepEqual(await viewInvite(client, TOKEN, ARTIST), { state: "ready", roster: "North", inviter: "mgr@x.co" });
  assert.deepEqual(await viewInvite(client, TOKEN, { id: "x", email: "x@x.co" }), { state: "wrong_email" });
  assert.deepEqual(await viewInvite(client, TOKEN, { id: "x" }), { state: "wrong_email" });
  assert.deepEqual(await viewInvite(client, "b".repeat(43), ARTIST), { state: "gone" });
  assert.deepEqual(await viewInvite(client, "' or 1=1", ARTIST), { state: "gone" });
});

test("accepting uses the signed-in artist and the manager's seat limit", async () => {
  user = ARTIST; rpcResult = "accepted";
  assert.equal((await accept.POST(req({ token: TOKEN, scopes: ["catalog"] }))).status, 200);
  assert.deepEqual([rpcs[0].args.p_user, rpcs[0].args.p_email, rpcs[0].args.p_scopes, rpcs[0].args.p_seat_limit], ["art", "art@x.co", ["catalog"], 3]);
  rpcResult = "wrong_email";
  assert.equal((await accept.POST(req({ token: TOKEN, scopes: ["catalog"] }))).status, 403);
  for (const scopes of [[], ["everything"], undefined]) assert.equal((await accept.POST(req({ token: TOKEN, scopes }))).status, 422);
});

test("only the artist can change what is shared; the manager can't widen it", async () => {
  assert.equal((await member.PATCH(req({ scopes: ["catalog", "contracts"] }), at(M1))).status, 404);
  assert.deepEqual(db.roster_members[0].scopes, ["catalog"]);
  user = ARTIST;
  assert.equal((await member.PATCH(req({ scopes: ["contracts"] }), at(M1))).status, 200);
  assert.deepEqual(db.roster_members[0].scopes, ["contracts"]);
});

test("the artist can leave, the manager can remove, strangers can't do either", async () => {
  user = { id: "other", email: "o@x.co" };
  assert.equal((await member.DELETE(req(), at(M1))).status, 404);
  user = { id: "nobody", email: "n@x.co" };
  assert.equal((await member.DELETE(req(), at(M1))).status, 404);
  assert.equal(db.roster_members[0].status, "active");
  user = ARTIST;
  assert.equal((await listAccess(client, "art")).length, 1);
  assert.equal((await member.DELETE(req(), at(M1))).status, 200);
  assert.deepEqual([db.roster_members[0].status, db.roster_members[0].scopes, db.roster_members[0].removed_by], ["removed", [], "art"]);
  assert.equal((await listAccess(client, "art")).length, 0);
  assert.equal((await loadRosterSnapshot(client, "mgr"))!.artists.length, 0);
  db.roster_members[0].status = "active"; user = MANAGER;
  assert.equal((await member.DELETE(req(), at(M1))).status, 200);
});

test("the export is the manager's own list, as a private CSV", async () => {
  const res = await exportCsv.GET();
  assert.match(res.headers.get("cache-control")!, /no-store/);
  assert.match(await res.text(), /^priority,artist,what_to_fix,details,deadline\r\n1,Ada,1 released song has no ISRC saved/);
});

test("the agent view carries the same facts and no ids or emails", async () => {
  const view = JSON.stringify(await readRosterForAgent(client, "mgr"));
  assert.match(view, /1 released song has no ISRC saved/);
  assert.equal(/art@x\.co|"art"|11111111/.test(view), false);
});

test("Label seats: off by default, and never sold at a wrong or missing price", async () => {
  process.env.LABEL_CHECKOUT_ENABLED = "";
  assert.equal((await checkout.POST(req({ slug: "label", seats: 5 }))).status, 503);
  process.env.LABEL_CHECKOUT_ENABLED = "true";
  priceMatches = false;
  assert.equal((await checkout.POST(req({ slug: "label", seats: 5 }))).status, 503);
  priceMatches = true;
  for (const seats of [undefined, 4, 51, 5.5, -1]) assert.equal((await checkout.POST(req({ slug: "label", seats }))).status, 422, String(seats));
  assert.equal(stripeCalls.length, 0);
});

test("Label seats: charges the synced price once per seat and records the count", async () => {
  assert.equal((await checkout.POST(req({ slug: "label", seats: 8 }))).status, 200);
  assert.deepEqual(stripeCalls[0].line_items, [{ price: "price_label", quantity: 8 }]);
  assert.deepEqual(stripeCalls[0].metadata, { user_id: "mgr", product_slug: "label", billing_cadence: "monthly", seats: "8" });
});

test("Label seats: no second subscription, and no sale when the plan can't be read", async () => {
  db.profiles[0].tier = "all_access";
  assert.equal((await checkout.POST(req({ slug: "label", seats: 5 }))).status, 409);
  broken.add("profiles");
  assert.equal((await checkout.POST(req({ slug: "label", seats: 5 }))).status, 503);
  assert.equal(stripeCalls.length, 0);
});
