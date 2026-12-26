import test from "node:test";
import assert from "node:assert/strict";
import { filingRow, keySheetCsv, parseFiling, songPacket } from "../lib/royalties/song-registry";
import { adoption } from "../lib/royalties/adoption";

const trackId = "11111111-2222-3333-4444-555555555555";

test("a filing needs a catalogue song, ASCAP or BMI, and a work ID", () => {
  assert.ok("error" in parseFiling({ trackId, registry: "ascap", workId: "" }));
  assert.ok("error" in parseFiling({ trackId, registry: "mlc", workId: "12345" }));
  assert.ok("error" in parseFiling({ trackId: "x", registry: "ascap", workId: "12345" }));
  const f = parseFiling({ trackId, registry: "bmi_songview", workId: " 98765432 " });
  assert.ok(!("error" in f));
  const row = filingRow("u1", "My Song", f, "2026-12-26");
  assert.equal(row.source, "self_report");
  assert.equal(row.external_ref, "98765432");
});

test("packet says what is missing and the CSV defuses formulas", () => {
  const sheet = { legalName: "", stageName: "", pro: "", ipi: "", publisher: "" };
  assert.match(songPacket(sheet, { title: "A", isrc: "", writers: "" }), /ISRC: \(not saved yet\)/);
  const csv = keySheetCsv(sheet, [{ trackId, title: "=HYPERLINK(1)", isrc: "", writers: "", filings: [] }]);
  assert.match(csv, /"'=HYPERLINK\(1\)"/);
  assert.match(csv, /Not recorded/);
});

test("operator counts are distinct artists", () => {
  const a = adoption(
    [{ user_id: "a" }, { user_id: "a" }, { user_id: null }],
    [
      { user_id: "a", intake: { proStatus: "Yes" }, business_identity: null },
      { user_id: "b", intake: null, business_identity: { proAffiliation: "BMI" } },
      { user_id: "c", intake: { proStatus: "No" }, business_identity: { proAffiliation: "none" } },
    ],
    [{ user_id: "a", work_key: "x" }, { user_id: "a", work_key: "x" }],
  );
  assert.deepEqual(a, { accounts: 3, epkArtists: 1, proArtists: 2, songArtists: 1, songs: 1 });
});
