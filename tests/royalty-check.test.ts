import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_SONGS,
  buildReport,
  gateMetrics,
  initFindings,
  normalizeIsrc,
  parseSongs,
  sanitizeFindings,
  selfCheck,
  validateCheckRequest,
  type GateRow,
  type SongFinding,
} from "../lib/royalty-check/check";

const validBody = {
  email: "Artist@Example.com",
  artistName: "Nova Reign",
  pro: "bmi",
  mlc: "no",
  soundexchange: "unsure",
  splits: "some",
  listeners: "5k-50k",
  songs: "Midnight Drive | Jay Cole | US-RC1-26-00017\nGold Teeth",
};

const finding = (title: string, over: Partial<SongFinding> = {}): SongFinding => ({
  title,
  pro: "found",
  mlc: "found",
  soundexchange: "found",
  note: "",
  ...over,
});

test("ISRCs are normalized; junk is dropped", () => {
  assert.equal(normalizeIsrc("us-rc1-26-00017"), "USRC12600017");
  assert.equal(normalizeIsrc("USRC1 26 00017"), "USRC12600017");
  assert.equal(normalizeIsrc("not an isrc"), "");
});

test("songs: one per line, columns split on | or tab, list markers and duplicates removed", () => {
  const songs = parseSongs("1. Midnight Drive | Jay Cole | USRC12600017\n\n- Gold Teeth\tAmara\nmidnight drive\nLove - Remix, Pt. 2");
  assert.deepEqual(songs, [
    { title: "Midnight Drive", cowriters: "Jay Cole", isrc: "USRC12600017" },
    { title: "Gold Teeth", cowriters: "Amara", isrc: "" },
    { title: "Love - Remix, Pt. 2", cowriters: "", isrc: "" },
  ]);
});

test("songs are capped", () => {
  const text = Array.from({ length: MAX_SONGS + 10 }, (_, i) => `Song ${i}`).join("\n");
  assert.equal(parseSongs(text).length, MAX_SONGS);
});

test("validation: a good request passes and the email is lowercased", () => {
  const r = validateCheckRequest(validBody);
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.value.email, "artist@example.com");
    assert.equal(r.value.songs.length, 2);
    assert.equal(r.value.songs[0].isrc, "USRC12600017");
  }
});

test("validation: bad email, missing answers and no songs are rejected", () => {
  assert.equal(validateCheckRequest({ ...validBody, email: "nope" }).ok, false);
  assert.equal(validateCheckRequest({ ...validBody, pro: "spotify" }).ok, false);
  assert.equal(validateCheckRequest({ ...validBody, listeners: undefined }).ok, false);
  assert.equal(validateCheckRequest({ ...validBody, songs: "\n  \n" }).ok, false);
  assert.equal(validateCheckRequest({ ...validBody, artistName: "  " }).ok, false);
});

test("self-check: no PRO, no MLC, no SoundExchange and missing splits are all flagged", () => {
  const r = selfCheck({ pro: "none", mlc: "no", soundexchange: "no", distributor: "DistroKid", splits: "none", publisher: "" });
  const status = Object.fromEntries(r.map((x) => [x.id, x.status]));
  assert.deepEqual(status, { pro: "at_risk", mlc: "at_risk", soundexchange: "at_risk", distributor: "ok", splits: "at_risk" });
});

test("self-check: a publishing admin usually covers The MLC, so it's 'we'll check', not a gap", () => {
  const mlc = selfCheck({ pro: "ascap", mlc: "no", soundexchange: "yes", distributor: "TuneCore", splits: "solo", publisher: "Songtrust" }).find((x) => x.id === "mlc");
  assert.equal(mlc?.status, "unknown");
  assert.match(mlc?.finding ?? "", /Songtrust/);
});

test("self-check: SoundExchange is never described as collecting Spotify streams", () => {
  const sx = selfCheck({ pro: "bmi", mlc: "yes", soundexchange: "no", distributor: "", splits: "all", publisher: "" }).find((x) => x.id === "soundexchange");
  assert.match(sx?.pays ?? "", /Not Spotify or Apple Music/);
});

test("findings: initFindings keeps recorded results by title; sanitize drops junk", () => {
  const songs = parseSongs("A\nB");
  const kept = initFindings(songs, [finding("a", { mlc: "missing" })]);
  assert.equal(kept[0].mlc, "missing");
  assert.equal(kept[1].pro, "unchecked");
  const clean = sanitizeFindings([{ title: "X", pro: "found", mlc: "bogus" }, null, { pro: "found" }, "x"]);
  assert.deepEqual(clean, [{ title: "X", pro: "found", mlc: "unchecked", soundexchange: "unchecked", note: "" }]);
});

test("report: lists only songs with gaps, the matching fix steps, and labels money as an estimate", () => {
  const report = buildReport({
    artistName: "Nova Reign",
    selfCheck: selfCheck({ pro: "bmi", mlc: "no", soundexchange: "yes", distributor: "DistroKid", splits: "none", publisher: "" }),
    findings: [finding("Midnight Drive", { mlc: "missing" }), finding("Gold Teeth")],
    estimatedGapUsd: 420,
  });
  assert.match(report, /We checked 2 songs\. 1 has at least one registration missing or wrong/);
  assert.match(report, /- Midnight Drive: missing from The MLC/);
  assert.doesNotMatch(report, /- Gold Teeth:/);
  assert.match(report, /The MLC: Sign in at portal\.themlc\.com/);
  assert.doesNotMatch(report, /SoundExchange: Sign in/);
  assert.match(report, /about \$420\. This is an estimate/);
  assert.match(report, /Signed split sheets/);
  assert.match(report, /never sign in to your accounts or file anything for you/);
});

test("report: says so honestly when nothing has been looked up yet", () => {
  const report = buildReport({ artistName: "N", selfCheck: [], findings: initFindings(parseSongs("A")), estimatedGapUsd: null });
  assert.match(report, /haven't finished the song-by-song lookups/);
  assert.doesNotMatch(report, /estimate/);
});

test("gate: no verdict under 15 reviewed target artists", () => {
  const rows: GateRow[] = [{ listeners: "5k-50k", status: "report_sent", findings: [finding("A", { pro: "missing" })], estimatedGapUsd: 500, paid: true }];
  const m = gateMetrics(rows);
  assert.equal(m.gatePassed, null);
  assert.equal(m.targetGapPct, 100);
  assert.equal(m.paid, 1);
});

test("gate: measured only on reviewed artists with 5K+ listeners; passes at 40% and $250 median", () => {
  const gapRow = (usd: number): GateRow => ({ listeners: "50k-250k", status: "report_sent", findings: [finding("A", { mlc: "missing" })], estimatedGapUsd: usd, paid: false });
  const cleanRow: GateRow = { listeners: "5k-50k", status: "closed", findings: [finding("A")], estimatedGapUsd: 0, paid: false };
  const ignored: GateRow[] = [
    { listeners: "under-1k", status: "report_sent", findings: [finding("A")], estimatedGapUsd: 0, paid: false },
    { listeners: "5k-50k", status: "new", findings: [], estimatedGapUsd: null, paid: false },
  ];
  // 7 with a gap ($300 each) + 8 clean ($0) = 15 target artists, 47% with a gap, median $0 → fails on money.
  const failing = gateMetrics([...Array.from({ length: 7 }, () => gapRow(300)), ...Array.from({ length: 8 }, () => cleanRow), ...ignored]);
  assert.equal(failing.targetReviewed, 15);
  assert.equal(failing.targetGapPct, 47);
  assert.equal(failing.targetMedianGapUsd, 0);
  assert.equal(failing.gatePassed, false);
  // 10 with a gap + 5 clean → 67%, median $300 → passes.
  const passing = gateMetrics([...Array.from({ length: 10 }, () => gapRow(300)), ...Array.from({ length: 5 }, () => cleanRow)]);
  assert.equal(passing.targetMedianGapUsd, 300);
  assert.equal(passing.gatePassed, true);
});
