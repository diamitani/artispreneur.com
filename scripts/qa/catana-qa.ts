/**
 * Catana Audio Catalogue & TypeSafe AI QA Test Suite
 *
 * Runs comprehensive automated QA verification across:
 * 1. Audio metadata extraction (ID3v2 tags, WAV headers, filename heuristics)
 * 2. Storage quota & 5GB free tier enforcement calculations
 * 3. TypeSafe AI System One / Jev rights and completeness evaluation
 * 4. Boundary and error conditions (empty tags, corrupt headers, over-quota)
 */

import { extractAudioMetadata, parseFilenameHeuristics } from "../../lib/catana/audio-parser";
import { evaluateCatanaTrack, CatanaTrackEvaluationInput } from "../../lib/catana/typesafe";
import { formatBytes, DEFAULT_STORAGE_LIMITS } from "../../lib/catana/storage";

let passedCount = 0;
let failedCount = 0;

function assert(condition: boolean, testName: string, details?: string) {
  if (condition) {
    console.log(`  ✅ PASS: ${testName}`);
    passedCount++;
  } else {
    console.error(`  ❌ FAIL: ${testName} ${details ? `(${details})` : ""}`);
    failedCount++;
  }
}

// ============================================================================
// 1. WAV Header Generator Helper
// ============================================================================
function createMockWavBuffer(sampleRate = 48000, channels = 2, bitDepth = 24, durationSeconds = 120): Buffer {
  const bytesPerSample = bitDepth / 8;
  const bytesPerSecond = sampleRate * channels * bytesPerSample;
  const dataSize = bytesPerSecond * durationSeconds;
  const buffer = Buffer.alloc(44 + 100); // 44-byte header + dummy payload

  // RIFF header
  buffer.write("RIFF", 0, "ascii");
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8, "ascii");

  // fmt chunk
  buffer.write("fmt ", 12, "ascii");
  buffer.writeUInt32LE(16, 16); // subchunk1 size
  buffer.writeUInt16LE(1, 20);  // PCM format
  buffer.writeUInt16LE(channels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(bytesPerSecond, 28);
  buffer.writeUInt16LE(channels * bytesPerSample, 32);
  buffer.writeUInt16LE(bitDepth, 34);

  // data chunk
  buffer.write("data", 36, "ascii");
  buffer.writeUInt32LE(dataSize, 40);

  return buffer;
}

// ============================================================================
// 2. ID3v2.3 MP3 Header Generator Helper
// ============================================================================
function createMockId3Buffer(fields: {
  title?: string;
  artist?: string;
  bpm?: string;
  key?: string;
  isrc?: string;
  genre?: string;
}): Buffer {
  const frames: Buffer[] = [];

  function addFrame(frameId: string, text: string) {
    const textBuf = Buffer.from("\0" + text, "latin1"); // 0=ISO-8859-1
    const frameHeader = Buffer.alloc(10);
    frameHeader.write(frameId, 0, "ascii");
    frameHeader.writeUInt32BE(textBuf.length, 4);
    frames.push(Buffer.concat([frameHeader, textBuf]));
  }

  if (fields.title) addFrame("TIT2", fields.title);
  if (fields.artist) addFrame("TPE1", fields.artist);
  if (fields.bpm) addFrame("TBPM", fields.bpm);
  if (fields.key) addFrame("TKEY", fields.key);
  if (fields.isrc) addFrame("TSRC", fields.isrc);
  if (fields.genre) addFrame("TCON", fields.genre);

  const totalFramesLength = frames.reduce((acc, f) => acc + f.length, 0);

  // ID3 header: 'ID3', v2.3, flags=0, syncsafe size
  const header = Buffer.alloc(10);
  header.write("ID3", 0, "ascii");
  header[3] = 3; // v2.3
  header[4] = 0;
  header[5] = 0;

  // encode totalFramesLength as syncsafe
  header[6] = (totalFramesLength >> 21) & 0x7f;
  header[7] = (totalFramesLength >> 14) & 0x7f;
  header[8] = (totalFramesLength >> 7) & 0x7f;
  header[9] = totalFramesLength & 0x7f;

  return Buffer.concat([header, ...frames, Buffer.alloc(500)]); // header + frames + mock mp3 payload
}

// ============================================================================
// TEST RUNNER
// ============================================================================
async function runTests() {
  console.log("================================================================");
  console.log("Catana Audio Catalogue & TypeSafe AI Automated QA Test Suite");
  console.log("================================================================\n");

  // --------------------------------------------------------------------------
  // Suite 1: Audio Parser Tests
  // --------------------------------------------------------------------------
  console.log("Suite 1: Audio Metadata Parser Verification");

  // Test 1.1: WAV Header Parsing
  const wavBuf = createMockWavBuffer(48000, 2, 24, 185); // 48kHz, stereo, 24-bit, 3m05s
  const wavMeta = extractAudioMetadata(wavBuf, "master_take_01.wav", "audio/wav");
  assert(wavMeta.audioFormat === "wav", "Identifies WAV format correctly");
  assert(wavMeta.sampleRate === 48000, "Extracts 48kHz sample rate from WAV header", `Got ${wavMeta.sampleRate}`);
  assert(wavMeta.bitDepth === 24, "Extracts 24-bit depth from WAV header", `Got ${wavMeta.bitDepth}`);
  assert(wavMeta.channels === 2, "Extracts stereo channels from WAV header", `Got ${wavMeta.channels}`);
  assert(wavMeta.durationSeconds === 185, "Calculates accurate WAV duration from data size", `Got ${wavMeta.durationSeconds}`);

  // Test 1.2: ID3v2.3 MP3 Tag Parsing
  const id3Buf = createMockId3Buffer({
    title: "Golden Hour",
    artist: "Solana Ray",
    bpm: "124",
    key: "F#m",
    isrc: "US-AP1-24-00109",
    genre: "Contemporary R&B",
  });
  const id3Meta = extractAudioMetadata(id3Buf, "track_01.mp3", "audio/mpeg");
  assert(id3Meta.title === "Golden Hour", "Extracts TIT2 track title", `Got "${id3Meta.title}"`);
  assert(id3Meta.artist === "Solana Ray", "Extracts TPE1 artist", `Got "${id3Meta.artist}"`);
  assert(id3Meta.bpm === 124, "Extracts TBPM tempo integer", `Got ${id3Meta.bpm}`);
  assert(id3Meta.musicalKey === "F#m", "Extracts TKEY musical key", `Got "${id3Meta.musicalKey}"`);
  assert(id3Meta.isrc === "US-AP1-24-00109", "Extracts TSRC ISRC code", `Got "${id3Meta.isrc}"`);
  assert(id3Meta.genre === "Contemporary R&B", "Extracts TCON genre", `Got "${id3Meta.genre}"`);

  // Test 1.3: Filename Heuristic Fallback
  const filename = "Drake - Gods Plan [130 BPM - Key Am] (Master v2).wav";
  const heuristics = parseFilenameHeuristics(filename);
  assert(heuristics.artist === "Drake", "Parses artist from filename separator", `Got "${heuristics.artist}"`);
  assert(heuristics.bpm === 130, "Extracts BPM from filename brackets", `Got ${heuristics.bpm}`);
  assert(heuristics.musicalKey === "Am", "Extracts Key from filename", `Got "${heuristics.musicalKey}"`);
  assert((heuristics.title || "").toLowerCase().includes("gods plan"), "Strips producer version tags from title", `Got "${heuristics.title}"`);

  // --------------------------------------------------------------------------
  // Suite 2: Storage Quota & Free Tier Math
  // --------------------------------------------------------------------------
  console.log("\nSuite 2: Storage Quota & Free Tier Verification");

  assert(
    DEFAULT_STORAGE_LIMITS.free === 5 * 1024 * 1024 * 1024,
    "Free Tier limit is exactly 5 GB (5,368,709,120 bytes)"
  );
  assert(
    DEFAULT_STORAGE_LIMITS.all_access === 50 * 1024 * 1024 * 1024,
    "All-Access tier limit is exactly 50 GB"
  );

  const formatted5GB = formatBytes(5368709120);
  assert(formatted5GB === "5 GB", "Formats 5368709120 bytes to 5 GB", `Got "${formatted5GB}"`);

  const formatted150MB = formatBytes(157286400);
  assert(formatted150MB === "150 MB", "Formats 157286400 bytes to 150 MB", `Got "${formatted150MB}"`);

  const usedBytes = 4.2 * 1024 * 1024 * 1024;
  const limitBytes = 5 * 1024 * 1024 * 1024;
  const percentUsed = Math.round((usedBytes / limitBytes) * 100);
  assert(percentUsed === 84, "Calculates 84% capacity correctly for near-limit alert");

  // --------------------------------------------------------------------------
  // Suite 3: TypeSafe AI / Jev Evaluation Engine
  // --------------------------------------------------------------------------
  console.log("\nSuite 3: Catana TypeSafe AI Evaluation Engine");

  // Test 3.1: Fully Populated Label-Grade Track
  const fullTrackInput: CatanaTrackEvaluationInput = {
    title: "Midnight Symphony",
    artist: "Aria Montgomery",
    isrc: "US-S1Z-24-00001",
    hasAudioFile: true,
    audioFormat: "wav",
    bpm: 120,
    musicalKey: "C minor",
    lyrics: "In the silence of the night, we find the melody, singing through the shadows until the morning comes.",
    splits: [
      { name: "Aria Montgomery", role: "Songwriter / Vocalist", publishing: 50, master: 50, proAffiliation: "BMI", signed: true },
      { name: "Marcus Beat", role: "Producer / Composer", publishing: 50, master: 50, proAffiliation: "ASCAP", signed: true },
    ],
    status: "released",
    dspLinks: { spotify: "https://open.spotify.com/track/xyz", apple_music: "https://music.apple.com/xyz" },
  };

  const fullResult = await evaluateCatanaTrack(fullTrackInput);
  assert(fullResult.completenessScorePercent >= 80, "Scores full track as high completeness (>=80%)", `Score: ${fullResult.completenessScorePercent}`);
  assert(fullResult.isSyncReady === false, "Complete metadata and supplied signed flags do not prove clearance");
  assert(fullResult.rightsStatus === "unverified", "Rights remain unverified without evidence");
  assert(fullResult.hasCopyrightRisk === false, "Recognizes clean 50/50 splits as low copyright risk");

  // Test 3.2: Deficient Track (Missing ISRC, splits sum != 100%, uncleared sample)
  const deficientTrackInput: CatanaTrackEvaluationInput = {
    title: "Sampled Groove",
    artist: "DJ Uncut",
    isrc: null,
    hasAudioFile: true,
    audioFormat: "mp3",
    hasSampleNotes: "Contains uncleared sample from 1974 soul record",
    splits: [
      { name: "DJ Uncut", role: "Producer", publishing: 70, master: 60 }, // Sum != 100%
    ],
    status: "released",
  };

  const deficientResult = await evaluateCatanaTrack(deficientTrackInput);
  assert(deficientResult.hasCopyrightRisk === true, "Detects copyright risk from non-100% splits and uncleared sample");
  assert(deficientResult.isSyncReady === false, "Disallows sync placement when copyright risk is present");
  assert(deficientResult.hasProOpportunity === true, "Detects unclaimed PRO royalties for released track without PRO CAE numbers");
  assert(
    deficientResult.recommendations.some((r) => r.toLowerCase().includes("sample") || r.toLowerCase().includes("split")),
    "Provides actionable recommendation for resolving splits or sample clearances"
  );

  // --------------------------------------------------------------------------
  // Suite 4: DSP Streaming Link Recognition & oEmbed Handlers
  // --------------------------------------------------------------------------
  console.log("\nSuite 4: DSP Streaming Link Extractor");

  const { identifyDspPlatform } = await import("../../lib/catana/dsp-extractor");

  const soundCloudPlatform = identifyDspPlatform("https://soundcloud.com/octobersveryown/drake-gods-plan");
  assert(soundCloudPlatform === "soundcloud", "Identifies SoundCloud link accurately");

  const youtubePlatform1 = identifyDspPlatform("https://www.youtube.com/watch?v=xpVfcZ0ZcFM");
  assert(youtubePlatform1 === "youtube", "Identifies YouTube watch URL accurately");

  const youtubePlatform2 = identifyDspPlatform("https://youtu.be/xpVfcZ0ZcFM");
  assert(youtubePlatform2 === "youtube", "Identifies short youtu.be URL accurately");

  const spotifyPlatform = identifyDspPlatform("https://open.spotify.com/track/6DCZHI7dd7Nw0zt01Wdj48");
  assert(spotifyPlatform === "spotify", "Identifies Spotify track URL accurately");

  const applePlatform = identifyDspPlatform("https://music.apple.com/us/album/gods-plan/1418213271?i=1418213567");
  assert(applePlatform === "apple_music", "Identifies Apple Music URL accurately");

  // --------------------------------------------------------------------------
  // Suite 5: Direct upload flow, DNS ordering, bucket handling
  // --------------------------------------------------------------------------
  console.log("\nSuite 5: Direct Upload Flow & Storage Safety");

  const {
    isOwnedStoragePath,
    SignUploadSchema,
    CompleteUploadSchema,
    MAX_AUDIO_UPLOAD_BYTES,
    isSupportedAudioFile,
  } = await import("../../lib/catana/upload-flow");
  const { orderAddresses, pinnedLookup, isPublicIp } = await import("../../lib/catana/safe-remote-fetch");
  const { ensureAudioBucket, AudioStorageUnavailableError, ALLOWED_AUDIO_MIMES } = await import("../../lib/catana/storage");

  const uid = "11111111-2222-3333-4444-555555555555";
  assert(isOwnedStoragePath(uid, `${uid}/1700000000-track.wav`), "Accepts a path inside the user's own folder");
  assert(!isOwnedStoragePath(uid, "99999999-0000-0000-0000-000000000000/track.wav"), "Rejects another user's folder");
  assert(!isOwnedStoragePath(uid, `${uid}/../other/track.wav`), "Rejects path traversal");
  assert(!isOwnedStoragePath(uid, `/${uid}/track.wav`), "Rejects absolute paths");
  assert(!isOwnedStoragePath(uid, `${uid}/`), "Rejects a bare folder path");
  assert(!isOwnedStoragePath(uid, `${uid}-evil/track.wav`), "Rejects a lookalike folder prefix");

  assert(SignUploadSchema.safeParse({ fileName: "a.wav", fileSize: 50 * 1024 * 1024 }).success, "Sign accepts a 50 MB WAV");
  assert(!SignUploadSchema.safeParse({ fileName: "a.wav", fileSize: MAX_AUDIO_UPLOAD_BYTES + 1 }).success, "Sign rejects files over 150 MB");
  assert(!SignUploadSchema.safeParse({ fileName: "a.wav", fileSize: 0 }).success, "Sign rejects empty files");
  assert(isSupportedAudioFile("mix.FLAC", undefined, ALLOWED_AUDIO_MIMES), "Accepts .FLAC by extension (case-insensitive)");
  assert(!isSupportedAudioFile("virus.exe", "application/x-msdownload", ALLOWED_AUDIO_MIMES), "Rejects non-audio files");

  assert(CompleteUploadSchema.parse({ path: "p", fileName: "a.wav" }).status === "draft", "Complete defaults status to draft");
  assert(!CompleteUploadSchema.safeParse({ path: "p", fileName: "a.wav", status: "hacked" }).success, "Complete rejects an invalid status");

  const ordered = orderAddresses([
    { address: "2a00:1450::1", family: 6 },
    { address: "142.250.1.1", family: 4 },
    { address: "2a00:1450::2", family: 6 },
  ]);
  assert(ordered[0].family === 4 && ordered.length === 3, "DNS answers are ordered IPv4-first without losing IPv6 fallbacks");

  // Public-IP filter: block private/reserved space, allow real public hosts (incl. Google's 2001:4860::/32).
  assert(isPublicIp("142.251.150.4") && isPublicIp("93.184.216.34"), "Public IPv4 addresses are allowed");
  assert(isPublicIp("2607:f8b0:4004:c1b::8a") && isPublicIp("2a00:1450:4001:82a::200e"), "Public IPv6 addresses are allowed");
  assert(isPublicIp("2001:4860:4802:32::78"), "Google's 2001:4860::/32 IPv6 space is allowed");
  assert(isPublicIp("2001:200::1"), "RIR-allocated 2001:200::/23 space is allowed");
  assert(!isPublicIp("2001:db8::1") && !isPublicIp("2001::1") && !isPublicIp("2001:2::1"), "Documentation, Teredo and benchmarking IPv6 are blocked");
  assert(!isPublicIp("127.0.0.1") && !isPublicIp("10.1.2.3") && !isPublicIp("172.16.0.1") && !isPublicIp("192.168.1.1") && !isPublicIp("169.254.169.254") && !isPublicIp("100.64.0.1"), "Private, loopback, link-local and CGNAT IPv4 are blocked");
  assert(!isPublicIp("::1") && !isPublicIp("fe80::1") && !isPublicIp("fd00::1") && !isPublicIp("::ffff:10.0.0.1") && !isPublicIp("2002:c000:204::1"), "Loopback, link-local, ULA, mapped-private and 6to4 IPv6 are blocked");

  // Pinned DNS lookup must answer both Node call shapes ({all:true} array form and the classic form).
  const lk = pinnedLookup({ address: "93.184.216.34", family: 4 });
  let allForm: unknown;
  lk("example.com", { all: true }, (_e, a) => { allForm = a; });
  let classicAddr: unknown; let classicFamily: number | undefined;
  lk("example.com", {}, (_e, a, f) => { classicAddr = a; classicFamily = f; });
  assert(Array.isArray(allForm) && (allForm as { address: string }[])[0].address === "93.184.216.34", "Pinned lookup answers the { all: true } form with an array");
  assert(classicAddr === "93.184.216.34" && classicFamily === 4, "Pinned lookup answers the classic (address, family) form");

  // Real request through the pinned lookup against a local TLS server (the exact failure seen in production).
  const httpsMod = await import("node:https");
  const { execSync } = await import("node:child_process");
  const os = await import("node:os");
  const fsMod = await import("node:fs");
  const dir = fsMod.mkdtempSync(`${os.tmpdir()}/catana-tls-`);
  try {
    execSync(`openssl req -x509 -newkey rsa:2048 -nodes -keyout ${dir}/k.pem -out ${dir}/c.pem -days 1 -subj "/CN=localtest.example"`, { stdio: "ignore" });
    const tls = httpsMod.createServer({ key: fsMod.readFileSync(`${dir}/k.pem`), cert: fsMod.readFileSync(`${dir}/c.pem`) }, (_q, r) => r.end("pinned-ok"));
    await new Promise<void>((r) => tls.listen(0, "127.0.0.1", () => r()));
    const tlsPort = (tls.address() as { port: number }).port;
    const body = await new Promise<string>((resolve) => {
      const req = httpsMod.request(
        { host: "localtest.example", port: tlsPort, rejectUnauthorized: false, timeout: 5000, lookup: pinnedLookup({ address: "127.0.0.1", family: 4 }) as never },
        (res) => { let b = ""; res.on("data", (d) => (b += d)); res.on("end", () => resolve(b)); }
      );
      req.on("error", (e) => resolve(`ERROR ${e.message}`));
      req.end();
    });
    tls.close();
    assert(body === "pinned-ok", "HTTPS request through the pinned lookup connects on this Node version", body);
  } finally {
    fsMod.rmSync(dir, { recursive: true, force: true });
  }

  // Storage usage must come from the real rows (the counter used to double count the first upload).
  const { computeStorageUsedBytes, adjustUserStorageUsed, getUserStorageQuota } = await import("../../lib/catana/storage");
  function fakeDb(data: { tracks: Record<string, unknown>[]; assets: Record<string, unknown>[]; profile?: Record<string, unknown> | null }, opts: { failRows?: boolean } = {}) {
    const updates: Record<string, unknown>[] = [];
    const rows = (table: string) => (table === "catalog_tracks" ? data.tracks : table === "catalog_assets" ? data.assets : []);
    const client = {
      updates,
      from: (table: string) => ({
        select: () => ({
          eq: () => ({
            limit: async () => (opts.failRows ? { data: null, error: { message: "boom" } } : { data: rows(table), error: null }),
            maybeSingle: async () => ({ data: table === "profiles" ? data.profile ?? null : null, error: null }),
          }),
        }),
        update: (patch: Record<string, unknown>) => ({ eq: async () => { updates.push(patch); return { error: null }; } }),
      }),
    };
    return client as never as import("@supabase/supabase-js").SupabaseClient & { updates: Record<string, unknown>[] };
  }

  const MB = 1024 * 1024;
  const oneTrack = fakeDb({
    tracks: [{ audio_file_url: "u/a.wav", audio_file_size: 864044 }],
    assets: [{ file_url: "u/a.wav", file_size_bytes: 864044 }], // the master's own asset row
    profile: { tier: "free", storage_used_bytes: 0 },
  });
  assert((await computeStorageUsedBytes(oneTrack, "u")) === 864044, "One track plus its own master asset row counts once, not twice");

  const withExtras = fakeDb({
    tracks: [{ audio_file_url: "u/a.wav", audio_file_size: 3 * MB }, { audio_file_url: null, audio_file_size: null }],
    assets: [{ file_url: "u/a.wav", file_size_bytes: 3 * MB }, { file_url: "u/assets/contract.pdf", file_size_bytes: 1 * MB }],
  });
  assert((await computeStorageUsedBytes(withExtras, "u")) === 4 * MB, "Extra assets (contracts, artwork) add to usage; link-only tracks add nothing");

  const emptied = fakeDb({ tracks: [], assets: [], profile: { tier: "free", storage_used_bytes: 864044 } });
  assert((await getUserStorageQuota(emptied, "u")).usedBytes === 0, "A stale counter heals to 0 once every track is deleted");

  const persisted = fakeDb({ tracks: [{ audio_file_url: "u/a.wav", audio_file_size: 864044 }], assets: [], profile: { tier: "free", storage_used_bytes: 0 } });
  const returnedUsed = await adjustUserStorageUsed(persisted, "u", 864044);
  assert(returnedUsed === 864044 && persisted.updates[0]?.storage_used_bytes === 864044, "Refresh ignores the delta and saves the real total (no double count on first upload)");

  const unreadable = fakeDb({ tracks: [], assets: [], profile: { tier: "free", storage_used_bytes: 5 * MB } }, { failRows: true });
  assert((await computeStorageUsedBytes(unreadable, "u")) === null && (await getUserStorageQuota(unreadable, "u")).usedBytes === 5 * MB, "If rows cannot be read, the stored counter is used as a fallback");

  // Orphan cleanup: only old, unregistered files in the user's own folders are removed.
  const { removeOrphanUploads } = await import("../../lib/catana/orphans");
  const NOW = Date.parse("2026-10-07T12:00:00Z");
  const HOURS = (h: number) => new Date(NOW - h * 3600 * 1000).toISOString();
  function fakeVault(files: Record<string, { name: string; id: string | null; created_at: string }[]>, rows: { tracks: string[]; assets: string[]; fail?: boolean }) {
    const removed: string[] = [];
    const listed: string[] = [];
    const client = {
      removed, listed,
      from: (table: string) => ({
        select: () => ({ eq: () => ({ limit: async () => (rows.fail ? { data: null, error: { message: "boom" } } : { data: (table === "catalog_tracks" ? rows.tracks.map((p) => ({ audio_file_url: p })) : rows.assets.map((p) => ({ file_url: p }))), error: null }) }) }),
      }),
      storage: { from: () => ({
        list: async (folder: string) => { listed.push(folder); return { data: files[folder] ?? [], error: null }; },
        remove: async (paths: string[]) => { removed.push(...paths); return { error: null }; },
      }) },
    };
    return client as never as import("@supabase/supabase-js").SupabaseClient & { removed: string[]; listed: string[] };
  }
  const vault = fakeVault(
    {
      u: [
        { name: "kept-track.wav", id: "1", created_at: HOURS(100) },      // registered track
        { name: "abandoned.wav", id: "2", created_at: HOURS(30) },        // old and unregistered
        { name: "in-progress.wav", id: "3", created_at: HOURS(1) },       // recent: may still be registering
        { name: "assets", id: null, created_at: HOURS(100) },             // a sub-folder, not a file
      ],
      "u/assets": [
        { name: "contract.pdf", id: "4", created_at: HOURS(100) },        // registered asset
        { name: "old-draft.pdf", id: "5", created_at: HOURS(48) },        // old and unregistered
      ],
    },
    { tracks: ["u/kept-track.wav"], assets: ["u/assets/contract.pdf"] }
  );
  const removedCount = await removeOrphanUploads(vault, "u", "catalog-audio", { now: NOW });
  assert(removedCount === 2 && vault.removed.includes("u/abandoned.wav") && vault.removed.includes("u/assets/old-draft.pdf"), "Orphan cleanup removes old unregistered files, including in the assets folder");
  assert(!vault.removed.includes("u/kept-track.wav") && !vault.removed.includes("u/assets/contract.pdf"), "Orphan cleanup never removes files a track or asset points at");
  assert(!vault.removed.includes("u/in-progress.wav") && !vault.removed.some((p) => p.endsWith("/assets")), "Orphan cleanup keeps recent uploads and skips folders");
  assert(vault.listed.every((f) => f === "u" || f === "u/assets"), "Orphan cleanup only lists the user's own folders");
  const blind = fakeVault({ u: [{ name: "x.wav", id: "9", created_at: HOURS(500) }] }, { tracks: [], assets: [], fail: true });
  assert((await removeOrphanUploads(blind, "u", "catalog-audio", { now: NOW })) === 0 && blind.removed.length === 0, "Orphan cleanup removes nothing when it cannot read which files are registered");

  // Bucket helper: must throw (not return a bucket that does not exist) when nothing is usable.
  const failingClient = {
    storage: {
      getBucket: async () => ({ data: null, error: { message: "Bucket not found" } }),
      createBucket: async () => ({ data: null, error: { message: "exceeds the maximum allowed size" } }),
    },
  } as never;
  let threw = false;
  try { await ensureAudioBucket(failingClient); } catch (e) { threw = e instanceof AudioStorageUnavailableError; }
  assert(threw, "ensureAudioBucket throws a clear error instead of returning a missing bucket");

  const createdClient = {
    storage: {
      getBucket: async () => ({ data: null, error: { message: "Bucket not found" } }),
      createBucket: async (_id: string, opts: { fileSizeLimit?: number }) =>
        opts.fileSizeLimit ? { data: null, error: { message: "too big" } } : { data: {}, error: null },
    },
  } as never;
  assert((await ensureAudioBucket(createdClient)) === "catalog-audio", "ensureAudioBucket retries with a plain private bucket when limits are rejected");

  // Head reader: must never hang or download the whole file, whether or not the server honors Range.
  const http = await import("node:http");
  const { readObjectHead } = await import("../../lib/catana/read-head");
  const BIG = 7 * 1024 * 1024;
  const server = http.createServer((req, res) => {
    const honorRange = req.url === "/range";
    if (honorRange && req.headers.range) {
      const end = Number(/bytes=0-(\d+)/.exec(String(req.headers.range))![1]);
      res.writeHead(206, { "Content-Range": `bytes 0-${end}/${BIG}`, "Content-Length": String(end + 1) });
      res.end(Buffer.alloc(end + 1, 1));
    } else {
      // Ignores Range: streams the whole body slowly and never ends quickly.
      res.writeHead(200, { "Content-Length": String(BIG) });
      let sent = 0;
      const t = setInterval(() => {
        if (res.destroyed || sent >= BIG) { clearInterval(t); if (!res.destroyed) res.end(); return; }
        res.write(Buffer.alloc(256 * 1024, 2)); sent += 256 * 1024;
      }, 40);
      res.on("close", () => clearInterval(t));
    }
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const port = (server.address() as { port: number }).port;
  const HEAD = 2 * 1024 * 1024;

  let t0 = Date.now();
  const viaRange = await readObjectHead(`http://127.0.0.1:${port}/range`, HEAD);
  assert(!!viaRange && viaRange.size === BIG && viaRange.head.length === HEAD, "Head reader: honors Range (2 MB head, full size reported)");
  t0 = Date.now();
  const viaStream = await readObjectHead(`http://127.0.0.1:${port}/noRange`, HEAD);
  assert(!!viaStream && viaStream.size === BIG && viaStream.head.length === HEAD && Date.now() - t0 < 5000, "Head reader: stops at 2 MB when server ignores Range, without hanging");
  server.closeAllConnections?.();
  server.close();

  // --------------------------------------------------------------------------
  // Summary
  // --------------------------------------------------------------------------
  console.log("\n================================================================");
  console.log(`QA Results: ${passedCount} Passed, ${failedCount} Failed`);
  console.log("================================================================");

  if (failedCount > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("Fatal test runner error:", err);
  process.exit(1);
});
