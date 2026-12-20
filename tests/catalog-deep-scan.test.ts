/** Catana deep scan: frequency profile, lyrics, title from the hook, semantic tags, and the no-overwrite rules. */
import assert from "node:assert/strict";
import test from "node:test";
import { analyseSoundProfile, camelotFor, noteForHz } from "../lib/catana/sound-profile";
import { decodeWavPcm } from "../lib/catana/pcm-analysis";
import {
  cleanSegments,
  detectExplicit,
  formatLyricSheet,
  isGenericTitle,
  resolveTranscriber,
  titleFromLyrics,
  toLrc,
  transcribeAudio,
  TranscriptionError,
  type Transcriber,
  type Transcription,
} from "../lib/catana/lyrics";
import { buildSemanticPrompt, extractJsonObject, SemanticTagsSchema } from "../lib/catana/semantic-tags";
import { resolveTitle, runDeepScan, tempoCandidates, type MediaTools } from "../lib/catana/deep-scan";
import { buildDeepScanUpdate } from "../lib/catana/apply-deep-scan";
import { makeWav } from "./helpers/wav-fixtures";

const midiHz = (midi: number, a4 = 440) => a4 * 2 ** ((midi - 69) / 12);

/** A-minor chord at a given A4 reference over a decaying 808 on F1, 120 BPM. */
function song(a4: number, seconds = 10) {
  return makeWav(
    t =>
      0.12 * Math.sin(2 * Math.PI * midiHz(57, a4) * t) +
      0.08 * Math.sin(2 * Math.PI * midiHz(60, a4) * t) +
      0.08 * Math.sin(2 * Math.PI * midiHz(64, a4) * t) +
      0.3 * Math.sin(2 * Math.PI * midiHz(29, a4) * t) * Math.exp(-(t % 0.5) * 4),
    { sampleRate: 22050, seconds },
  );
}

test("sound profile measures tuning, low end and band balance in Hz", () => {
  const p432 = analyseSoundProfile(decodeWavPcm(song(432))!);
  assert.ok(p432);
  assert.equal(p432.tuningLabel, "432 Hz");
  assert.ok(Math.abs((p432.tuningHz ?? 0) - 432) < 1, `tuning ${p432.tuningHz}`);
  assert.equal(p432.lowEndNote, "F1");
  assert.ok(p432.lowEndHz! > 40 && p432.lowEndHz! < 45);

  const p440 = analyseSoundProfile(decodeWavPcm(song(440))!);
  assert.equal(p440?.tuningLabel, "standard (A4 = 440 Hz)");
  const total = p440!.bands.reduce((s, b) => s + b.percent, 0);
  assert.ok(total > 98 && total <= 100.5, `bands sum ${total}`);
  assert.ok(p440!.peakDbfs! < 0 && p440!.crestDb! > 0);
  assert.ok(["low", "medium", "high"].includes(p440!.energyLabel!));
});

test("sound profile refuses clips too short to measure", () => {
  assert.equal(analyseSoundProfile(decodeWavPcm(makeWav(() => 0.1, { seconds: 1 }))!), null);
});

test("notes and Camelot codes", () => {
  assert.equal(noteForHz(440), "A4");
  assert.equal(noteForHz(43.65), "F1");
  assert.equal(camelotFor("A minor"), "8A");
  assert.equal(camelotFor("Am"), "8A");
  assert.equal(camelotFor("C major"), "8B");
  assert.equal(camelotFor("Bb major"), "6B");
  assert.equal(camelotFor("F# min"), "11A");
  assert.equal(camelotFor("not a key"), null);
});

test("tempo candidates offer half and double time", () => {
  assert.deepEqual(tempoCandidates(140), [70, 140]);
  assert.deepEqual(tempoCandidates(90), [90, 180]);
  assert.deepEqual(tempoCandidates(null), []);
});

test("Whisper hallucinations and no-speech segments are dropped; nothing is added", () => {
  const segs = cleanSegments([
    { start: 0, end: 2, text: " Thank you for watching." },
    { start: 2, end: 3, text: " ♪", no_speech_prob: 0.95, avg_logprob: -1 },
    { start: 3, end: 6, text: " I keep on riding.", avg_logprob: -0.2 },
    { start: 6, end: 8, text: " la la la la la la la la", compression_ratio: 3.4 },
  ]);
  assert.deepEqual(segs.map(s => s.text), ["I keep on riding."]);
});

test("lyric sheet, LRC and the hook as a title", () => {
  const segs = cleanSegments([
    { start: 4, end: 8, text: " I been riding through the city all night long." },
    { start: 8, end: 12, text: " Oh, midnight drive, we got nowhere to be." },
    { start: 15, end: 19, text: " Midnight drive, midnight drive." },
    { start: 19, end: 22, text: " Yeah, midnight drive, take it slow with me." },
  ]);
  const sheet = formatLyricSheet(segs);
  assert.match(sheet, /\n\nMidnight drive, midnight drive/, "a 3 s gap starts a new section");
  assert.match(toLrc(segs, { title: "X" }), /^\[ti:X\][\s\S]*\[00:04\.00\]I been riding/);
  const hook = titleFromLyrics(segs);
  assert.equal(hook?.title, "Midnight Drive");
  assert.ok(hook!.occurrences >= 3);
  assert.equal(titleFromLyrics("one line\nanother line"), null, "no hook, no title");
});

test("working filenames are generic titles; real titles are not", () => {
  for (const t of ["Final_Mix_v3", "Untitled 12", "audio_0042", "Bounce 2", "IMG_4421", "New Recording 7", ""]) assert.equal(isGenericTitle(t), true, t);
  for (const t of ["Midnight Drive", "Pat Dia - Golden (Master)", "Love Me Now", "Track Star"]) assert.equal(isGenericTitle(t), false, t);
});

test("explicit check flags strong words once and mild words twice", () => {
  assert.equal(detectExplicit("this shit is wild").explicit, true);
  assert.equal(detectExplicit("damn it was cold").explicit, false);
  assert.equal(detectExplicit("damn, damn").explicit, true);
  assert.equal(detectExplicit("clean love song").words.length, 0);
});

test("transcriber order: artist key, then site Groq, then site OpenAI", () => {
  assert.equal(resolveTranscriber({ provider: "openai", key: "k" }, { GROQ_API_KEY: "g" })?.billing, "artist-key");
  assert.equal(resolveTranscriber({ provider: "google", key: "k" }, { GROQ_API_KEY: "g" })?.provider, "groq");
  assert.equal(resolveTranscriber(null, { OPENAI_API_KEY: "o" })?.model, "whisper-1");
  assert.equal(resolveTranscriber(null, {}), null);
});

test("transcribeAudio sends verbose JSON requests and never echoes provider errors", async () => {
  const t: Transcriber = { provider: "groq", baseUrl: "https://stt.example", apiKey: "sk-test", model: "whisper-large-v3-turbo", billing: "site" };
  let seen: { url: string; form: FormData; auth: string } | null = null;
  const ok = (async (url: string, init: RequestInit) => {
    seen = { url, form: init.body as FormData, auth: (init.headers as Record<string, string>).Authorization };
    return new Response(JSON.stringify({ text: "hi", language: "English", duration: 12.4, segments: [{ start: 0, end: 2, text: " Hello there.", avg_logprob: -0.1 }] }), { status: 200 });
  }) as unknown as typeof fetch;
  const r = await transcribeAudio(Buffer.from("abc"), t, { fetchImpl: ok });
  assert.equal(seen!.url, "https://stt.example/audio/transcriptions");
  assert.equal(seen!.auth, "Bearer sk-test");
  assert.equal(seen!.form.get("response_format"), "verbose_json");
  assert.equal(r.language, "english");
  assert.equal(r.durationSeconds, 12);
  assert.equal(r.text, "Hello there.");

  const bad = (async () => new Response("secret upstream detail sk-test", { status: 401 })) as unknown as typeof fetch;
  await assert.rejects(transcribeAudio(Buffer.from("abc"), t, { fetchImpl: bad }), (e: unknown) => {
    assert.ok(e instanceof TranscriptionError);
    assert.equal(e.status, 422);
    assert.doesNotMatch(e.message, /secret|sk-test/);
    return true;
  });
});

test("semantic tags: JSON extraction, DSP genre list only, evidence recorded", () => {
  assert.deepEqual(extractJsonObject('```json\n{"genre":"Pop"}\n```'), { genre: "Pop" });
  assert.equal(extractJsonObject("no json here"), null);
  assert.equal(SemanticTagsSchema.safeParse({ genre: "Space Polka" }).success, false, "invented genres are rejected");
  assert.equal(SemanticTagsSchema.safeParse({ genre: "Afrobeats", moods: ["chill"] }).success, true);
  const { prompt, basedOn } = buildSemanticPrompt({ bpm: 102, key: "A minor", lyrics: "line one" });
  assert.deepEqual(basedOn, ["tempo", "key", "lyrics"]);
  assert.match(prompt, /Use ONLY the facts below/);
});

test("title resolution: tag title beats the hook; the artist's title is never replaced", () => {
  const hook = { title: "Midnight Drive", occurrences: 4, confidence: 0.5, basis: "x" };
  assert.equal(resolveTitle({ title: "Final_Mix_v3", titleSource: "filename" }, "Real Name", hook).suggested, "Real Name");
  const r = resolveTitle({ title: "Final_Mix_v3", titleSource: "filename" }, null, hook);
  assert.equal(r.shouldReplace, true);
  assert.equal(r.suggestedSource, "lyrics-hook");
  assert.equal(resolveTitle({ title: "Final_Mix_v3", titleSource: "artist" }, null, hook).shouldReplace, false);
  assert.equal(resolveTitle({ title: "Night Ride", titleSource: "tag" }, null, hook).shouldReplace, false);
});

function fakeTools(wav: Buffer | null, opts: { hasAudio?: boolean } = {}): MediaTools {
  return {
    probe: async () => ({ durationSeconds: 10, hasVideo: true, video: { codec: "h264", width: 1920, height: 1080, fps: 30 }, audio: opts.hasAudio === false ? null : { codec: "aac", sampleRate: 44100, channels: "stereo", bitrateKbps: 256 }, tags: {} }),
    decode: async () => (wav ? decodeWavPcm(wav, 90) : null),
    loudness: async () => ({ integratedLufs: -9.2, loudnessRangeLu: 5.1, truePeakDbtp: -0.3, method: "test" }),
    transcode: async () => Buffer.from("mp3"),
  };
}

const lyricTranscription = (): Transcription => ({
  text: "x",
  language: "en",
  durationSeconds: 10,
  provider: "groq",
  model: "whisper-large-v3-turbo",
  segments: [
    { start: 0, end: 3, text: "Midnight drive, take me home tonight." },
    { start: 3, end: 6, text: "Midnight drive, midnight drive." },
    { start: 6, end: 9, text: "Oh, midnight drive, I'm on my way." },
  ].map(s => s),
});

test("runDeepScan on a music video: analysis, lyrics, hook title, no invented values", async () => {
  const transcriber: Transcriber = { provider: "groq", baseUrl: "x", apiKey: "k", model: "whisper-large-v3-turbo", billing: "site" };
  const scan = await runDeepScan({
    filePath: "/tmp/none.mp4",
    fileName: "IMG_4421.mp4",
    current: { title: "IMG_4421", titleSource: "filename", artist: "Pat" },
    tools: fakeTools(song(440)),
    lyrics: { transcriber, transcribe: async () => { const t = lyricTranscription(); t.text = t.segments.map(s => s.text).join(" "); return t; } },
    semantic: async input => {
      assert.ok(input.lyrics?.includes("Midnight drive"));
      assert.equal(input.lufs, -9.2);
      return null;
    },
  });
  assert.equal(scan.media?.hasVideo, true);
  assert.ok(scan.analysis && scan.sound);
  assert.equal(scan.loudness?.integratedLufs, -9.2);
  assert.equal(scan.lyrics.status, "transcribed");
  assert.equal(scan.lyrics.reviewStatus, "needs_artist_review");
  assert.equal(scan.title.suggested, "Midnight Drive");
  assert.equal(scan.title.shouldReplace, true);
});

test("runDeepScan without speech-to-text or vocals writes no lyrics", async () => {
  const none = await runDeepScan({ filePath: "x", fileName: "a.wav", current: { title: "Song A", titleSource: "tag" }, tools: fakeTools(song(440)), lyrics: { transcriber: null, transcribe: async () => lyricTranscription() } });
  assert.equal(none.lyrics.status, "not_configured");
  assert.equal(none.lyrics.text, null);

  const transcriber: Transcriber = { provider: "openai", baseUrl: "x", apiKey: "k", model: "whisper-1", billing: "site" };
  const inst = await runDeepScan({
    filePath: "x", fileName: "a.wav", current: { title: "Beat" }, tools: fakeTools(song(440)),
    lyrics: { transcriber, transcribe: async () => ({ text: "", language: "en", durationSeconds: 10, segments: [], provider: "openai", model: "whisper-1" }) },
  });
  assert.equal(inst.lyrics.status, "instrumental");
  assert.equal(inst.lyrics.text, null);

  const silentVideo = await runDeepScan({ filePath: "x", fileName: "v.mp4", current: { title: "Clip" }, tools: fakeTools(null, { hasAudio: false }), lyrics: { transcriber, transcribe: async () => lyricTranscription() } });
  assert.equal(silentVideo.lyrics.status, "no_audio");
  assert.equal(silentVideo.analysis, null);
  assert.equal(silentVideo.loudness, null);
});

test("applying a scan fills only empty fields and keeps the artist's values", async () => {
  const transcriber: Transcriber = { provider: "groq", baseUrl: "x", apiKey: "k", model: "m", billing: "site" };
  const scan = await runDeepScan({
    filePath: "x", fileName: "Final_Mix_v3.wav", current: { title: "Final_Mix_v3", titleSource: "filename" }, tools: fakeTools(song(440)),
    lyrics: { transcriber, transcribe: async () => { const t = lyricTranscription(); t.text = t.segments.map(s => s.text).join(" "); return t; } },
  });

  const empty = buildDeepScanUpdate({ title: "Final_Mix_v3", lyrics: null, bpm: null, musical_key: null, duration_seconds: null, audio_features: { mood: "kept" }, metadata: { artist: "Pat", extraction: { sources: { title: "filename" } } } }, scan);
  assert.equal(empty.updates.title, "Midnight Drive");
  assert.equal(empty.applied.lyrics, true);
  assert.equal(empty.updates.bpm, scan.analysis?.feltBpm);
  assert.equal(empty.updates.duration_seconds, 10);
  const md = empty.updates.metadata as Record<string, any>;
  assert.equal(md.title_previous, "Final_Mix_v3");
  assert.equal(md.extraction.sources.title, "transcript");
  assert.equal(md.lyrics_review, "needs_artist_review");
  assert.equal(md.artist, "Pat");
  assert.equal((empty.updates.audio_features as Record<string, unknown>).mood, "kept");

  const filled = buildDeepScanUpdate({ title: "Final_Mix_v3", lyrics: "My own words", bpm: 88, musical_key: "D minor", duration_seconds: 200, audio_features: null, metadata: {} }, scan, { applyTitle: false });
  assert.equal(filled.updates.title, undefined, "applyTitle=false keeps the title");
  assert.equal(filled.updates.lyrics, undefined, "saved lyrics are never replaced");
  assert.equal(filled.updates.bpm, undefined);
  assert.equal(filled.updates.musical_key, undefined);
  assert.equal(filled.updates.duration_seconds, undefined);
  assert.ok(filled.applied.notes.some(n => /Kept your saved lyrics/.test(n)));
});
