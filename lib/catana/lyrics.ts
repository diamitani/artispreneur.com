/**
 * Catana lyrics: speech-to-text on the artist's own recording, then
 * deterministic post-processing.
 *
 *   - transcribeAudio      Whisper over an OpenAI-compatible endpoint (Groq or
 *                          OpenAI), with segment timestamps.
 *   - cleanSegments        drops Whisper's known hallucinations on instrumentals
 *                          ("Thank you for watching", "♪", subtitle credits) and
 *                          low-confidence / no-speech segments.
 *   - formatLyricSheet     one line per sung phrase, a blank line at each long gap.
 *   - toLrc                synced [mm:ss.xx] lyrics for lyric videos and DSPs.
 *   - titleFromLyrics      the hook: the most repeated phrase, as a title candidate.
 *   - isGenericTitle       "Final_Mix_v3", "Untitled 12", "audio_0042", "Bounce 2".
 *   - detectExplicit       words DSPs expect an explicit flag for.
 *
 * The transcript is a draft of the artist's own words. It is labelled
 * "needs artist review" everywhere it is shown and never invents a line: an
 * empty or unclear transcription stays empty and is reported as such.
 */

export interface LyricSegment {
  start: number;
  end: number;
  text: string;
}

export interface Transcription {
  text: string;
  language: string | null;
  durationSeconds: number | null;
  segments: LyricSegment[];
  provider: "groq" | "openai";
  model: string;
}

export interface Transcriber {
  provider: "groq" | "openai";
  baseUrl: string;
  apiKey: string;
  model: string;
  /** "artist-key" when the artist's own BYOK key pays for it. */
  billing: "artist-key" | "site";
}

/**
 * Pick a speech-to-text provider. The artist's own OpenAI or Groq key wins;
 * otherwise the site's Groq key (free tier, whisper-large-v3-turbo), then the
 * site's OpenAI key (whisper-1). Null when nothing is configured.
 */
export function resolveTranscriber(
  userKey: { provider: string; key: string } | null,
  env: Record<string, string | undefined> = process.env,
): Transcriber | null {
  if (userKey?.provider === "groq") return { provider: "groq", baseUrl: "https://api.groq.com/openai/v1", apiKey: userKey.key, model: env.CATANA_GROQ_STT_MODEL || "whisper-large-v3-turbo", billing: "artist-key" };
  if (userKey?.provider === "openai") return { provider: "openai", baseUrl: "https://api.openai.com/v1", apiKey: userKey.key, model: env.CATANA_OPENAI_STT_MODEL || "whisper-1", billing: "artist-key" };
  if (env.GROQ_API_KEY) return { provider: "groq", baseUrl: "https://api.groq.com/openai/v1", apiKey: env.GROQ_API_KEY, model: env.CATANA_GROQ_STT_MODEL || "whisper-large-v3-turbo", billing: "site" };
  if (env.OPENAI_API_KEY) return { provider: "openai", baseUrl: "https://api.openai.com/v1", apiKey: env.OPENAI_API_KEY, model: env.CATANA_OPENAI_STT_MODEL || "whisper-1", billing: "site" };
  return null;
}

export class TranscriptionError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "TranscriptionError";
  }
}

/** Send audio to the provider's /audio/transcriptions endpoint (verbose JSON with segments). */
export async function transcribeAudio(
  audio: Buffer,
  t: Transcriber,
  opts: { fileName?: string; language?: string; prompt?: string; fetchImpl?: typeof fetch } = {},
): Promise<Transcription> {
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(audio)], { type: "audio/mpeg" }), opts.fileName ?? "track.mp3");
  form.append("model", t.model);
  form.append("response_format", "verbose_json");
  form.append("timestamp_granularities[]", "segment");
  form.append("temperature", "0");
  if (opts.language) form.append("language", opts.language);
  // A short prompt biases Whisper toward lyric formatting; it never adds words.
  form.append("prompt", (opts.prompt ?? "Song lyrics.").slice(0, 400));
  const res = await (opts.fetchImpl ?? fetch)(`${t.baseUrl}/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${t.apiKey}` },
    body: form,
    signal: AbortSignal.timeout(50_000),
  });
  if (!res.ok) {
    // Never echo the provider body: it can carry request details.
    const status = res.status === 401 || res.status === 403 ? 422 : res.status === 429 ? 429 : 502;
    const msg =
      status === 422 ? "The speech-to-text provider rejected the API key." :
      status === 429 ? "The speech-to-text provider's rate limit was reached. Try again in a minute." :
      "The speech-to-text provider could not transcribe this file.";
    throw new TranscriptionError(msg, status);
  }
  const json = (await res.json()) as {
    text?: string;
    language?: string;
    duration?: number;
    segments?: { start?: number; end?: number; text?: string; no_speech_prob?: number; avg_logprob?: number; compression_ratio?: number }[];
  };
  const segments = cleanSegments(json.segments ?? []);
  return {
    text: segments.map(s => s.text).join(" ").trim(),
    language: json.language ? String(json.language).toLowerCase() : null,
    durationSeconds: typeof json.duration === "number" ? Math.round(json.duration) : null,
    segments,
    provider: t.provider,
    model: t.model,
  };
}

const HALLUCINATIONS = [
  /thank(s| you) for watching/i,
  /please (like|subscribe)/i,
  /subtitles? (by|from)/i,
  /amara\.org/i,
  /^\W*(♪|music|instrumental|applause|silence|\[.*\]|\(.*\))\W*$/i,
  /^\W*$/,
];

/** Drop no-speech, low-confidence, looping and known-hallucination segments. */
export function cleanSegments(raw: { start?: number; end?: number; text?: string; no_speech_prob?: number; avg_logprob?: number; compression_ratio?: number }[]): LyricSegment[] {
  const out: LyricSegment[] = [];
  for (const s of raw) {
    const text = String(s.text ?? "").replace(/[♪♫]/g, "").replace(/\s+/g, " ").trim();
    if (!text) continue;
    if (HALLUCINATIONS.some(re => re.test(text))) continue;
    if ((s.no_speech_prob ?? 0) > 0.6 && (s.avg_logprob ?? 0) < -0.5) continue;
    if ((s.avg_logprob ?? 0) < -1.2) continue;
    if ((s.compression_ratio ?? 0) > 2.6) continue; // repetition loop
    out.push({ start: Number(s.start ?? 0), end: Number(s.end ?? s.start ?? 0), text });
  }
  return out;
}

/** Split a segment into sung phrases at sentence punctuation. */
function phrases(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map(p => p.replace(/[.]+$/, "").trim())
    .filter(Boolean);
}

/** Lyric sheet: one phrase per line, a blank line at each gap ≥ 2.5 s (a section change). */
export function formatLyricSheet(segments: LyricSegment[]): string {
  const lines: string[] = [];
  let prevEnd: number | null = null;
  for (const s of segments) {
    if (prevEnd !== null && s.start - prevEnd >= 2.5 && lines.length && lines[lines.length - 1] !== "") lines.push("");
    for (const p of phrases(s.text)) lines.push(p.charAt(0).toUpperCase() + p.slice(1));
    prevEnd = s.end;
  }
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

function ts(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${String(m).padStart(2, "0")}:${s.toFixed(2).padStart(5, "0")}`;
}

/** LRC synced lyrics (one timestamped line per segment). */
export function toLrc(segments: LyricSegment[], meta: { title?: string; artist?: string } = {}): string {
  const head = [meta.title ? `[ti:${meta.title}]` : "", meta.artist ? `[ar:${meta.artist}]` : "", "[re:Artispreneur Catana — draft, needs artist review]"].filter(Boolean);
  return [...head, ...segments.map(s => `[${ts(s.start)}]${s.text}`)].join("\n");
}

const FILLER = new Set(["oh", "ooh", "ah", "yeah", "yea", "uh", "hey", "la", "na", "woah", "whoa", "mm", "hmm", "baby", "yo", "ayy", "ay"]);
const SMALL = new Set(["a", "an", "and", "as", "at", "but", "by", "for", "in", "of", "on", "or", "the", "to", "up", "via"]);

function normalisePhrase(p: string): string {
  return p.toLowerCase().replace(/[^a-z0-9'\s]/g, " ").replace(/\s+/g, " ").trim();
}

function titleCase(p: string): string {
  return p
    .split(" ")
    .map((w, i, arr) => (i > 0 && i < arr.length - 1 && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

export interface TitleCandidate {
  title: string;
  /** How many times the phrase is sung. */
  occurrences: number;
  /** 0..1: repetition strength. */
  confidence: number;
  basis: string;
}

/**
 * The hook as a title candidate: the most repeated 2–6 word phrase (a whole
 * repeated line first, then a repeated n-gram), filler words trimmed. Needs at
 * least three repetitions; a song without a clear hook gets no candidate.
 */
export function titleFromLyrics(lyrics: string | LyricSegment[]): TitleCandidate | null {
  const lines = (typeof lyrics === "string" ? lyrics.split("\n") : lyrics.flatMap(s => phrases(s.text)))
    .map(normalisePhrase)
    .filter(Boolean);
  if (lines.length < 3) return null;
  const trim = (words: string[]) => {
    let a = 0;
    let b = words.length;
    while (a < b && FILLER.has(words[a])) a++;
    while (b > a && FILLER.has(words[b - 1])) b--;
    return words.slice(a, b);
  };
  const counts = new Map<string, number>();
  const bump = (k: string, by = 1) => counts.set(k, (counts.get(k) ?? 0) + by);
  for (const line of lines) {
    const words = trim(line.split(" "));
    if (words.length >= 2 && words.length <= 6) bump(words.join(" "), 1.5); // whole repeated lines weigh more
    const seen = new Set<string>();
    for (let n = 2; n <= 6; n++) {
      for (let i = 0; i + n <= words.length; i++) {
        const gram = trim(words.slice(i, i + n));
        if (gram.length < 2) continue;
        const k = gram.join(" ");
        if (!seen.has(k)) {
          seen.add(k);
          bump(k);
        }
      }
    }
  }
  let best: { k: string; score: number; occ: number } | null = null;
  for (const [k, c] of Array.from(counts)) {
    const words = k.split(" ");
    const content = words.filter(w => !FILLER.has(w) && !SMALL.has(w)).length;
    if (content < 1) continue;
    const occ = lines.filter(l => ` ${l} `.includes(` ${k} `)).length;
    if (occ < 3) continue;
    // Prefer more repetitions, then longer phrases (up to 4 words).
    const score = c * (1 + 0.15 * Math.min(words.length, 4));
    if (!best || score > best.score || (score === best.score && k.length > best.k.length)) best = { k, score, occ };
  }
  if (!best) return null;
  return {
    title: titleCase(best.k),
    occurrences: best.occ,
    confidence: Math.round(Math.min(1, best.occ / 8) * 100) / 100,
    basis: `Most repeated phrase in the transcribed lyrics (sung ${best.occ} times).`,
  };
}

/** True for working-file names that are not a real song title. */
export function isGenericTitle(title: string | null | undefined): boolean {
  if (!title) return true;
  const t = title.trim().toLowerCase().replace(/[_.]+/g, " ").replace(/\s+/g, " ");
  // Drop version markers: "(Master)", "[v2]", "final mix", "bounce 3", long digit runs.
  const core = t
    .replace(/\(.*?\)|\[.*?\]/g, " ")
    .replace(/\b(final|master(ed)?|mixdown|mix|bounce|export|rough|clean|dirty|v\d+|version \d+|take \d+|\d{3,})\b/g, " ")
    .replace(/[-\s]+/g, " ")
    .trim();
  if (core.replace(/[^a-z]/g, "").length < 2) return true;
  if (/^(untitled|unknown|no title)\b/.test(core)) return true;
  // A generic word on its own or with a number ("Track 3", "IMG 4421"); "Track Star" is a real title.
  if (/^(new recording|recording|voice memo|audio|track|song|demo|idea|beat|session|project|output|clip|video|movie|img|mov|vid|dsc|rec|screen recording)( ?\d+)?$/.test(core)) return true;
  return false;
}

// Words DSPs (Spotify, Apple Music) expect an explicit flag for. Matched as whole words.
const EXPLICIT_WORDS = [
  "fuck", "fucking", "fucked", "motherfucker", "motherfuckin", "shit", "shitty", "bitch", "bitches", "pussy", "dick", "cock", "cunt",
  "nigga", "niggas", "whore", "hoe", "hoes", "slut", "asshole", "bullshit", "goddamn", "damn", "ass", "titties", "tits",
];
// Strongly explicit (one is enough); the rest need two hits before we suggest the flag.
const STRONG = new Set(["fuck", "fucking", "fucked", "motherfucker", "motherfuckin", "shit", "bitch", "bitches", "pussy", "cunt", "nigga", "niggas", "cock", "bullshit"]);

export interface ExplicitCheck {
  explicit: boolean;
  /** Distinct flagged words with counts, for the artist to confirm. */
  words: { word: string; count: number }[];
}

export function detectExplicit(text: string): ExplicitCheck {
  const counts = new Map<string, number>();
  for (const raw of text.toLowerCase().match(/[a-z']+/g) ?? []) {
    const w = raw.replace(/'+$/, "").replace(/in'$/, "ing");
    if (EXPLICIT_WORDS.includes(w)) counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  const words = Array.from(counts).map(([word, count]) => ({ word, count })).sort((a, b) => b.count - a.count);
  const strong = words.some(w => STRONG.has(w.word));
  const total = words.reduce((s, w) => s + w.count, 0);
  return { explicit: strong || total >= 2, words };
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English", english: "English", es: "Spanish", spanish: "Spanish", fr: "French", french: "French", pt: "Portuguese", portuguese: "Portuguese",
  de: "German", german: "German", it: "Italian", italian: "Italian", ja: "Japanese", japanese: "Japanese", ko: "Korean", korean: "Korean",
  yo: "Yoruba", yoruba: "Yoruba", sw: "Swahili", swahili: "Swahili", zh: "Chinese", chinese: "Chinese", hi: "Hindi", hindi: "Hindi", ar: "Arabic", arabic: "Arabic",
};

export function languageName(code: string | null | undefined): string | null {
  if (!code) return null;
  return LANGUAGE_NAMES[code.toLowerCase()] ?? code.charAt(0).toUpperCase() + code.slice(1);
}
