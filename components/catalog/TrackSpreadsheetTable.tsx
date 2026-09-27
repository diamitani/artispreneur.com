"use client";

import React, { useState } from "react";
import {
  Play,
  Pause,
  Copy,
  CheckCircle,
  ArrowsOutSimple,
  DownloadSimple,
  Trash,
  Waveform,
} from "@phosphor-icons/react";
import { CatalogTrack } from "./types";

interface TrackSpreadsheetTableProps {
  tracks: CatalogTrack[];
  currentTrackId?: string | null;
  isPlaying?: boolean;
  onPlayTrack: (track: CatalogTrack) => void;
  onOpenPageView: (track: CatalogTrack) => void;
  onDeleteTrack?: (trackId: string) => void;
}

export default function TrackSpreadsheetTable({
  tracks,
  currentTrackId,
  isPlaying = false,
  onPlayTrack,
  onOpenPageView,
  onDeleteTrack,
}: TrackSpreadsheetTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyIsrc = (id: string, isrc: string) => {
    navigator.clipboard.writeText(isrc);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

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

  const STATUS_STYLES = {
    draft: "bg-muted text-ink-soft",
    unreleased: "bg-brand/10 text-brand",
    released: "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",
  };

  return (
    <div className="overflow-x-auto rounded-ap border border-line bg-elevated shadow-ap">
      <table className="w-full min-w-[950px] border-collapse text-left text-xs font-sans">
        <thead>
          <tr className="border-b border-line bg-card/60 text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
            <th className="w-12 px-3 py-3 text-center">Play</th>
            <th className="px-4 py-3">Title & Artist</th>
            <th className="px-4 py-3">ISRC</th>
            <th className="px-3 py-3">Genre</th>
            <th className="px-3 py-3">BPM / Key</th>
            <th className="px-3 py-3">Duration</th>
            <th className="px-3 py-3">Completeness</th>
            <th className="px-3 py-3">Sync Status</th>
            <th className="px-3 py-3">Size / Format</th>
            <th className="px-3 py-3">Status</th>
            <th className="w-24 px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/60">
          {tracks.map((t) => {
            const isThisTrackPlaying = isPlaying && currentTrackId === t.id;
            const completeness = t.completeness_score ?? 0;
            const completenessColor =
              completeness >= 80
                ? "bg-green-500/10 text-green-700 dark:text-green-400"
                : completeness >= 50
                ? "bg-brand/10 text-brand"
                : "bg-amber-500/10 text-amber-700 dark:text-amber-400";

            return (
              <tr
                key={t.id}
                className={`group transition hover:bg-muted/40 ${
                  currentTrackId === t.id ? "bg-brand/5" : ""
                }`}
              >
                {/* Play Button */}
                <td className="px-3 py-3 text-center">
                  <button
                    onClick={() => onPlayTrack(t)}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition shadow-sm ${
                      isThisTrackPlaying
                        ? "bg-brand text-white shadow-brand/30 animate-pulse"
                        : "bg-card border border-line text-ink hover:border-brand hover:text-brand"
                    }`}
                    title={isThisTrackPlaying ? "Pause" : "Play"}
                  >
                    {isThisTrackPlaying ? (
                      <Pause className="h-3.5 w-3.5" weight="fill" />
                    ) : (
                      <Play className="h-3.5 w-3.5 ml-0.5" weight="fill" />
                    )}
                  </button>
                </td>

                {/* Title & Artist */}
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    {t.cover_art_url && (
                      <img
                        src={t.cover_art_url}
                        alt={t.title}
                        className="h-8 w-8 shrink-0 rounded object-cover border border-line"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => onOpenPageView(t)}
                          className="font-display font-bold text-ink hover:text-brand transition text-left truncate max-w-[220px]"
                        >
                          {t.title}
                        </button>
                        {t.audio_format && (
                          <span className="rounded bg-muted px-1.5 py-0.2 text-[9px] font-mono font-semibold uppercase text-ink-soft">
                            {t.audio_format}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-ink-soft truncate max-w-[200px]">
                        {t.metadata?.artist || "Independent Artist"}
                      </p>
                    </div>
                  </div>
                </td>

                {/* ISRC */}
                <td className="px-4 py-3 font-mono text-[11px] text-ink-soft">
                  {t.isrc ? (
                    <div className="flex items-center gap-1.5">
                      <span>{t.isrc}</span>
                      <button
                        onClick={() => copyIsrc(t.id, t.isrc!)}
                        className="text-ink-faint hover:text-ink transition"
                        title="Copy ISRC"
                      >
                        {copiedId === t.id ? (
                          <CheckCircle className="h-3.5 w-3.5 text-green-600" weight="fill" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  ) : (
                    <span className="text-ink-faint italic">Pending</span>
                  )}
                </td>

                {/* Genre */}
                <td className="px-3 py-3 text-ink-soft">
                  <span className="truncate block max-w-[110px]">
                    {t.primary_genre || "Hip-Hop"}
                  </span>
                </td>

                {/* BPM / Key */}
                <td className="px-3 py-3 font-mono text-[11px] text-ink">
                  {t.bpm ? `${t.bpm} BPM` : "--"}
                  {t.musical_key ? ` • ${t.musical_key}` : ""}
                </td>

                {/* Duration */}
                <td className="px-3 py-3 font-mono text-[11px] text-ink-soft">
                  {formatDuration(t.duration_seconds)}
                </td>

                {/* Completeness Score */}
                <td className="px-3 py-3">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${completenessColor}`}
                    >
                      {completeness}%
                    </span>
                    <span className="text-[10px] text-ink-faint hidden xl:inline">
                      {t.metadata?.ai_evaluation?.completeness_tier || "Standard"}
                    </span>
                  </div>
                </td>

                {/* Sync Status */}
                <td className="px-3 py-3">
                  {t.sync_ready ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2 py-0.5 text-[10px] font-semibold text-green-700 dark:text-green-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                      <span>Pre-Cleared</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                      <span>Splits Needed</span>
                    </span>
                  )}
                </td>

                {/* Size / Format */}
                <td className="px-3 py-3 font-mono text-[11px] text-ink-soft">
                  {formatFileSize(t.audio_file_size)}
                </td>

                {/* Status */}
                <td className="px-3 py-3">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold capitalize ${
                      STATUS_STYLES[t.status] || STATUS_STYLES.draft
                    }`}
                  >
                    {t.status}
                  </span>
                </td>

                {/* Actions */}
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => onOpenPageView(t)}
                      className="rounded p-1.5 text-ink-soft hover:bg-muted hover:text-brand transition"
                      title="Open Track Page View"
                    >
                      <ArrowsOutSimple className="h-4 w-4" />
                    </button>

                    <a
                      href={`/api/catalog/audio/${t.id}?stream=1`}
                      download
                      className="rounded p-1.5 text-ink-soft hover:bg-muted hover:text-ink transition"
                      title="Download Master"
                    >
                      <DownloadSimple className="h-4 w-4" />
                    </a>

                    {onDeleteTrack && (
                      <button
                        onClick={() => {
                          if (confirm(`Delete "${t.title}" from catalog?`)) {
                            onDeleteTrack(t.id);
                          }
                        }}
                        className="rounded p-1.5 text-ink-faint hover:bg-red-500/10 hover:text-red-600 transition"
                        title="Delete Track"
                      >
                        <Trash className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
