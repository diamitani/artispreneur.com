/**
 * Catalog agent metadata extraction pipeline (Catana).
 *
 * Patrick's Catana spec ("Project Overview - Catana", prompt 3) and the EPK
 * Agent breakdown ("extract music metadata … to create master discography"):
 *
 *   1. Container + tags   music-metadata (MP3/ID3, WAV/RIFF+ID3, AIFF, FLAC/Vorbis,
 *                         MP4/M4A/AAC, OGG/Opus, WMA) — real values only.
 *   2. Legacy fallback    the hand-rolled ID3/RIFF parser when music-metadata fails.
 *   3. Filename           "Artist - Title (feat. X) [prod. Y] 120bpm Am" heuristics.
 *   4. Audio analysis     PCM WAV: tempo, key/mode, brightness, loudness (pcm-analysis.ts).
 *   5. Enrichment         optional MusicBrainz lookup by ISRC, or artist + title.
 *   6. Completeness       Master Catalogue Template weights, missing fields, next fixes.
 *
 * Every field carries its source. Nothing is defaulted or guessed: the old
 * parser's "Hip-Hop / Rap", "Independent Artist" and current-year fallbacks
 * are gone from this path; unknown means missing and goes on the fix list.
 */
import { parseBuffer } from "music-metadata";
import { extractAudioMetadata, parseFilenameHeuristics, type ParsedAudioMetadata } from "./audio-parser";
import { analyseWav, type PcmAnalysis } from "./pcm-analysis";

export type FieldSource = "tag" | "container" | "filename" | "analysis" | "musicbrainz" | "artist";

export interface SourcedValue<T> {
  value: T;
  source: FieldSource;
  /** 0..1 for analysis values; omitted for tag/container facts. */
  confidence?: number;
}

export interface CatalogMetadataFields {
  title?: SourcedValue<string>;
  artist?: SourcedValue<string>;
  album?: SourcedValue<string>;
  albumArtist?: SourcedValue<string>;
  genre?: SourcedValue<string>;
  year?: SourcedValue<string>;
  releaseDate?: SourcedValue<string>;
  trackNumber?: SourcedValue<number>;
  isrc?: SourcedValue<string>;
  upc?: SourcedValue<string>;
  label?: SourcedValue<string>;
  copyright?: SourcedValue<string>;
  composers?: SourcedValue<string[]>;
  producers?: SourcedValue<string[]>;
  features?: SourcedValue<string[]>;
  bpm?: SourcedValue<number>;
  musicalKey?: SourcedValue<string>;
  durationSeconds?: SourcedValue<number>;
  sampleRate?: SourcedValue<number>;
  bitDepth?: SourcedValue<number>;
  channels?: SourcedValue<number>;
  bitrateKbps?: SourcedValue<number>;
  codec?: SourcedValue<string>;
  lossless?: SourcedValue<boolean>;
  hasCoverArt?: SourcedValue<boolean>;
  musicbrainzRecordingId?: SourcedValue<string>;
}

export interface CatalogMetadataResult {
  fields: CatalogMetadataFields;
  /** Master-catalogue fields still missing, most valuable first. */
  missing: string[];
  /** 0–100, Master Catalogue Template weights (see completenessScore). */
  completeness: number;
  /** Plain next fixes for the artist, in priority order. */
  nextFixes: string[];
  warnings: string[];
  parser: "music-metadata" | "legacy";
  container: string | null;
  analysis: PcmAnalysis | null;
  enrichment: { provider: "musicbrainz"; matched: boolean; note: string } | null;
}

export interface ExtractOptions {
  fileName: string;
  mimeType?: string;
  /** Full object size when `buffer` is only the head of a large file. */
  sizeBytes?: number;
  /** Run PCM analysis (WAV only). Default true. */
  analyse?: boolean;
  /** Look the recording up on MusicBrainz. Default false (network). */
  enrich?: boolean;
  fetchImpl?: typeof fetch;
}

const ISRC_RE = /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/;

export function normalizeIsrc(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const v = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return ISRC_RE.test(v) ? v : undefined;
}

function str(v: unknown): string | undefined {
  if (typeof v === "string") return v.trim() || undefined;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return undefined;
}

function firstStr(v: unknown): string | undefined {
  return Array.isArray(v) ? str(v[0]) : str(v);
}

function tag<T>(value: T | undefined, source: FieldSource = "tag", confidence?: number): SourcedValue<T> | undefined {
  if (value === undefined || value === null || (typeof value === "string" && !value) || (Array.isArray(value) && value.length === 0)) return undefined;
  return confidence === undefined ? { value, source } : { value, source, confidence };
}

/** Run music-metadata over the bytes we have. Returns null when the format is unsupported/corrupt. */
async function parseWithMusicMetadata(buffer: Buffer, opts: ExtractOptions) {
  try {
    return await parseBuffer(
      new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength),
      { mimeType: opts.mimeType, size: opts.sizeBytes ?? buffer.length, path: opts.fileName },
      { duration: false, skipCovers: false, skipPostHeaders: true },
    );
  } catch {
    return null;
  }
}

/** Master Catalogue Template weights (recording 20, ISRC 15, UPC/date 10, writers 15, pub/master owners 30, asset 5, agreements 5). */
export function completenessScore(fields: CatalogMetadataFields, extra: { hasSplits?: boolean; hasOwners?: boolean; hasAgreements?: boolean } = {}): number {
  let score = 0;
  if (fields.title && fields.artist && fields.durationSeconds) score += 20;
  if (fields.isrc) score += 15;
  if (fields.upc || fields.releaseDate || fields.year) score += 10;
  if (fields.composers || extra.hasSplits) score += 15;
  if (extra.hasOwners) score += 30;
  score += 5; // the asset itself (hash + source) exists once the file is in the vault
  if (extra.hasAgreements) score += 5;
  return Math.min(100, score);
}

const MISSING_ORDER: [keyof CatalogMetadataFields, string, string][] = [
  ["title", "title", "Confirm the track title."],
  ["artist", "artist", "Confirm the primary artist name exactly as it appears on DSPs."],
  ["isrc", "ISRC", "Get the ISRC from your distributor (or assign one) — royalties are matched by it."],
  ["composers", "writers", "Add every writer with their PRO and split — needed for PRO and MLC registration."],
  ["releaseDate", "release date", "Add the release date (or 'unreleased')."],
  ["upc", "UPC", "Add the release UPC from your distributor."],
  ["genre", "genre", "Pick a primary genre."],
  ["bpm", "BPM", "Add the BPM (sync briefs filter by tempo)."],
  ["musicalKey", "key", "Add the musical key."],
  ["label", "label / owner of the master", "Name who owns the master (you, your label entity, or a label)."],
];

export async function extractCatalogMetadata(buffer: Buffer, opts: ExtractOptions): Promise<CatalogMetadataResult> {
  const warnings: string[] = [];
  const fields: CatalogMetadataFields = {};
  const heur = parseFilenameHeuristics(opts.fileName);
  const parsed = await parseWithMusicMetadata(buffer, opts);
  // A result with no container, codec or duration means the bytes were not audio.
  const mm = parsed && (parsed.format.container || parsed.format.codec || parsed.format.duration) ? parsed : null;
  let parser: CatalogMetadataResult["parser"] = "music-metadata";
  let container: string | null = null;

  if (mm) {
    const c = mm.common;
    const f = mm.format;
    container = f.container ?? null;
    fields.title = tag(str(c.title));
    fields.artist = tag(str(c.artist));
    fields.album = tag(str(c.album));
    fields.albumArtist = tag(str(c.albumartist));
    fields.genre = tag(firstStr(c.genre));
    fields.year = tag(c.year ? String(c.year) : undefined);
    fields.releaseDate = tag(str(c.date) ?? str(c.releasedate));
    fields.trackNumber = tag(c.track?.no ?? undefined);
    fields.isrc = tag(normalizeIsrc(firstStr(c.isrc)));
    fields.upc = tag(firstStr(c.barcode));
    fields.label = tag(firstStr(c.label));
    fields.copyright = tag(str(c.copyright));
    fields.composers = tag(Array.isArray(c.composer) ? c.composer.map(String).filter(Boolean) : undefined);
    fields.producers = tag(Array.isArray(c.producer) ? c.producer.map(String).filter(Boolean) : undefined);
    fields.bpm = tag(typeof c.bpm === "number" && c.bpm > 0 ? Math.round(c.bpm) : undefined);
    fields.musicalKey = tag(str(c.key));
    fields.musicbrainzRecordingId = tag(str(c.musicbrainz_recordingid));
    fields.hasCoverArt = tag(Boolean(c.picture && c.picture.length > 0), "container");
    fields.durationSeconds = tag(f.duration ? Math.round(f.duration) : undefined, "container");
    fields.sampleRate = tag(f.sampleRate, "container");
    fields.bitDepth = tag(f.bitsPerSample, "container");
    fields.channels = tag(f.numberOfChannels, "container");
    fields.bitrateKbps = tag(f.bitrate ? Math.round(f.bitrate / 1000) : undefined, "container");
    fields.codec = tag(str(f.codec), "container");
    fields.lossless = tag(typeof f.lossless === "boolean" ? f.lossless : undefined, "container");
  } else {
    parser = "legacy";
    warnings.push("The tag reader could not parse this file; fell back to the basic ID3/WAV reader.");
    const legacy = extractAudioMetadata(buffer, opts.fileName, opts.mimeType ?? "");
    // Only keep values the legacy parser actually read from the file (not its defaults).
    const legacyTags = legacyRealValues(buffer, opts, legacy);
    Object.assign(fields, legacyTags);
    const magic = buffer.subarray(0, 4).toString("ascii");
    container = magic.startsWith("ID3") || magic === "RIFF" ? legacy.audioFormat : null;
  }

  // Filename heuristics fill only what tags left empty.
  fields.title ??= tag(heur.title, "filename");
  fields.artist ??= tag(heur.artist, "filename");
  fields.features ??= tag(heur.features, "filename");
  fields.producers ??= tag(heur.producers, "filename");
  fields.bpm ??= tag(heur.bpm, "filename");
  fields.musicalKey ??= tag(heur.musicalKey, "filename");
  if (!fields.title) fields.title = tag(opts.fileName.replace(/\.[^/.]+$/, "").trim() || undefined, "filename");

  // Audio analysis (PCM WAV only, first 60 s).
  let analysis: PcmAnalysis | null = null;
  if (opts.analyse !== false) {
    analysis = analyseWav(buffer, 60);
    if (analysis) {
      if (!fields.bpm && analysis.feltBpm) fields.bpm = tag(analysis.feltBpm, "analysis", 0.7);
      if (!fields.musicalKey && analysis.key && analysis.mode && (analysis.keyConfidence ?? 0) >= 0.6) {
        fields.musicalKey = tag(`${analysis.key} ${analysis.mode}`, "analysis", analysis.keyConfidence ?? undefined);
      }
    } else if (container && !/wav|wave/i.test(container)) {
      warnings.push(`Tempo/key analysis runs on WAV masters; this ${container} file uses tag values only.`);
    }
  }

  let enrichment: CatalogMetadataResult["enrichment"] = null;
  if (opts.enrich) {
    enrichment = await enrichFromMusicBrainz(fields, opts.fetchImpl ?? fetch);
  }

  for (const k of Object.keys(fields) as (keyof CatalogMetadataFields)[]) if (fields[k] === undefined) delete fields[k];
  if (!mm && parser === "legacy" && !container) warnings.push("This does not look like a supported audio file.");
  const missing = MISSING_ORDER.filter(([k]) => !fields[k]).map(([, label]) => label);
  const nextFixes = MISSING_ORDER.filter(([k]) => !fields[k]).map(([, , fix]) => fix).slice(0, 5);
  return {
    fields,
    missing,
    completeness: completenessScore(fields),
    nextFixes,
    warnings,
    parser,
    container,
    analysis,
    enrichment,
  };
}

function legacyRealValues(buffer: Buffer, opts: ExtractOptions, legacy: ParsedAudioMetadata): CatalogMetadataFields {
  const isId3 = buffer.subarray(0, 3).toString("ascii") === "ID3";
  const isRiff = buffer.subarray(0, 4).toString("ascii") === "RIFF";
  if (!isId3 && !isRiff) return {};
  const heur = parseFilenameHeuristics(opts.fileName);
  const out: CatalogMetadataFields = {};
  if (legacy.title && legacy.title !== heur.title && legacy.title !== opts.fileName.replace(/\.[^/.]+$/, "")) out.title = { value: legacy.title, source: "tag" };
  if (legacy.artist && legacy.artist !== "Independent Artist" && legacy.artist !== heur.artist) out.artist = { value: legacy.artist, source: "tag" };
  if (legacy.album) out.album = { value: legacy.album, source: "tag" };
  const isrc = normalizeIsrc(legacy.isrc);
  if (isrc) out.isrc = { value: isrc, source: "tag" };
  if (isId3) {
    // ID3 frames the legacy reader parsed directly (TBPM, TKEY, TCON). Its genre
    // default is a placeholder, so a genre only counts when a TCON frame exists.
    if (legacy.bpm && legacy.bpm !== heur.bpm) out.bpm = { value: legacy.bpm, source: "tag" };
    if (legacy.musicalKey && legacy.musicalKey !== heur.musicalKey) out.musicalKey = { value: legacy.musicalKey, source: "tag" };
    if (legacy.genre && buffer.indexOf("TCON") > 0 && buffer.indexOf("TCON") < 4096) out.genre = { value: legacy.genre, source: "tag" };
  }
  if (isRiff && legacy.durationSeconds) out.durationSeconds = { value: legacy.durationSeconds, source: "container" };
  return out;
}

/**
 * MusicBrainz lookup (free, no key; 1 request/second, descriptive User-Agent
 * required by their API terms). ISRC first, then an exact artist + title search.
 * Adds only identifiers and missing release facts; never overwrites a tag.
 */
export async function enrichFromMusicBrainz(
  fields: CatalogMetadataFields,
  fetchImpl: typeof fetch,
): Promise<NonNullable<CatalogMetadataResult["enrichment"]>> {
  const ua = process.env.MUSICBRAINZ_USER_AGENT || "Artispreneur-Catana/1.0 ( https://artispreneur.com )";
  const headers = { "User-Agent": ua, Accept: "application/json" };
  try {
    let recording: any = null;
    if (fields.isrc) {
      const res = await fetchImpl(`https://musicbrainz.org/ws/2/isrc/${encodeURIComponent(fields.isrc.value)}?inc=artist-credits+releases&fmt=json`, { headers, signal: AbortSignal.timeout(8000) });
      if (res.ok) recording = ((await res.json()) as any)?.recordings?.[0] ?? null;
    } else if (fields.title && fields.artist) {
      const q = `recording:"${fields.title.value.replace(/"/g, "")}" AND artist:"${fields.artist.value.replace(/"/g, "")}"`;
      const res = await fetchImpl(`https://musicbrainz.org/ws/2/recording?query=${encodeURIComponent(q)}&limit=1&fmt=json`, { headers, signal: AbortSignal.timeout(8000) });
      if (res.ok) {
        const top = ((await res.json()) as any)?.recordings?.[0];
        if (top && Number(top.score) >= 95) recording = top;
      }
    } else {
      return { provider: "musicbrainz", matched: false, note: "Needs an ISRC or artist + title to look up." };
    }
    if (!recording) return { provider: "musicbrainz", matched: false, note: "No confident MusicBrainz match." };
    fields.musicbrainzRecordingId ??= { value: String(recording.id), source: "musicbrainz" };
    const isrc = normalizeIsrc(recording.isrcs?.[0]);
    if (isrc) fields.isrc ??= { value: isrc, source: "musicbrainz" };
    const rel = recording.releases?.[0];
    if (rel?.date) fields.releaseDate ??= { value: String(rel.date), source: "musicbrainz" };
    if (rel?.title) fields.album ??= { value: String(rel.title), source: "musicbrainz" };
    if (recording.length && !fields.durationSeconds) fields.durationSeconds = { value: Math.round(Number(recording.length) / 1000), source: "musicbrainz" };
    return { provider: "musicbrainz", matched: true, note: `Matched MusicBrainz recording ${recording.id}.` };
  } catch {
    return { provider: "musicbrainz", matched: false, note: "MusicBrainz was unreachable; kept file values only." };
  }
}

/**
 * Adapter for existing callers that expect ParsedAudioMetadata. Unknown stays
 * undefined (no invented genre/artist/year); title falls back to the filename.
 */
export function toParsedAudioMetadata(r: CatalogMetadataResult, fileName: string, sizeBytes: number): ParsedAudioMetadata {
  const f = r.fields;
  const fmt = (r.container ?? fileName.split(".").pop() ?? "").toLowerCase();
  const audioFormat = /wav|wave/.test(fmt) ? "wav" : /mpeg|mp3/.test(fmt) ? "mp3" : /flac/.test(fmt) ? "flac" : /aiff/.test(fmt) ? "aiff" : /mp4|m4a|aac/.test(fmt) ? "m4a" : /ogg|opus/.test(fmt) ? "ogg" : fmt || "unknown";
  return {
    title: f.title?.value,
    artist: f.artist?.value,
    features: f.features?.value,
    producers: f.producers?.value,
    writers: f.composers?.value,
    genre: f.genre?.value,
    album: f.album?.value,
    year: f.year?.value ?? f.releaseDate?.value?.slice(0, 4),
    bpm: f.bpm?.value,
    musicalKey: f.musicalKey?.value,
    isrc: f.isrc?.value,
    upc: f.upc?.value,
    durationSeconds: f.durationSeconds?.value,
    sampleRate: f.sampleRate?.value,
    bitDepth: f.bitDepth?.value,
    channels: f.channels?.value,
    audioFormat,
    fileSizeBytes: sizeBytes,
  };
}
