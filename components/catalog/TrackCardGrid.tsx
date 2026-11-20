"use client";

import React from "react";
import {
  Play,
  Pause,
  Waveform,
  ArrowsOutSimple,
  DownloadSimple,
  Trash,
  CheckCircle,
  WarningCircle,
} from "@phosphor-icons/react";
import { CatalogTrack } from "./types";

interface TrackCardGridProps {
  tracks: CatalogTrack[];
  currentTrackId?: string | null;
  isPlaying?: boolean;
  onPlayTrack: (track: CatalogTrack) => void;
  onOpenPageView: (track: CatalogTrack) => void;
  onDeleteTrack?: (trackId: string) => void;
}

export default function TrackCardGrid({
  tracks,
  currentTrackId,
  isPlaying = false,
  onPlayTrack,
  onOpenPageView,
  onDeleteTrack,
}: TrackCardGridProps) {
  const formatDuration = (seconds?: number | null) => {
    if (!seconds) return "--:--";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const formatFileSize = (bytes?: number | null) => {
    if (!bytes) return "--";
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tracks.map((t) => {
        const isThisTrackPlaying = isPlaying && currentTrackId === t.id;
        const completeness = t.completeness_score ?? 0;
        const completenessColor =
          completeness >= 80
            ? "text-green-600 bg-green-500/10"
            : completeness >= 50
            ? "text-brand bg-brand/10"
            : "text-amber-600 bg-amber-500/10";

        return (
          <div
            key={t.id}
            className={`group relative flex flex-col justify-between rounded-ap border border-line bg-card p-5 shadow-sm transition hover:border-brand/40 hover:shadow-md ${
              currentTrackId === t.id ? "ring-2 ring-brand/30" : ""
            }`}
          >
            <div>
              {/* Card Header & Waveform Banner */}
              <div className="relative mb-3 flex h-24 w-full items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-brand/10 via-muted to-brand/5">
                {t.cover_art_url ? (
                  <img
                    src={t.cover_art_url}
                    alt={t.title}
                    className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <Waveform
                    className={`h-12 w-12 text-brand/40 transition duration-500 ${
                      isThisTrackPlaying ? "scale-110 text-brand animate-pulse" : "group-hover:scale-105"
                    }`}
                    weight="duotone"
                  />
                )}

                {/* Floating Play Button */}
                <button
                  onClick={() => onPlayTrack(t)}
                    disabled={!t.audio_file_url}
                  className={`absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-[2px] transition ${
                    isThisTrackPlaying ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                  }`}
                  title={!t.audio_file_url ? "No audio uploaded" : isThisTrackPlaying ? "Pause" : "Play Track"}
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand text-white shadow-lg transition hover:scale-105 hover:bg-brand-deep">
                    {isThisTrackPlaying ? (
                      <Pause className="h-5 w-5" weight="fill" />
                    ) : (
                      <Play className="h-5 w-5 ml-0.5" weight="fill" />
                    )}
                  </div>
                </button>

                {/* Audio Format Pill */}
                {t.audio_format && (
                  <span className="absolute top-2 right-2 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                    {t.audio_format}
                  </span>
                )}

                {/* Duration Badge */}
                <span className="absolute bottom-2 right-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-mono text-white backdrop-blur-sm">
                  {formatDuration(t.duration_seconds)}
                </span>
              </div>

              {/* Title & Artist */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h3
                    onClick={() => onOpenPageView(t)}
                    className="truncate font-display text-base font-bold text-ink cursor-pointer hover:text-brand transition"
                    title={t.title}
                  >
                    {t.title}
                  </h3>
                  <p className="truncate text-xs text-ink-soft">
                    {t.metadata?.artist || "Unknown artist"}
                  </p>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${completenessColor}`}
                >
                  {completeness}% Score
                </span>
              </div>

              {/* Badges & Pills */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {t.bpm && (
                  <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-mono font-medium text-ink">
                    {t.bpm} BPM
                  </span>
                )}
                {t.musical_key && (
                  <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-mono font-medium text-ink">
                    Key: {t.musical_key}
                  </span>
                )}
                <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-ink">
                  {t.primary_genre || "Unknown"}
                </span>
              </div>

              {/* Sync Status & ISRC */}
              <div className="mt-3.5 flex items-center justify-between border-t border-line/60 pt-3 text-[11px]">
                <div>
                  {t.sync_ready ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-green-700 dark:text-green-400">
                      <CheckCircle className="h-3.5 w-3.5" weight="fill" />
                      <span>Marked sync-ready</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                      <WarningCircle className="h-3.5 w-3.5" weight="fill" />
                      <span>Rights review needed</span>
                    </span>
                  )}
                </div>

                <span className="font-mono text-ink-faint">
                  {formatFileSize(t.audio_file_size)}
                </span>
              </div>
            </div>

            {/* Card Actions Footer */}
            <div className="mt-4 flex items-center justify-between border-t border-line/60 pt-3">
              <button
                onClick={() => onOpenPageView(t)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-deep transition"
              >
                <ArrowsOutSimple className="h-3.5 w-3.5" />
                <span>Page View</span>
              </button>

              <div className="flex items-center gap-1.5">
                {t.audio_file_url && (<a
                  href={`/api/catalog/audio/${t.id}?stream=1`}
                  download
                  className="rounded p-1 text-ink-soft hover:bg-muted hover:text-ink transition"
                  title="Download Master"
                >
                  <DownloadSimple className="h-4 w-4" />
                </a>)}

                {onDeleteTrack && (
                  <button
                    onClick={() => {
                      if (confirm(`Delete "${t.title}" from catalog?`)) {
                        onDeleteTrack(t.id);
                      }
                    }}
                    className="rounded p-1 text-ink-faint hover:bg-red-500/10 hover:text-red-600 transition"
                    title="Delete Track"
                  >
                    <Trash className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
