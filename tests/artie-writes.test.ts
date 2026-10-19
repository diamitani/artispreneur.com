/**
 * Fix 2: Artie confirms before any write and only claims what really changed.
 * Runs the real tools against an in-memory database (tests/helpers/fake-supabase).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decideConfirmation, proposalDigest, userDeclined } from "../lib/agent/confirm";
import { buildAccountContext } from "../lib/agent/account-context";
import { SYSTEM_PROMPT } from "../lib/agent/system-prompt";
import { createAddRoadmapStepTool, createUpdateRoadmapStepTool } from "../app/api/chat/roadmap-tools";
import { createContactsTool, createSubmissionsTool } from "../app/api/chat/app-tools";
import { fakeSupabase } from "./helpers/fake-supabase";

const USER = "11111111-1111-4111-8111-111111111111";
const profileRow = { user_id: USER, intake: {
  artistName: "Test Artist", genre: "Pop", city: "Chicago", careerStage: "Emerging", proStatus: "Not registered",
  epkStatus: "No EPK", primaryGoal: "Release a debut single", bottleneck: "Marketing", dayToDayManager: "",
  priorityAreas: "", currentTools: "", completedAt: "2026-10-01T00:00:00Z", version: 1,
} };
type Exec = { execute?: (input: never, opts: never) => unknown };
const run = (t: unknown, input: Record<string, unknown>) =>
  (t as Exec).execute!(input as never, { toolCallId: "t", messages: [] } as never) as Promise<Record<string, any>>;

function setup(missing: string[] = []) {
  const db = fakeSupabase({ profiles: [profileRow] }, missing);
  const turn = (id: string, text: string) => ({ sb: db.client, userId: USER, turnId: id, latestUserText: text });
  return { db, turn };
}

// --- pure rules ---------------------------------------------------------

test("confirmation rules: later turn, unexpired, unused, not declined", () => {
  const p = { turnId: "turn-aaaa", expiresAt: new Date(Date.now() + 60_000).toISOString(), usedAt: null };
  assert.deepEqual(decideConfirmation(null, { turnId: "turn-bbbb", latestUserText: "yes" }), { ok: false, reason: "none" });
  assert.deepEqual(decideConfirmation(p, { turnId: "turn-aaaa", latestUserText: "yes" }), { ok: false, reason: "same_turn" });
  assert.deepEqual(decideConfirmation(p, { turnId: "turn-bbbb", latestUserText: "no, wait" }), { ok: false, reason: "declined" });
  assert.deepEqual(decideConfirmation({ ...p, usedAt: "2026-10-19T00:00:00Z" }, { turnId: "turn-bbbb", latestUserText: "yes" }), { ok: false, reason: "used" });
  assert.deepEqual(decideConfirmation({ ...p, expiresAt: "2020-01-01T00:00:00Z" }, { turnId: "turn-bbbb", latestUserText: "yes" }), { ok: false, reason: "expired" });
  assert.deepEqual(decideConfirmation(p, { turnId: "turn-bbbb", latestUserText: "Yes, go ahead" }), { ok: true });
});

test("decline words are caught; plain agreement isn't", () => {
  for (const t of ["no", "Nope", "don't", "cancel that", "wait", "hold on", "not yet", "nevermind"]) assert.equal(userDeclined(t), true, t);
  for (const t of ["yes", "yep do it", "go ahead", "sure, sounds good"]) assert.equal(userDeclined(t), false, t);
});

test("a proposal is bound to its exact payload, regardless of key order", () => {
  assert.equal(proposalDigest(USER, "a", { x: 1, y: 2 }), proposalDigest(USER, "a", { y: 2, x: 1 }));
  assert.notEqual(proposalDigest(USER, "a", { x: 1 }), proposalDigest(USER, "a", { x: 2 }));
  assert.notEqual(proposalDigest(USER, "a", { x: 1 }), proposalDigest("other-user", "a", { x: 1 }));
});

// --- the real tools, end to end ------------------------------------------

test("add_roadmap_step: asks first, writes only after a later 'yes', then shows the real state", async () => {
  const { db, turn } = setup();
  const input = { title: "Register with ASCAP", due: "2026-11-02" };

  const first = await run(createAddRoadmapStepTool(turn("turn-0001", "add registering with ASCAP to my roadmap")), input);
  assert.equal(first.needs_confirmation, true);
  assert.equal(first.changed, false);
  assert.match(first.instruction, /Go ahead\?/);
  assert.equal((db.tables.project_workspaces ?? []).length, 0, "nothing written before the artist agrees");

  const sameTurn = await run(createAddRoadmapStepTool(turn("turn-0001", "add registering with ASCAP to my roadmap")), { ...input, confirm: true });
  assert.equal(sameTurn.changed, false, "can't confirm in the turn that proposed it");

  const changedPayload = await run(createAddRoadmapStepTool(turn("turn-0002", "yes")), { ...input, title: "Something else", confirm: true });
  assert.equal(changedPayload.changed, false, "can't swap the payload after approval");

  const ok = await run(createAddRoadmapStepTool(turn("turn-0002", "yes")), { ...input, confirm: true });
  assert.equal(ok.ok, true);
  assert.equal(ok.changed, true);
  assert.equal(ok.added.title, "Register with ASCAP");
  assert.equal(ok.roadmap_now.added_steps.length, 1, "re-read from the database");
  assert.equal(ok.roadmap_now.added_steps[0].due, "2026-11-02");
  assert.equal(ok.roadmap_now.done, 1);
  assert.equal(ok.roadmap_now.next, "2. Upload your first Master Track to the Vault");
  assert.equal((db.tables.artist_submissions ?? []).length, 0, "a roadmap step is not a submission");

  const replay = await run(createAddRoadmapStepTool(turn("turn-0003", "yes")), { ...input, confirm: true });
  assert.equal(replay.changed, false, "one approval, one write");
  assert.equal((db.tables.project_workspaces[0].tasks as unknown[]).length, 1);
});

test("a 'no' after the proposal changes nothing", async () => {
  const { db, turn } = setup();
  await run(createAddRoadmapStepTool(turn("turn-0001", "add 'book a show'")), { title: "Book a show" });
  const res = await run(createAddRoadmapStepTool(turn("turn-0002", "no, wait")), { title: "Book a show", confirm: true });
  assert.equal(res.changed, false);
  assert.match(res.error, /Nothing was changed/);
  assert.equal((db.tables.project_workspaces ?? []).length, 0);
});

test("update_roadmap_step: built-in steps can't be ticked by hand; added steps update after confirmation", async () => {
  const { db, turn } = setup();
  const builtIn = await run(createUpdateRoadmapStepTool(turn("turn-0001", "mark catalog done")), { step_id: "catalog", status: "completed" });
  assert.equal(builtIn.changed, false);
  assert.equal(builtIn.cannot_mark_manually, true);
  assert.equal(builtIn.do_it_here, "/app/catalog/upload");

  await run(createAddRoadmapStepTool(turn("turn-0001", "add it")), { title: "Book a show" });
  const added = await run(createAddRoadmapStepTool(turn("turn-0002", "yes")), { title: "Book a show", confirm: true });
  const id = added.added.id as string;
  const propose = await run(createUpdateRoadmapStepTool(turn("turn-0003", "mark it done")), { step_id: id, status: "completed" });
  assert.equal(propose.needs_confirmation, true);
  assert.match(propose.proposal, /Book a show/);
  const done = await run(createUpdateRoadmapStepTool(turn("turn-0004", "yep")), { step_id: id, status: "completed", confirm: true });
  assert.equal(done.changed, true);
  assert.equal(done.roadmap_now.added_steps[0].status, "completed");
  const unknown = await run(createUpdateRoadmapStepTool(turn("turn-0005", "mark x done")), { step_id: "step-nope", status: "completed" });
  assert.equal(unknown.changed, false);
});

test("storage down: says so, changes nothing", async () => {
  const { turn } = setup(["agent_proposals"]);
  const res = await run(createAddRoadmapStepTool(turn("turn-0001", "add it")), { title: "Book a show" });
  assert.equal(res.changed, false);
  assert.match(res.error, /Nothing was changed/);
});

test("contacts: missing table is reported plainly before any proposal; writes need a yes", async () => {
  const down = setup(["artist_contacts"]);
  const res = await run(createContactsTool(down.turn("turn-0001", "add Jane")), { action: "add", contact: { name: "Jane Doe", role: "booker" } });
  assert.match(res.error, /isn't set up yet/);
  assert.equal(down.db.tables.agent_proposals?.length ?? 0, 0, "no proposal for something that can't happen");

  const { db, turn } = setup();
  const contact = { name: "Jane Doe", role: "booker" };
  const ask = await run(createContactsTool(turn("turn-0001", "add Jane")), { action: "add", contact });
  assert.equal(ask.needs_confirmation, true);
  assert.equal((db.tables.artist_contacts ?? []).length, 0);
  const ok = await run(createContactsTool(turn("turn-0002", "yes")), { action: "add", contact, confirm: true });
  assert.equal(ok.changed, true);
  assert.equal(db.tables.artist_contacts.length, 1);
  const list = await run(createContactsTool(turn("turn-0003", "who's in my contacts")), { action: "list" });
  assert.equal(list.count, 1, "reads need no confirmation");
});

test("submissions: add needs a yes too", async () => {
  const { db, turn } = setup();
  const submission = { title: "SXSW 2027 showcase", kind: "showcase" };
  const ask = await run(createSubmissionsTool(turn("turn-0001", "track SXSW")), { action: "add", submission });
  assert.equal(ask.needs_confirmation, true);
  assert.equal((db.tables.artist_submissions ?? []).length, 0);
  const ok = await run(createSubmissionsTool(turn("turn-0002", "go ahead")), { action: "add", submission, confirm: true });
  assert.equal(ok.changed, true);
});

// --- prompt + wiring -----------------------------------------------------

test("prompt: ask before writes, claim only real changes, roadmap ≠ submissions", () => {
  assert.match(SYSTEM_PROMPT, /ask "Go ahead\?" first/);
  assert.match(SYSTEM_PROMPT, /only when the tool returned ok: true and changed: true/);
  assert.match(SYSTEM_PROMPT, /contacts \(manage_contacts\) are NOT roadmap steps/);
  const ctx = buildAccountContext({ today: new Date("2026-10-19T12:00:00Z"), planName: "Free", profile: null, roadmap: null,
    pending: [{ action: "add_roadmap_step", payload: { title: "Book a show" }, summary: "I'll add \"Book a show\" to your roadmap." }] });
  assert.match(ctx, /Waiting for the artist's yes/);
  assert.match(ctx, /add_roadmap_step \{"title":"Book a show"\}/);
});

test("route: write tools registered (incl. BYOK), one turn id per request, no 'don't ask permission'", () => {
  const src = readFileSync(new URL("../app/api/chat/route.ts", import.meta.url), "utf8");
  assert.equal(src.match(/\[ADD_ROADMAP_STEP_TOOL_NAME\]/g)?.length, 2);
  assert.equal(src.match(/\[UPDATE_ROADMAP_STEP_TOOL_NAME\]/g)?.length, 2);
  assert.match(src, /turnId: randomUUID\(\)/);
  assert.match(src, /listPendingProposals/);
  assert.doesNotMatch(src, /Do not ask for permission/);
  const sql = readFileSync(new URL("../supabase/migrations/030_agent_proposals.sql", import.meta.url), "utf8");
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke all on public\.agent_proposals from public, anon, authenticated/);
});
