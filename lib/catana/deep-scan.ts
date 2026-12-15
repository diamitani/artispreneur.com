/**
 * Catana deep scan: the full extraction for one catalogue file, audio or video.
 *
 *   1. Probe          duration, audio/video streams, resolution, fps, container tags
 *   2. Decode         ffmpeg → mono PCM (any format); plain WAV decodes without ffmpeg
 *   3. Analyse        tempo (+ half/double candidates), key + confidence, Camelot code
 *   4. Sound profile  tuning (A4 Hz), low-end and dominant Hz, brightness, roll-off,
 *                     band balance, peak, crest, dynamic range, energy
 *   5. Loudness       EBU R128 integrated LUFS, loudness range, true peak
 *   6. Lyrics         speech-to-text → lyric sheet, synced LRC, language, explicit check
 *   7. Title          container tag title, else the sung hook, when the stored title
 *                     is only a working filename ("Final_Mix_v3")
 *   8. Semantic tags  AI-suggested genre / moods / themes / sync uses (suggestions only)
 *
 * Every value names its source. Analysis and AI values are never written over a
 * value the artist or the file tags supplied; see applyDeepScan in the route.
 */
import { decodeWavPcm, analysePcm, type PcmAnalysis, type DecodedPcm } from "./pcm-analysis";
import { analyseSoundProfile, camelotFor, type SoundProfile } from "./sound-profile";
import type { LoudnessResult, MediaProbe } from "./ffmpeg";
import {
  detectExplicit,
  formatLyricSheet,
  isGenericTitle,
  languageName,
  titleFromLyrics,
  toLrc,
  TranscriptionError,
  type ExplicitCheck,
  type TitleCandidate,
  type Transcriber,
  type Transcription,
} from "./lyrics";
import type { SemanticInput, SemanticTags } from "./semantic-tags";

export const DEEP_SCAN_VERSION = "catana-deep-scan-v1";

export interface MediaTools {
  probe(filePath: string): Promise<MediaProbe | null>;
  decode(filePath: string, opts: { startSeconds?: number; maxSeconds?: number }): Promise<DecodedPcm | null>;
  loudness(filePath: string): Promise<LoudnessResult | null>;
  transcode(filePath: string): Promise<Buffer | null>;
}

export interface DeepScanInput {
  filePath: string;
  fileName: string;
  /** Raw bytes (used for the WAV fallback when ffmpeg is unavailable). */
  head?: Buffer;
  current: { title?: string | null; titleSource?: string | null; artist?: string | null };
  tools: MediaTools;
  lyrics?: { transcriber: Transcriber | null; transcribe: (audio: Buffer, t: Transcriber) => Promise<Transcription> } | null;
  semantic?: ((input: SemanticInput) => Promise<SemanticTags | null>) | null;
}

export type LyricsStatus = "transcribed" | "instrumental" | "not_configured" | "failed" | "skipped" | "no_audio";

export interface DeepScanLyrics {
  status: LyricsStatus;
  note: string;
  text: string | null;
  lrc: string | null;
  language: string | null;
  languageName: string | null;
  explicit: ExplicitCheck | null;
  provider: string | null;
  model: string | null;
  billing: string | null;
  segmentCount: number;
  reviewStatus: "needs_artist_review" | null;
}

export interface DeepScanTitle {
  current: string | null;
  currentSource: string | null;
  suggested: string | null;
  suggestedSource: "container-tag" | "lyrics-hook" | null;
  candidate: TitleCandidate | null;
  /** True when the stored title is a working filename the suggestion should replace. */
  shouldReplace: boolean;
  reason: string;
}

export interface DeepScanResult {
  version: string;
  scannedAt: string;
  media: MediaProbe | null;
  analysis: (PcmAnalysis & { source: "analysis"; window: { startSeconds: number; seconds: number } }) | null;
  tempoCandidates: number[];
  camelot: string | null;
  sound: SoundProfile | null;
  loudness: LoudnessResult | null;
  lyrics: DeepScanLyrics;
  title: DeepScanTitle;
  semantic: SemanticTags | null;
  warnings: string[];
}

/** Half / felt / double tempo readings, deduplicated, 50–220 BPM. */
export function tempoCandidates(detected: number | null): number[] {
  if (!detected) return [];
  const raw = [detected / 2, detected, detected * 2].map(v => Math.round(v));
  return Array.from(new Set(raw.filter(v => v >= 50 && v <= 220)));
}

export function resolveTitle(
  current: DeepScanInput["current"],
  containerTitle: string | null,
  candidate: TitleCandidate | null,
): DeepScanTitle {
  const cur = current.title?.trim() || null;
  const weak = !cur || current.titleSource === "filename" || isGenericTitle(cur);
  const tagTitle = containerTitle && !isGenericTitle(containerTitle) ? containerTitle.trim() : null;
  const suggested = tagTitle ?? candidate?.title ?? null;
  const suggestedSource = tagTitle ? "container-tag" : candidate ? "lyrics-hook" : null;
  const same = suggested && cur && suggested.toLowerCase() === cur.toLowerCase();
  const shouldReplace = Boolean(suggested && weak && !same && (current.titleSource !== "artist"));
  let reason: string;
  if (!suggested) reason = weak ? "The title looks like a working filename and no title tag or repeated hook was found. Add the title." : "Kept the current title.";
  else if (same) reason = "The current title matches the file.";
  else if (shouldReplace) reason = suggestedSource === "container-tag"
    ? `The file's own title tag says "${suggested}"; the stored title was only the filename.`
    : `The stored title looked like a working filename; "${suggested}" is the most repeated sung phrase. Confirm it.`;
  else reason = `Kept the current title; "${suggested}" is offered as an alternative.`;
  return { current: cur, currentSource: current.titleSource ?? null, suggested, suggestedSource, candidate, shouldReplace, reason };
}

function emptyLyrics(status: LyricsStatus, note: string): DeepScanLyrics {
  return { status, note, text: null, lrc: null, language: null, languageName: null, explicit: null, provider: null, model: null, billing: null, segmentCount: 0, reviewStatus: null };
}

export async function runDeepScan(input: DeepScanInput): Promise<DeepScanResult> {
  const warnings: string[] = [];
  const { tools } = input;
  const media = await tools.probe(input.filePath).catch(() => null);
  const duration = media?.durationSeconds ?? null;
  if (!media) warnings.push("Could not read the file's streams (ffmpeg unavailable or the file is not media). Using the WAV reader where possible.");
  if (media && !media.audio) warnings.push("This file has no audio track, so there is nothing to analyse or transcribe.");

  // Analyse from ~20% in (past most intros), up to 90 s.
  const start = duration && duration > 60 ? Math.min(45, Math.round(duration * 0.2)) : 0;
  let pcm: DecodedPcm | null = media?.audio ? await tools.decode(input.filePath, { startSeconds: start, maxSeconds: 90 }).catch(() => null) : null;
  let window = { startSeconds: start, seconds: 90 };
  if (!pcm && input.head) {
    pcm = decodeWavPcm(input.head, 90);
    window = { startSeconds: 0, seconds: 90 };
  }
  let analysis: DeepScanResult["analysis"] = null;
  let sound: SoundProfile | null = null;
  if (pcm && pcm.samples.length >= pcm.sampleRate * 3) {
    const a = analysePcm(pcm);
    analysis = { ...a, source: "analysis", window: { startSeconds: window.startSeconds, seconds: a.analysedSeconds } };
    sound = analyseSoundProfile(pcm);
  } else if (media?.audio) {
    warnings.push("The audio could not be decoded for tempo, key and frequency analysis.");
  }
  const loudness = media?.audio ? await tools.loudness(input.filePath).catch(() => null) : null;
  const keyText = analysis?.key && analysis.mode && (analysis.keyConfidence ?? 0) >= 0.6 ? `${analysis.key} ${analysis.mode}` : null;

  // Lyrics.
  let lyrics: DeepScanLyrics;
  let transcription: Transcription | null = null;
  if (!input.lyrics) lyrics = emptyLyrics("skipped", "Lyrics were not requested for this scan.");
  else if (media && !media.audio) lyrics = emptyLyrics("no_audio", "No audio track to transcribe.");
  else if (!input.lyrics.transcriber) lyrics = emptyLyrics("not_configured", "Speech-to-text is not set up: add a Groq or OpenAI key in Settings (or the site's GROQ_API_KEY / OPENAI_API_KEY).");
  else {
    const audio = await tools.transcode(input.filePath).catch(() => null);
    if (!audio) lyrics = emptyLyrics("failed", "Could not prepare the audio for transcription (ffmpeg unavailable).");
    else {
      try {
        transcription = await input.lyrics.transcribe(audio, input.lyrics.transcriber);
        const t = input.lyrics.transcriber;
        if (!transcription.segments.length || transcription.text.split(/\s+/).length < 6) {
          lyrics = { ...emptyLyrics("instrumental", "No clear vocals were found; the track looks instrumental. Nothing was written."), provider: t.provider, model: t.model, billing: t.billing, language: null };
          transcription = null;
        } else {
          lyrics = {
            status: "transcribed",
            note: "Machine transcription of your recording. Check every line before it goes to DSPs, Musixmatch or a lyric video.",
            text: formatLyricSheet(transcription.segments),
            lrc: toLrc(transcription.segments, { title: input.current.title ?? undefined, artist: input.current.artist ?? undefined }),
            language: transcription.language,
            languageName: languageName(transcription.language),
            explicit: detectExplicit(transcription.text),
            provider: t.provider,
            model: t.model,
            billing: t.billing,
            segmentCount: transcription.segments.length,
            reviewStatus: "needs_artist_review",
          };
        }
      } catch (err) {
        lyrics = emptyLyrics("failed", err instanceof TranscriptionError ? err.message : "Transcription failed. Try again later.");
      }
    }
  }

  const candidate = lyrics.text ? titleFromLyrics(lyrics.text) : null;
  const title = resolveTitle(input.current, media?.tags.title ?? null, candidate);

  let semantic: SemanticTags | null = null;
  if (input.semantic) {
    try {
      semantic = await input.semantic({
        title: title.shouldReplace ? title.suggested : input.current.title,
        lyrics: lyrics.text,
        language: lyrics.languageName,
        bpm: analysis?.feltBpm ?? null,
        key: keyText,
        tuning: sound?.tuningLabel ?? null,
        lufs: loudness?.integratedLufs ?? null,
        energy: sound?.energyLabel ?? null,
        brightnessHz: sound?.brightnessHz ?? null,
        lowEndHz: sound?.lowEndHz ?? null,
        bands: sound?.bands.map(b => ({ label: b.label, percent: b.percent })),
        instrumental: lyrics.status === "instrumental",
      });
    } catch {
      warnings.push("The genre and mood suggestions could not be generated this time.");
    }
  }

  return {
    version: DEEP_SCAN_VERSION,
    scannedAt: new Date().toISOString(),
    media,
    analysis,
    tempoCandidates: tempoCandidates(analysis?.detectedBpm ?? null),
    camelot: camelotFor(keyText),
    sound,
    loudness,
    lyrics,
    title,
    semantic,
    warnings,
  };
}

/** Plain-text lyric sheet document body (Markdown) for the artist's Files. */
export function lyricSheetMarkdown(args: { title: string; artist?: string | null; result: DeepScanResult }): string {
  const { result } = args;
  const l = result.lyrics;
  const facts: string[] = [];
  if (args.artist) facts.push(`**Artist:** ${args.artist}`);
  if (l.languageName) facts.push(`**Language:** ${l.languageName}`);
  if (l.explicit) facts.push(`**Explicit check:** ${l.explicit.explicit ? `likely explicit (${l.explicit.words.map(w => w.word).join(", ")})` : "no explicit words found"}`);
  if (result.analysis?.feltBpm) facts.push(`**Tempo:** ${result.analysis.feltBpm} BPM (analysis)`);
  if (result.camelot && result.analysis?.key) facts.push(`**Key:** ${result.analysis.key} ${result.analysis.mode} · Camelot ${result.camelot} (analysis)`);
  return [
    `# ${args.title} — Lyrics (draft)`,
    "",
    facts.join("  \n"),
    "",
    `> ${l.note} Transcribed by ${l.provider ?? "speech-to-text"} (${l.model ?? "model"}).`,
    "",
    "## Lyrics",
    "",
    ...(l.text ?? "").split("\n").map(line => (line ? `${line}  ` : "")),
    "",
    "## Synced lyrics (LRC)",
    "",
    "```",
    l.lrc ?? "",
    "```",
  ].join("\n");
}
