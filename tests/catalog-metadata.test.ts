/** Catalog agent metadata pipeline: sourced fields, PCM analysis, no invented defaults. */
import assert from "node:assert/strict";
import test from "node:test";
import { completenessScore, extractCatalogMetadata, normalizeIsrc, toParsedAudioMetadata } from "../lib/catana/metadata-pipeline";
import { analyseWav } from "../lib/catana/pcm-analysis";
import { clickTrack, makeWav } from "./helpers/wav-fixtures";

const A_MINOR = [220, 261.63, 329.63];
const C_MAJOR = [261.63, 329.63, 392];

function id3v23(frames: Record<string, string>): Buffer {
  const bodies = Object.entries(frames).map(([id, text]) => {
    const data = Buffer.concat([Buffer.from([0]), Buffer.from(text, "latin1")]);
    const head = Buffer.alloc(10);
    head.write(id, 0, "ascii");
    head.writeUInt32BE(data.length, 4);
    return Buffer.concat([head, data]);
  });
  const body = Buffer.concat(bodies);
  const size = body.length;
  const header = Buffer.from([0x49, 0x44, 0x33, 3, 0, 0, (size >> 21) & 0x7f, (size >> 14) & 0x7f, (size >> 7) & 0x7f, size & 0x7f]);
  return Buffer.concat([header, body, Buffer.alloc(256)]);
}

test("steady tones and silence do not establish a pulse or harmonic key", () => {
  for (const sampleRate of [22050, 44100, 48000]) {
    for (const seconds of [3, 12]) {
      const a = analyseWav(makeWav(t => Math.sin(2 * Math.PI * 440 * t) * 0.122, { sampleRate, seconds }));
      assert.equal(a?.detectedBpm, null, `${sampleRate}/${seconds}: no beat in constant tone`);
      assert.equal(a?.feltBpm, null);
      assert.equal(a?.key, null, "a pitch does not establish major/minor");
      assert.equal(a?.mode, null);
      assert.equal(a?.keyConfidence, null);
    }
  }
  const silent = analyseWav(makeWav(() => 0, { seconds: 4 }));
  assert.equal(silent?.detectedBpm, null);
  assert.equal(silent?.key, null);
});

test("tempo estimate is within 2 BPM on click tracks", () => {
  for (const bpm of [75, 90, 120]) {
    const a = analyseWav(clickTrack(bpm, { tones: A_MINOR }));
    assert.ok(a, "analysis ran");
    assert.ok(Math.abs((a!.detectedBpm ?? 0) - bpm) <= 2, `${bpm} → ${a!.detectedBpm}`);
  }
});

test("felt tempo halves above 130 BPM (EPK spec Stage 3)", () => {
  const a = analyseWav(clickTrack(140, { tones: A_MINOR }));
  assert.ok(a && a.feltBpm !== null);
  assert.ok(Math.abs(a!.feltBpm! - 70) <= 2, `felt ${a!.feltBpm}`);
});

test("key detection: A minor and C major tonal beds", () => {
  const minor = analyseWav(clickTrack(96, { tones: A_MINOR }));
  const major = analyseWav(clickTrack(96, { tones: C_MAJOR }));
  assert.equal(minor?.mode, "minor");
  assert.equal(minor?.key?.startsWith("A"), true, `got ${minor?.key}`);
  assert.equal(major?.mode, "major");
  assert.equal(major?.key?.startsWith("C"), true, `got ${major?.key}`);
});

test("tagged WAV: tag facts carry source 'tag', analysis fills BPM", async () => {
  const wav = clickTrack(96, { tones: A_MINOR, info: { INAM: "Golden Hour", IART: "Solana Ray", IGNR: "R&B", ICRD: "2026" } });
  const r = await extractCatalogMetadata(wav, { fileName: "golden.wav", mimeType: "audio/wav" });
  assert.equal(r.fields.title?.value, "Golden Hour");
  assert.equal(r.fields.title?.source, "tag");
  assert.equal(r.fields.artist?.value, "Solana Ray");
  assert.equal(r.fields.genre?.value, "R&B");
  assert.equal(r.fields.bpm?.source, "analysis");
  assert.ok(Math.abs((r.fields.bpm?.value ?? 0) - 96) <= 2);
  assert.equal(r.fields.sampleRate?.value, 22050);
  assert.ok(r.missing.includes("ISRC"), "ISRC listed as missing");
  assert.ok(r.completeness > 0 && r.completeness < 100);
});

test("untagged audio never gets an invented genre, artist or year", async () => {
  const wav = makeWav((t) => Math.sin(2 * Math.PI * 440 * t) * 0.3, { seconds: 4 });
  const r = await extractCatalogMetadata(wav, { fileName: "bounce_final.wav", mimeType: "audio/wav" });
  assert.equal(r.fields.genre, undefined);
  assert.equal(r.fields.artist, undefined);
  assert.equal(r.fields.year, undefined);
  assert.equal(r.fields.title?.source, "filename");
  const legacy = toParsedAudioMetadata(r, "bounce_final.wav", wav.length);
  assert.equal(legacy.genre, undefined);
  assert.equal(legacy.artist, undefined);
});

test("junk bytes are flagged, not parsed into fake metadata", async () => {
  const junk = Buffer.from("this is not audio at all, just text pretending".repeat(20));
  const r = await extractCatalogMetadata(junk, { fileName: "notes.mp3", mimeType: "audio/mpeg" });
  assert.ok(r.warnings.length > 0, "warning present");
  assert.equal(r.fields.genre, undefined);
  assert.equal(r.fields.bpm, undefined);
  assert.equal(r.fields.durationSeconds, undefined);
});

test("ID3 tags (MP3) are read with ISRC normalised", async () => {
  const buf = id3v23({ TIT2: "Golden Hour", TPE1: "Solana Ray", TBPM: "124", TKEY: "F#m", TSRC: "US-AP1-24-00109", TCON: "Contemporary R&B" });
  const r = await extractCatalogMetadata(buf, { fileName: "track_01.mp3", mimeType: "audio/mpeg" });
  assert.equal(r.fields.title?.value, "Golden Hour");
  assert.equal(r.fields.artist?.value, "Solana Ray");
  assert.equal(r.fields.bpm?.value, 124);
  assert.equal(r.fields.isrc?.value, "USAP12400109");
});

test("ISRC normalisation rejects malformed codes", () => {
  assert.equal(normalizeIsrc("us-ap1-24-00109"), "USAP12400109");
  assert.equal(normalizeIsrc("NOT-AN-ISRC"), undefined);
  assert.equal(normalizeIsrc(42), undefined);
});

test("MusicBrainz enrichment by ISRC with a mocked fetch (only exact matches)", async () => {
  const buf = id3v23({ TIT2: "Golden Hour", TPE1: "Solana Ray", TSRC: "USAP12400109" });
  const calls: string[] = [];
  const fetchImpl = (async (url: string | URL) => {
    calls.push(String(url));
    return new Response(JSON.stringify({ recordings: [{ id: "rec-1", title: "Golden Hour", length: 201000, releases: [{ title: "Sunsets", date: "2024-05-01" }] }] }), { status: 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  const r = await extractCatalogMetadata(buf, { fileName: "t.mp3", mimeType: "audio/mpeg", enrich: true, fetchImpl });
  assert.ok(calls[0]?.includes("/ws/2/isrc/USAP12400109"), calls[0]);
  assert.equal(r.enrichment?.matched, true);
  assert.equal(r.fields.album?.value, "Sunsets");
  assert.equal(r.fields.album?.source, "musicbrainz");
  assert.equal(r.fields.releaseDate?.value, "2024-05-01");
});

test("completeness score rewards registration fields", () => {
  const low = completenessScore({ title: { value: "x", source: "tag" } });
  const high = completenessScore({ title: { value: "x", source: "tag" }, artist: { value: "y", source: "tag" }, isrc: { value: "USAP12400109", source: "tag" }, composers: { value: ["a"], source: "tag" } }, { hasSplits: true });
  assert.ok(high > low);
});
