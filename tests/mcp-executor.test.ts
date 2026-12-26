/**
 * Signed-in MCP executor tools (lib/mcp/executor-tools.ts): contract tests.
 *
 * The dispatcher is pure; every database / Composio / EPK boundary is an
 * injected dep, so these run under plain tsx with fakes that record calls.
 * Auth (anonymous -> OAuth challenge) is covered through the real unified
 * handler in tests/mcp-unified.test.ts.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DRAFT_ACTIONS, EXECUTOR_TOOLS, EXECUTOR_TOOL_NAMES, EXECUTOR_WRITE_NAMES, callExecutorTool, type CatalogRow, type ExecutorDeps } from "../lib/mcp/executor-tools";

type Calls = Record<string, unknown[]>;
const USER = "user-a";
const TRACK_ID = "6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f";
const CONTACT_ID = "0b6c5d4e-3f2a-4b1c-9d8e-7f6a5b4c3d2e";

function fakeDeps(over: Partial<ExecutorDeps> = {}, state: { tracks?: CatalogRow[]; access?: Record<string, string>; gmail?: { id: string; alias: string | null }[] } = {}) {
  const calls: Calls = {};
  const log = (k: string, v: unknown) => { (calls[k] ??= []).push(v); };
  const tracks = state.tracks ?? [];
  const deps: ExecutorDeps = {
    songs: { list: async () => ({ key_sheet: {}, songs: [] }), record: async () => ({ ok: true as const, title: "One" }) },
    allowWrite: async () => true,
    getSkillAccess: async () => (state.access ?? { "create-an-epk": "subscription", "write-artist-bio": "subscription" }) as never,
    chargeSkill: async (slug) => { log("charge", slug); return { ok: true }; },
    skillExists: (slug) => ["create-an-epk", "write-artist-bio"].includes(slug),
    deskIdFor: async (kind) => { log("desk", kind); return "desk-main"; },
    saveItem: async (a) => { log("save", a); return "item-1"; },
    catalogScopeError: async () => null,
    findTrack: async (by) => { log("find", by); return tracks.find((t) => (by.id ? t.id === by.id : t.isrc === by.isrc)) ?? null; },
    insertTrack: async (row) => { log("insert", row); return { id: "new-track", title: String(row.title), isrc: (row.isrc as string) ?? null, status: String(row.status), bpm: (row.bpm as number) ?? null, musical_key: (row.musical_key as string) ?? null, primary_genre: (row.primary_genre as string) ?? null }; },
    updateTrack: async (id, updates) => { log("update", { id, updates }); const t = tracks.find((x) => x.id === id)!; return { ...t, ...(updates as Partial<CatalogRow>) }; },
    buildEpk: async (args) => { log("build", args); return { saved: true, epk_id: "epk-1", live_preview_url: "/app/epk?epk=epk-1", press_pdf: { file_name: "a.pdf", download_url: "/api/epk/packages/epk-1/pdf?view=general" } }; },
    validateEpk: async (args) => { log("validate", args); return { verdict: "PASS — ready for create_document.", missing_required: [] }; },
    listGmailAccounts: async () => ({ configured: true, accounts: state.gmail ?? [{ id: "ca_1", alias: "me@artist.com" }] }),
    contactOwned: async (id) => id === CONTACT_ID,
    createPendingAction: async (input) => { log("queue", input); return { ok: true, id: "act-1" }; },
    royalties: { sb: {} as never, createRun: async (_sb, _u, input) => { log("run", input); return { ok: true, run: { id: "run-1" }, missing: [] }; }, listRuns: async () => [], sweep: async () => ({ ok: true }) as never },
    ...over,
  };
  return { deps, calls };
}

const sc = (r: { structuredContent: Record<string, any> }) => r.structuredContent;

test("executor tool definitions: oauth on every tool, strict inputs, output schemas, honest write hints", () => {
  assert.deepEqual(EXECUTOR_TOOL_NAMES, ["save_deliverable", "upsert_catalog_track", "build_epk", "queue_action_draft", "list_song_registrations", "record_song_registration", "list_royalty_destinations", "plan_royalty_registration", "sweep_catalog", "list_royalty_runs"]);
  for (const t of EXECUTOR_TOOLS as any[]) {
    assert.deepEqual(t.securitySchemes, [{ type: "oauth2", scopes: ["openid", "email", "profile"] }], t.name);
    assert.deepEqual(t._meta.securitySchemes, t.securitySchemes, t.name);
    assert.equal(t.inputSchema.additionalProperties, false, t.name);
    assert.ok(t.outputSchema, t.name);
    assert.equal(t.annotations.title, t.title, t.name);
    assert.equal(t.annotations.readOnlyHint, !EXECUTOR_WRITE_NAMES.includes(t.name), t.name);
    assert.equal(t.annotations.destructiveHint, false, t.name);
    assert.equal(t.annotations.openWorldHint, t.name === "sweep_catalog", t.name);
  }
  const queue = (EXECUTOR_TOOLS as any[]).find((t) => t.name === "queue_action_draft");
  assert.match(queue.description, /nothing goes out until the artist/);
  assert.match(queue.description, /presses Approve/);
});

test("save_deliverable saves a Library draft on the artist's desk and charges only named skills", async () => {
  const { deps, calls } = fakeDeps();
  const out = await callExecutorTool(USER, "save_deliverable", { type: "plan", title: "Rollout", body: "# Plan\n[CONFIRM] date" }, deps);
  assert.equal(out.isError, false);
  assert.equal(sc(out).saved, true);
  assert.equal(sc(out).item_id, "item-1");
  assert.deepEqual(calls.desk, ["main"]);
  assert.equal((calls.save[0] as any).type, "plan");
  assert.equal(calls.charge, undefined, "no skill named, nothing charged");

  const withSkill = await callExecutorTool(USER, "save_deliverable", { type: "bio", title: "Bio", body: "Bio text", desk: "press", skill: "write-artist-bio" }, deps);
  assert.equal(sc(withSkill).saved, true);
  assert.deepEqual(calls.charge, ["write-artist-bio"]);
  assert.deepEqual(calls.desk, ["main", "press"]);
});

test("save_deliverable refuses locked skills with the upgrade path and saves nothing", async () => {
  const { deps, calls } = fakeDeps({}, { access: { "write-artist-bio": "locked" } });
  const out = await callExecutorTool(USER, "save_deliverable", { type: "bio", title: "Bio", body: "x", skill: "write-artist-bio" }, deps);
  assert.equal(out.isError, true);
  assert.equal(sc(out).locked, true);
  assert.equal(sc(out).plans_url, "https://www.artispreneur.com/pricing");
  assert.match(sc(out).note, /\$20\/month/);
  assert.equal(calls.save, undefined);
});

test("save_deliverable validates input and refuses tax IDs", async () => {
  const { deps, calls } = fakeDeps();
  assert.equal((await callExecutorTool(USER, "save_deliverable", { type: "nope", title: "x", body: "y" }, deps)).isError, true);
  assert.equal((await callExecutorTool(USER, "save_deliverable", { type: "doc", title: "x", body: "y", extra: 1 }, deps)).isError, true);
  assert.equal((await callExecutorTool(USER, "save_deliverable", { type: "doc", title: "x", body: "a".repeat(20_001) }, deps)).isError, true);
  const ssn = await callExecutorTool(USER, "save_deliverable", { type: "doc", title: "Tax", body: "My SSN is 123-45-6789" }, deps);
  assert.equal(ssn.isError, true);
  assert.match(sc(ssn).error, /Refused/);
  assert.equal(calls.save, undefined);
});

test("rate-limited writes change nothing", async () => {
  const { deps, calls } = fakeDeps({ allowWrite: async () => false });
  const out = await callExecutorTool(USER, "save_deliverable", { type: "doc", title: "x", body: "y" }, deps);
  assert.equal(out.isError, true);
  assert.match(sc(out).error, /Too many/);
  assert.equal(calls.save, undefined);
});

test("upsert_catalog_track creates a track with normalized ISRC, unverified rights and store links", async () => {
  const { deps, calls } = fakeDeps();
  const out = await callExecutorTool(USER, "upsert_catalog_track", { title: "Midnight Drive", isrc: "us-rc1-26-00017", bpm: 92, dsp_urls: { spotify: "https://open.spotify.com/track/abc" }, split_notes: "Jay 50 / Pat 50" }, deps);
  assert.equal(out.isError, false, JSON.stringify(sc(out)));
  assert.equal(sc(out).action, "created");
  const row = calls.insert[0] as Record<string, any>;
  assert.equal(row.isrc, "USRC12600017");
  assert.equal(row.title, "Midnight Drive");
  assert.equal(row.sync_ready, false);
  assert.equal(row.metadata.rights.status, "unverified");
  assert.equal(row.metadata.split_notes, "Jay 50 / Pat 50");
  assert.deepEqual(row.dsp_links, { spotify: "https://open.spotify.com/track/abc" });
  assert.equal(typeof row.completeness_score, "number");
  assert.ok(Array.isArray(sc(out).metadata_checklist.recommendations));
});

test("upsert_catalog_track updates by id or ISRC, never another artist's track, and validates input", async () => {
  const existing: CatalogRow = { id: TRACK_ID, title: "Old", isrc: "USRC12600017", status: "draft", bpm: null, musical_key: null, primary_genre: null, metadata: { publishing_splits: [], dsp_links: { apple: "https://music.apple.com/x" }, ai_evaluation: { stale: true } } };
  const { deps, calls } = fakeDeps({}, { tracks: [existing] });
  const byIsrc = await callExecutorTool(USER, "upsert_catalog_track", { isrc: "USRC12600017", status: "released", dsp_urls: { spotify: "https://open.spotify.com/track/abc" } }, deps);
  assert.equal(sc(byIsrc).action, "updated");
  const upd = calls.update[0] as any;
  assert.equal(upd.id, TRACK_ID);
  assert.equal(upd.updates.status, "released");
  assert.deepEqual(upd.updates.metadata.dsp_links, { apple: "https://music.apple.com/x", spotify: "https://open.spotify.com/track/abc" });
  assert.equal(upd.updates.metadata.ai_evaluation, undefined, "stale model judgments are dropped");
  assert.equal(upd.updates.title, undefined, "unsupplied fields are untouched");

  const missing = await callExecutorTool(USER, "upsert_catalog_track", { track_id: "11111111-2222-4333-8444-555555555555", title: "x" }, deps);
  assert.equal(missing.isError, true);
  assert.match(sc(missing).error, /not found/);

  for (const bad of [{ title: "x", isrc: "NOTANISRC" }, { title: "x", dsp_urls: { spotify: "http://insecure" } }, { title: "x", bpm: 999 }, { bpm: 90 }]) {
    const r = await callExecutorTool(USER, "upsert_catalog_track", bad, deps);
    assert.equal(r.isError, true, JSON.stringify(bad));
  }
  assert.equal(calls.insert, undefined);
});

test("upsert_catalog_track respects catalog workspace scope", async () => {
  const { deps, calls } = fakeDeps({ catalogScopeError: async () => ({ error: "Switch to your artist workspace", code: "workspace_scope" }) });
  const out = await callExecutorTool(USER, "upsert_catalog_track", { title: "x" }, deps);
  assert.equal(out.isError, true);
  assert.equal(sc(out).code, "workspace_scope");
  assert.equal(calls.insert, undefined);
});

test("build_epk runs the in-app builder only with EPK access, returns absolute links; validate mode saves nothing", async () => {
  const { deps, calls } = fakeDeps();
  const out = await callExecutorTool(USER, "build_epk", { artistName: "Pat Dia", genreMain: "Hip-Hop", emailAddress: "book@patdia.com" }, deps);
  assert.equal(out.isError, false);
  assert.equal(sc(out).saved, true);
  assert.equal(sc(out).live_preview_url, "https://www.artispreneur.com/app/epk?epk=epk-1");
  assert.equal(sc(out).press_pdf.download_url, "https://www.artispreneur.com/api/epk/packages/epk-1/pdf?view=general");
  assert.equal((calls.build[0] as any).artistName, "Pat Dia");
  assert.equal((calls.build[0] as any).mode, undefined);

  const v = await callExecutorTool(USER, "build_epk", { mode: "validate", variant: "booking", draft: "Booking EPK draft" }, deps);
  assert.equal(sc(v).saved, false);
  assert.equal(sc(v).mode, "validate");
  assert.equal(calls.build.length, 1, "validate never builds");
  assert.equal((await callExecutorTool(USER, "build_epk", { mode: "validate", variant: "booking" }, deps)).isError, true);

  const locked = fakeDeps({}, { access: { "create-an-epk": "locked" } });
  const l = await callExecutorTool(USER, "build_epk", { artistName: "x", genreMain: "y", emailAddress: "a@b.co" }, locked.deps);
  assert.equal(sc(l).locked, true);
  assert.equal(locked.calls.build, undefined);

  const missing = fakeDeps({ buildEpk: async () => ({ saved: false, missing: ["emailAddress"] }) });
  const m = await callExecutorTool(USER, "build_epk", { artistName: "x", genreMain: "y" }, missing.deps);
  assert.equal(m.isError, true, "an unsaved build is an error result");
  assert.deepEqual(sc(m).missing, ["emailAddress"]);
});

test("queue_action_draft only queues a pending Gmail approval: no send, exact preview, owned contacts only", async () => {
  const { deps, calls } = fakeDeps();
  const out = await callExecutorTool(USER, "queue_action_draft", { to: "sam@hideout.com", subject: "Booking: Pat Dia", body: "Hi Sam,\n...", summary: "Booking pitch to Sam at The Hideout", contact_id: CONTACT_ID }, deps);
  assert.equal(out.isError, false, JSON.stringify(sc(out)));
  assert.equal(sc(out).needs_approval, true);
  assert.equal(sc(out).status, "pending");
  assert.equal(sc(out).review_url, "https://www.artispreneur.com/app/connections");
  assert.match(sc(out).note, /Nothing has been sent/);
  const q = calls.queue[0] as any;
  assert.equal(q.toolSlug, DRAFT_ACTIONS.send_email);
  assert.equal(q.toolkitSlug, "gmail");
  assert.equal(q.connectedAccountId, "ca_1");
  assert.equal(q.contactId, CONTACT_ID);
  assert.deepEqual(q.args, { recipient_email: "sam@hideout.com", subject: "Booking: Pat Dia", body: "Hi Sam,\n..." });

  await callExecutorTool(USER, "queue_action_draft", { to: "a@b.co", subject: "s", body: "b", summary: "draft only", kind: "create_gmail_draft", contact_id: "99999999-2222-4333-8444-555555555555" }, deps);
  assert.equal((calls.queue[1] as any).toolSlug, "GMAIL_CREATE_EMAIL_DRAFT");
  assert.equal((calls.queue[1] as any).contactId, null, "someone else's contact id is dropped");
});

test("queue_action_draft fails closed without Gmail, with ambiguous accounts, or bad recipients", async () => {
  const none = fakeDeps({}, { gmail: [] });
  const r1 = await callExecutorTool(USER, "queue_action_draft", { to: "a@b.co", subject: "s", body: "b", summary: "pitch" }, none.deps);
  assert.equal(r1.isError, true);
  assert.equal(sc(r1).connect_url, "https://www.artispreneur.com/app/connections");
  const two = fakeDeps({}, { gmail: [{ id: "ca_1", alias: "a" }, { id: "ca_2", alias: "b" }] });
  const r2 = await callExecutorTool(USER, "queue_action_draft", { to: "a@b.co", subject: "s", body: "b", summary: "pitch" }, two.deps);
  assert.equal(r2.isError, true);
  assert.equal(sc(r2).accounts.length, 2);
  const r3 = await callExecutorTool(USER, "queue_action_draft", { to: "a@b.co", subject: "s", body: "b", summary: "pitch", connected_account_id: "ca_2" }, two.deps);
  assert.equal(r3.isError, false);
  const off = fakeDeps({ listGmailAccounts: async () => ({ configured: false, accounts: [] }) });
  assert.equal((await callExecutorTool(USER, "queue_action_draft", { to: "a@b.co", subject: "s", body: "b", summary: "pitch" }, off.deps)).isError, true);
  for (const to of ["not-an-email", "a@b.co, c@d.co", ""]) {
    const r = await callExecutorTool(USER, "queue_action_draft", { to, subject: "s", body: "b", summary: "pitch" }, none.deps);
    assert.equal(r.isError, true, to);
  }
  assert.equal(none.calls.queue, undefined);
  assert.equal(off.calls.queue, undefined);
});

test("royalties tools are wired through the existing dispatcher and refuse secrets", async () => {
  const { deps, calls } = fakeDeps();
  const dests = await callExecutorTool(USER, "list_royalty_destinations", {}, deps);
  assert.ok(sc(dests).destinations.length >= 5);
  const plan = await callExecutorTool(USER, "plan_royalty_registration", { destination: sc(dests).destinations[0].id, purpose: "writer_registration" }, deps);
  assert.equal(plan.isError ?? false, false);
  assert.match(sc(plan).next_step, /Nothing is submitted until you do/);
  assert.equal(calls.run.length, 1);
  const secret = await callExecutorTool(USER, "plan_royalty_registration", { destination: "bmi", purpose: "writer_registration", profile: { ssn: "123-45-6789" } }, deps);
  assert.equal(secret.isError, true);
  assert.equal(calls.run.length, 1);
  assert.deepEqual(sc(await callExecutorTool(USER, "list_royalty_runs", {}, deps)).runs, []);
});

test("unknown executor tools throw so the transport answers -32602", async () => {
  const { deps } = fakeDeps();
  await assert.rejects(() => callExecutorTool(USER, "send_email_now", {}, deps));
});

test("executor source never sends, executes or spends", () => {
  for (const file of ["lib/mcp/executor-tools.ts", "lib/mcp/executor-server.ts"]) {
    const src = readFileSync(file, "utf8");
    for (const forbidden of ["executeTool", "decideAction", "sendEmail", "streamText", "generateText", "reserveRunCredits", "@/lib/stripe"]) {
      assert.ok(!src.includes(forbidden), `${file}: ${forbidden}`);
    }
  }
  const server = readFileSync("lib/mcp/executor-server.ts", "utf8");
  // Every direct table query is scoped to the bearer's user id.
  const queries = server.match(/sb\.from\("[a-z_]+"\)/g) ?? [];
  const scoped = server.match(/\.eq\("user_id", userId\)|\{ \.\.\.row, user_id: userId \}/g) ?? [];
  assert.ok(queries.length > 0 && scoped.length >= queries.length, `${scoped.length} scoped of ${queries.length} queries`);
  assert.match(server, /costFree: true/);
});

test("record_song_registration saves only a valid work ID and says nothing was filed", async () => {
  const { deps } = fakeDeps();
  const saved: unknown[] = [];
  deps.songs = { list: async () => ({ key_sheet: {}, songs: [] }), record: async (f) => { saved.push(f); return { ok: true, title: "One" }; } };
  const track_id = "a6bb9d50-f2fb-4f66-bb4c-7d7f20068f48";
  const bad = await callExecutorTool(USER, "record_song_registration", { track_id, pro: "bmi", work_id: "no id!" }, deps);
  assert.equal(bad.isError, true);
  assert.equal(saved.length, 0);
  const ok = await callExecutorTool(USER, "record_song_registration", { track_id, pro: "bmi", work_id: "884213907" }, deps);
  const ssn = await callExecutorTool(USER, "record_song_registration", { track_id, pro: "bmi", work_id: "123-45-6789" }, deps);
  assert.equal(ssn.isError, true);
  assert.equal(ok.isError, false, JSON.stringify(sc(ok)));
  assert.match(String(sc(ok).note), /Nothing was filed/);
  assert.equal((saved[0] as { registry: string }).registry, "bmi_songview");
});
