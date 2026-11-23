/**
 * Live registry verification (lib/spine/musicbrainz.ts), the distributor
 * delivery readiness validator (lib/release/release-pack.ts) and their MCP
 * tools (lib/mcp/verify-tools.ts). Every network call goes through an
 * injected fetch stub: no test touches the network.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { MUSICBRAINZ_USER_AGENT, lookupIsrcOnMusicBrainz, searchAppleMusic, verifyIsrcRelease, verifySongsLive, type FetchLike } from "../lib/spine/musicbrainz";
import { validateReleasePack, ReleasePackSchema } from "../lib/release/release-pack";
import { VERIFY_TOOLS, callVerifyTool } from "../lib/mcp/verify-tools";

const MB_FOUND = {
  isrc: "USRC17607839",
  recordings: [{
    id: "a1b2c3d4-0000-4000-8000-000000000001", title: "Midnight Drive", length: 201000, "first-release-date": "2026-05-01",
    "artist-credit": [{ name: "Pat Dia", artist: { id: "x", name: "Pat Dia" } }],
    releases: [{ id: "r1", title: "Midnight Drive - Single", date: "2026-05-01", country: "US", status: "Official" }],
  }],
};
const ITUNES_FOUND = { resultCount: 2, results: [
  { trackName: "Midnight Drive", artistName: "Pat Dia", collectionName: "Midnight Drive - Single", releaseDate: "2026-05-01T07:00:00Z", trackViewUrl: "https://music.apple.com/us/album/x?i=1" },
  { trackName: "Midnight Drive (Remix)", artistName: "Someone Else", collectionName: "Other", releaseDate: "2020-01-01T00:00:00Z", trackViewUrl: "https://music.apple.com/us/album/y?i=2" },
] };

function stub(routes: Array<[RegExp, number, unknown]>) {
  const seen: { url: string; headers: Record<string, string> }[] = [];
  const fetchImpl: FetchLike = async (url, init) => {
    seen.push({ url, headers: (init?.headers ?? {}) as Record<string, string> });
    const hit = routes.find(([re]) => re.test(url));
    if (!hit) throw new Error(`unexpected fetch ${url}`);
    const [, status, body] = hit;
    if (body instanceof Error) throw body;
    return new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  };
  return { fetchImpl, seen };
}

test("MusicBrainz ISRC lookup: found, with User-Agent, mapped recordings and releases", async () => {
  const { fetchImpl, seen } = stub([[/musicbrainz\.org\/ws\/2\/isrc\/USRC17607839\?fmt=json&inc=artists\+releases/, 200, MB_FOUND]]);
  const r = await lookupIsrcOnMusicBrainz("US-RC1-76-07839", { fetchImpl });
  assert.equal(r.state, "found");
  if (r.state !== "found") return;
  assert.equal(r.recordings[0].title, "Midnight Drive");
  assert.deepEqual(r.recordings[0].artists, ["Pat Dia"]);
  assert.equal(r.recordings[0].length_seconds, 201);
  assert.equal(r.recordings[0].releases[0].date, "2026-05-01");
  assert.equal(r.recordings[0].first_release_date, "2026-05-01");
  assert.equal(r.recordings[0].url, "https://musicbrainz.org/recording/a1b2c3d4-0000-4000-8000-000000000001");
  assert.equal(seen[0].headers["User-Agent"], MUSICBRAINZ_USER_AGENT);
  assert.equal(MUSICBRAINZ_USER_AGENT, "Artispreneur/1.0 (https://www.artispreneur.com)");
});

test("MusicBrainz ISRC lookup: 404 is missing, malformed is invalid without a request, network failure is error", async () => {
  const miss = stub([[/isrc\//, 404, { error: "Not Found" }]]);
  assert.equal((await lookupIsrcOnMusicBrainz("USRC17607839", { fetchImpl: miss.fetchImpl })).state, "missing");
  const none = stub([]);
  assert.equal((await lookupIsrcOnMusicBrainz("NOT-AN-ISRC", { fetchImpl: none.fetchImpl })).state, "invalid");
  assert.equal(none.seen.length, 0);
  const down = stub([[/isrc\//, 200, new TypeError("fetch failed")]]);
  const r = await lookupIsrcOnMusicBrainz("USRC17607839", { fetchImpl: down.fetchImpl });
  assert.equal(r.state, "error");
  const http500 = stub([[/isrc\//, 503, {}]]);
  assert.equal((await lookupIsrcOnMusicBrainz("USRC17607839", { fetchImpl: http500.fetchImpl })).state, "error");
});

test("lookups time out instead of hanging", async () => {
  const hang: FetchLike = (_url, init) => new Promise((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
  });
  const r = await lookupIsrcOnMusicBrainz("USRC17607839", { fetchImpl: hang, timeoutMs: 20 });
  assert.equal(r.state, "error");
  if (r.state === "error") assert.match(r.message, /in time/);
});

test("Apple Music search matches exact title and artist only and never claims ISRC verification", async () => {
  const { fetchImpl, seen } = stub([[/itunes\.apple\.com\/search/, 200, ITUNES_FOUND]]);
  const r = await searchAppleMusic({ title: "Midnight Drive", artist: "Pat Dia" }, { fetchImpl });
  assert.equal(r.state, "found");
  if (r.state !== "found") return;
  assert.equal(r.matches.length, 1);
  assert.equal(r.matches[0].isrc_verified, false);
  assert.equal(r.matches[0].release_date, "2026-05-01");
  assert.match(seen[0].url, /entity=song/);
});

test("verifyIsrcRelease: verified_live, mismatch, store_listing_only, invalid and lookup_error verdicts, always listing manual registries", async () => {
  const ok = stub([[/musicbrainz.*isrc/, 200, MB_FOUND], [/itunes/, 200, ITUNES_FOUND]]);
  const v = await verifyIsrcRelease({ isrc: "USRC17607839", title: "Midnight Drive", artist: "Pat Dia" }, { fetchImpl: ok.fetchImpl });
  assert.equal(v.verdict, "verified_live");
  assert.equal(v.title_match, true);
  assert.equal(v.verified_live.length, 2);
  assert.deepEqual(v.not_verified.map((m) => m.registry), ["pro_repertory", "mlc", "soundexchange"]);
  assert.match(v.not_verified.find((m) => m.registry === "mlc")!.reason, /MLC_API_KEY/);

  const mismatch = await verifyIsrcRelease({ isrc: "USRC17607839", title: "Different Song", check_store: false }, { fetchImpl: ok.fetchImpl });
  assert.equal(mismatch.verdict, "mismatch");
  assert.match(mismatch.summary, /Midnight Drive/);

  const storeOnly = stub([[/musicbrainz.*isrc/, 404, {}], [/itunes/, 200, ITUNES_FOUND]]);
  assert.equal((await verifyIsrcRelease({ isrc: "USRC17607839", title: "Midnight Drive", artist: "Pat Dia" }, { fetchImpl: storeOnly.fetchImpl })).verdict, "store_listing_only");

  const nothing = stub([[/musicbrainz.*isrc/, 404, {}]]);
  assert.equal((await verifyIsrcRelease({ isrc: "USRC17607839" }, { fetchImpl: nothing.fetchImpl })).verdict, "not_found_live");

  const bad = await verifyIsrcRelease({ isrc: "12345" }, { fetchImpl: stub([]).fetchImpl });
  assert.equal(bad.verdict, "invalid_isrc");

  const down = stub([[/musicbrainz/, 200, new TypeError("down")]]);
  assert.equal((await verifyIsrcRelease({ isrc: "USRC17607839" }, { fetchImpl: down.fetchImpl })).verdict, "lookup_error");

  const byTitle = stub([[/musicbrainz\.org\/ws\/2\/recording\?query=/, 200, { recordings: MB_FOUND.recordings }]]);
  const t = await verifyIsrcRelease({ title: "Midnight Drive", artist: "Pat Dia", check_store: false }, { fetchImpl: byTitle.fetchImpl });
  assert.equal(t.verdict, "verified_live");
  assert.match(decodeURIComponent(byTitle.seen[0].url), /recording:"Midnight Drive" AND artist:"Pat Dia"/);
});

test("verifySongsLive checks at most `max` songs with ISRCs, sequentially", async () => {
  const { fetchImpl, seen } = stub([[/musicbrainz.*isrc/, 200, MB_FOUND]]);
  const out = await verifySongsLive([
    { title: "Midnight Drive", isrc: "USRC17607839" }, { title: "No ISRC", isrc: "" },
    { title: "Midnight Drive", isrc: "USRC17607839" }, { title: "Third", isrc: "USRC17607839" },
  ], { fetchImpl, max: 2, delayMs: 0 });
  assert.equal(out.length, 2);
  assert.equal(seen.length, 2);
  assert.equal(out[0].verdict, "verified_live");
  assert.ok(out[0].musicbrainz_url?.startsWith("https://musicbrainz.org/recording/"));
});

const READY_PACK = {
  release: { title: "Midnight Drive", primary_artist: "Pat Dia", type: "single", release_date: "2027-03-05", upc: "123456789012", primary_genre: "Hip-Hop", copyright_line: "© 2027 Pat Dia", phonographic_line: "℗ 2027 Pat Dia", artwork: { width: 3000, height: 3000 } },
  tracks: [{ title: "Midnight Drive", isrc: "USRC17607839", explicit: false, writers: ["Patrick Diamitani"], publishing_splits: [{ name: "Patrick Diamitani", share: 60 }, { name: "Jay Cole", share: 40 }], master_splits: [{ name: "Pat Dia", share: 100 }] }],
  as_of: "2027-01-01",
} as const;

test("validate_release_pack: a complete pack is ready, with a distributor CSV", () => {
  const r = validateReleasePack(ReleasePackSchema.parse(READY_PACK));
  assert.equal(r.status, "ready_for_distributor", r.checklist.join("\n"));
  assert.equal(r.errors, 0);
  assert.equal(r.warnings, 0);
  const [header, row] = r.csv.split("\n");
  assert.ok(header.startsWith("release_title,primary_artist"));
  assert.match(row, /USRC17607839/);
  assert.match(row, /Patrick Diamitani 60%; Jay Cole 40%/);
});

test("validate_release_pack catches split totals, bad and duplicate ISRCs, UPC, artwork and lead time", () => {
  const pack = ReleasePackSchema.parse({
    release: { title: "EP", primary_artist: "Pat Dia", type: "ep", release_date: "2027-01-08", upc: "12345", primary_genre: "Hip-Hop", artwork: { width: 1400, height: 1400 } },
    tracks: [
      { title: "One", isrc: "USRC17607839", explicit: true, writers: ["A"], publishing_splits: [{ name: "A", share: 50 }, { name: "B", share: 40 }] },
      { title: "Two", isrc: "US-RC1-76-07839", explicit: false, writers: ["A"], master_splits: [{ name: "A", share: 60 }, { name: "a", share: 40 }] },
      { title: "Three", isrc: "BAD", writers: [] },
    ],
    as_of: "2027-01-01",
  });
  const r = validateReleasePack(pack);
  assert.equal(r.status, "needs_fixes");
  const failed = new Set(r.checks.filter((c) => !c.ok).map((c) => c.id));
  for (const id of ["lead_time", "upc_format", "artwork_spec", "track_1_publishing_splits", "track_2_isrc_unique", "track_2_master_splits_dupes", "track_3_isrc", "track_3_writers"]) assert.ok(failed.has(id), id);
  assert.ok(r.checklist.some((l) => l.includes("90%")));
  assert.ok(!failed.has("track_2_master_splits"), "60 + 40 totals 100");
});

test("release pack CSV neutralises spreadsheet formulas", () => {
  const r = validateReleasePack(ReleasePackSchema.parse({ release: { title: "=HYPERLINK(\"x\")", primary_artist: "A" }, tracks: [{ title: "+1" }] }), "2027-01-01");
  const row = r.csv.split("\n")[1];
  assert.ok(row.startsWith(`"'=HYPERLINK`), row);
  assert.match(row, /,'\+1,/);
});

test("MCP verify tools: noauth, strict, read-only; open world only for the live lookup", async () => {
  assert.deepEqual(VERIFY_TOOLS.map((t) => t.name), ["verify_isrc_release", "validate_release_pack"]);
  for (const t of VERIFY_TOOLS as any[]) {
    assert.deepEqual(t.securitySchemes, [{ type: "noauth" }]);
    assert.equal(t.inputSchema.additionalProperties, false);
    assert.equal(t.annotations.readOnlyHint, true);
    assert.equal(t.annotations.openWorldHint, t.name === "verify_isrc_release");
  }
  const { fetchImpl } = stub([[/musicbrainz.*isrc/, 200, MB_FOUND]]);
  const ok = await callVerifyTool("verify_isrc_release", { isrc: "USRC17607839", check_store: false }, { fetchImpl });
  assert.equal(ok.isError, false);
  assert.equal(ok.structuredContent.verdict, "verified_live");
  assert.equal((await callVerifyTool("verify_isrc_release", {}, { fetchImpl })).isError, true, "needs isrc or title");
  assert.equal((await callVerifyTool("verify_isrc_release", { isrc: "x", extra: 1 }, { fetchImpl })).isError, true);
  const pack = await callVerifyTool("validate_release_pack", READY_PACK, {});
  assert.equal(pack.structuredContent.status, "ready_for_distributor");
  const badPack = await callVerifyTool("validate_release_pack", { release: {}, tracks: [] }, {});
  assert.equal(badPack.isError, true);
  await assert.rejects(() => callVerifyTool("nope", {}, {}));
});
