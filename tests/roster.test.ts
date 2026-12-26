// Roster rules: what gets flagged, in what order, and that every word shown
// comes from the artist's saved records.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { labelCheckoutEnabled, rosterEnabled } from "../lib/roster/flags";
import {
  PILOT_SEATS, artistActions, buildSnapshot, cleanScopes, rankActions, rosterCsvRows, safeCell, seatLimit, songGaps,
  type RosterRecords, type RosterSong,
} from "../lib/roster/model";

const TODAY = "2026-12-26";
const song = (over: Partial<RosterSong> = {}): RosterSong => ({
  title: "One", isrc: "USABC2600001", status: "released", splits: [{ publishing: 100, master: 100, status: "signed" }], ...over,
});
const records = (over: Partial<RosterRecords> = {}): RosterRecords => ({ catalog: null, royalties: null, contracts: null, ...over });
const kinds = (r: RosterRecords) => rankActions(artistActions({ id: "m1", name: "Ada" }, r, TODAY)).map((a) => a.kind);

test("both switches are off by default, and seats need the roster on", () => {
  assert.equal(rosterEnabled({}), false);
  assert.equal(rosterEnabled({ ROSTER_WORKSPACE_ENABLED: "1" }), false);
  assert.equal(rosterEnabled({ ROSTER_WORKSPACE_ENABLED: "true" }), true);
  assert.equal(labelCheckoutEnabled({ LABEL_CHECKOUT_ENABLED: "true" }), false);
  assert.equal(labelCheckoutEnabled({ LABEL_CHECKOUT_ENABLED: "true", ROSTER_WORKSPACE_ENABLED: "true" }), true);
});

test("paid seats count only on an active Label plan", () => {
  const p = (tier: string, subscription_status: string | null, subscription_seats: number) => ({ tier, subscription_status, subscription_seats });
  assert.equal(seatLimit(null), PILOT_SEATS);
  assert.equal(seatLimit(p("label", "active", 12)), 12);
  assert.equal(seatLimit(p("label", "trialing", 5)), 5);
  assert.equal(seatLimit(p("label", "past_due", 12)), PILOT_SEATS);
  assert.equal(seatLimit(p("pro", "active", 12)), PILOT_SEATS);
  assert.equal(seatLimit(p("label", "active", 1)), PILOT_SEATS);
});

test("a complete song has no gaps; each missing piece is named", () => {
  assert.deepEqual(songGaps(song()), []);
  assert.deepEqual(songGaps(song({ isrc: " " })), ["isrc"]);
  assert.deepEqual(songGaps(song({ splits: [] })), ["splits_missing"]);
  assert.deepEqual(songGaps(song({ splits: [{ publishing: 0, master: 0, status: "draft" }] })), ["splits_missing"]);
  assert.deepEqual(songGaps(song({ splits: [{ publishing: 50, master: 100, status: "signed" }, { publishing: 40, master: 0, status: "draft" }] })), ["splits_total", "splits_unsigned"]);
  // Thirds must not be reported as wrong because of rounding.
  assert.deepEqual(songGaps(song({ splits: Array.from({ length: 3 }, () => ({ publishing: 33.33, master: 33.34, status: "signed" })) })), []);
});

test("nothing is said about records the artist did not share or that failed to load", () => {
  assert.deepEqual(kinds(records()), []);
  assert.deepEqual(kinds(records({ catalog: "unavailable", royalties: "unavailable", contracts: "unavailable" })), []);
  assert.deepEqual(kinds(records({ catalog: [] })), ["catalog_empty"]);
});

test("missing ISRC is only chased on released songs", () => {
  assert.deepEqual(kinds(records({ catalog: [song({ isrc: null, status: "draft" })] })), []);
  assert.deepEqual(kinds(records({ catalog: [song({ isrc: null })] })), ["isrc_missing"]);
});

test("urgent things come first: passed deadlines, then nearest, then blockers", () => {
  const finding = (title: string, deadline: string | null) => ({ title, deadline, severity: "high" as const, source: "Lookup" });
  const r = records({
    catalog: [song({ title: "A", isrc: null }), song({ title: "B", splits: [{ publishing: 90, master: 100, status: "draft" }] })],
    royalties: [finding("Later", "2027-03-01"), finding("Soon", "2027-01-02"), finding("Missed", "2026-12-01"), finding("Open", null)],
    contracts: [{ title: "Deal", status: "sent" }, { title: "Draft deal", status: "draft" }, { title: "Done", status: "signed" }],
  });
  assert.deepEqual(kinds(r), ["deadline_passed", "deadline", "deadline", "splits_total", "isrc_missing", "royalty_gap", "splits_unsigned", "contract_unsigned", "contract_draft"]);
  const ranked = rankActions(artistActions({ id: "m1", name: "Ada" }, r, TODAY));
  assert.deepEqual(ranked.slice(0, 3).map((a) => a.title), ["Missed", "Soon", "Later"]);
  // A deadline today has not passed.
  assert.deepEqual(kinds(records({ royalties: [finding("Today", TODAY)] })), ["deadline"]);
});

test("messages use only saved facts, and long lists are counted, not cut silently", () => {
  const catalog = ["A", "B", "C", "D", "E"].map((title) => song({ title, isrc: null }));
  const [a] = artistActions({ id: "m1", name: "Ada" }, records({ catalog }), TODAY);
  assert.equal(a.title, "5 released songs have no ISRC saved");
  assert.equal(a.detail, `"A", "B", "C" and 2 more`);
  assert.match(a.message, /^Hi Ada, could you add the ISRC for "A", "B", "C" and 2 more\?/);
  const [b] = artistActions({ id: "m1", name: "Ada" }, records({ catalog: [song({ splits: [{ publishing: 95, master: 100, status: "signed" }] })] }), TODAY);
  assert.equal(b.detail, `"One" (publishing 95%)`);
});

test("artists over the seat limit are shown as paused, with no records", () => {
  const snap = buildSnapshot({
    workspace: { id: "w", name: "R" }, limit: 1, today: TODAY, invites: [{ id: "i", name: "C", email: "c@x.co", expiresAt: "2027-01-01" }],
    members: [
      { memberId: "1", name: "Ada", email: null, scopes: ["catalog"], since: null, records: records({ catalog: [song(), song({ isrc: null })] }) },
      { memberId: "2", name: "Ben", email: null, scopes: ["catalog"], since: null, records: null },
    ],
  });
  assert.deepEqual(snap.artists.map((a) => [a.paused, a.songs]), [[false, { total: 2, complete: 1 }], [true, null]]);
  assert.deepEqual(snap.seats, { limit: 1, used: 3 });
});

test("only known scopes survive", () => {
  assert.deepEqual(cleanScopes(["contracts", "everything", "catalog"]), ["catalog", "contracts"]);
  assert.deepEqual(cleanScopes("catalog"), []);
});

test("artist-typed text can't run as a spreadsheet formula", () => {
  for (const bad of ["=HYPERLINK(1)", "+1", "-1", "@x"]) assert.equal(safeCell(bad), `'${bad}`);
  assert.equal(safeCell("Normal"), "Normal");
  const snap = buildSnapshot({ workspace: { id: "w", name: "R" }, limit: 3, today: TODAY, invites: [], members: [
    { memberId: "1", name: "=cmd()", email: null, scopes: ["catalog"], since: null, records: records({ catalog: [] }) }] });
  assert.equal(rosterCsvRows(snap)[0].artist, "'=cmd()");
});

test("the public page follows the switches and shows no made-up artists or numbers", () => {
  const page = readFileSync("app/(marketing)/for-managers/page.tsx", "utf8");
  assert.match(page, /const open = rosterEnabled\(\)/);
  assert.match(page, /const selling = labelCheckoutEnabled\(\)/);
  assert.match(page, /Not open yet/);
  assert.match(page, /It isn't on sale yet/);
});
