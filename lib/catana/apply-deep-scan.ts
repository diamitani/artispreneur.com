/**
 * Turns a deep-scan result into a catalog_tracks update without overwriting
 * anything the artist or the file tags supplied:
 *
 *   - bpm / musical_key / duration_seconds fill only empty columns.
 *   - title changes only when the stored title is a working filename and the
 *     scan found a container title tag or a clear sung hook (the old title is
 *     kept in metadata.title_previous, and the source is recorded).
 *   - lyrics fill only an empty lyrics field; edited lyrics are never replaced.
 *   - genre / moods / themes stay suggestions in audio_features.
 *
 * Pure: no I/O, so the rules are unit-tested.
 */
import type { DeepScanResult } from "./deep-scan";

export interface TrackForScan {
  title: string | null;
  lyrics: string | null;
  bpm: number | null;
  musical_key: string | null;
  duration_seconds: number | null;
  audio_features: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
}

export interface ScanApplied {
  title: boolean;
  lyrics: boolean;
  bpm: boolean;
  musicalKey: boolean;
  duration: boolean;
  notes: string[];
}

export const MAX_LYRICS_CHARS = 10000;

export function titleSourceOf(track: TrackForScan): string | null {
  const ex = (track.metadata?.extraction as { sources?: Record<string, string> } | undefined)?.sources;
  return ex?.title ?? null;
}

export function buildDeepScanUpdate(
  track: TrackForScan,
  scan: DeepScanResult,
  opts: { applyTitle?: boolean; lyricsFile?: { file_id: string; download_url: string; file_name: string } | null } = {},
): { updates: Record<string, unknown>; applied: ScanApplied } {
  const updates: Record<string, unknown> = {};
  const applied: ScanApplied = { title: false, lyrics: false, bpm: false, musicalKey: false, duration: false, notes: [] };
  const metadata: Record<string, any> = { ...(track.metadata ?? {}) };
  const extraction: Record<string, any> = { ...(metadata.extraction ?? {}) };
  const sources: Record<string, string> = { ...(extraction.sources ?? {}) };

  const a = scan.analysis;
  if (!track.bpm && a?.feltBpm && a.feltBpm >= 30 && a.feltBpm <= 300) {
    updates.bpm = a.feltBpm;
    sources.bpm = "analysis";
    applied.bpm = true;
  }
  if (!track.musical_key && a?.key && a.mode && (a.keyConfidence ?? 0) >= 0.6) {
    updates.musical_key = `${a.key} ${a.mode}`;
    sources.musicalKey = "analysis";
    applied.musicalKey = true;
  }
  if (!track.duration_seconds && scan.media?.durationSeconds) {
    updates.duration_seconds = scan.media.durationSeconds;
    sources.durationSeconds = "container";
    applied.duration = true;
  }

  if (opts.applyTitle !== false && scan.title.shouldReplace && scan.title.suggested) {
    updates.title = scan.title.suggested.slice(0, 200);
    metadata.title_previous = track.title;
    sources.title = scan.title.suggestedSource === "container-tag" ? "tag" : "transcript";
    applied.title = true;
    applied.notes.push(scan.title.reason);
  } else if (scan.title.suggested && scan.title.suggested !== track.title) {
    applied.notes.push(scan.title.reason);
  }

  if (scan.lyrics.status === "transcribed" && scan.lyrics.text) {
    if (!track.lyrics?.trim()) {
      updates.lyrics = scan.lyrics.text.slice(0, MAX_LYRICS_CHARS);
      sources.lyrics = "transcript";
      metadata.lyrics_review = "needs_artist_review";
      applied.lyrics = true;
    } else {
      applied.notes.push("Kept your saved lyrics; the new transcription is in the scan for comparison.");
    }
  }

  if (scan.lyrics.explicit) metadata.explicit_suggestion = { explicit: scan.lyrics.explicit.explicit, words: scan.lyrics.explicit.words, source: "transcript" };
  if (scan.lyrics.language) metadata.lyrics_language = { code: scan.lyrics.language, name: scan.lyrics.languageName, source: "transcript" };
  if (scan.media?.hasVideo && scan.media.video) metadata.video = { ...scan.media.video, source: "container" };
  if (opts.lyricsFile) metadata.lyrics_file = opts.lyricsFile;

  extraction.sources = sources;
  extraction.deep_scan_at = scan.scannedAt;
  metadata.extraction = extraction;
  updates.metadata = metadata;
  updates.audio_features = { ...(track.audio_features ?? {}), deep_scan: scan };
  return { updates, applied };
}
