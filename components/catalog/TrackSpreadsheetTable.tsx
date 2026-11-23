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
  FileText,
  ShieldCheck,
  WarningCircle,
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

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatDuration = (seconds?: number | null) => {
    if (!seconds) return "--:--";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const formatFrequency = (sampleRate?: number | null) => {
    if (!sampleRate) return "Unknown";
    return `${(sampleRate / 1000).toFixed(1)} kHz`;
  };

  const STATUS_STYLES = {
    draft: "bg-muted text-ink-soft",
    unreleased: "bg-brand/10 text-brand",
    released: "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",
  };

  return (
    <div className="overflow-x-auto rounded-ap border border-line bg-elevated shadow-ap">
      <table className="w-full min-w-[1100px] border-collapse text-left text-xs font-sans">
        <thead>
          <tr className="border-b border-line bg-card/60 text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
            <th className="w-12 px-3 py-3 text-center">Play</th>
            <th className="px-4 py-3">Song Details (Title & Artist)</th>
            <th className="px-4 py-3">ISRC / UPC</th>
            <th className="px-3 py-3">Genre / Style</th>
            <th className="px-3 py-3">BPM / Key / Freq</th>
            <th className="px-3 py-3">Length</th>
            <th className="px-3 py-3">Publishing %</th>
            <th className="px-3 py-3">Masters %</th>
            <th className="px-3 py-3">Agreements</th>
            <th className="px-3 py-3">Sync Status</th>
            <th className="px-3 py-3">Status</th>
            <th className="w-28 px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/60">
          {tracks.map((t) => {
            const isThisTrackPlaying = isPlaying && currentTrackId === t.id;
            const meta = (t.metadata as Record<string, any>) || {};
            const pubSplits = meta.publishing_splits || [];
            const masterSplits = meta.master_splits || [];
            const agreements = meta.agreements || [];

            // Calculate totals
            const pubTotal = pubSplits.reduce(
              (acc: number, p: any) => acc + (p.total_composition_share_percent || 0),
              0
            ) || (meta.splits?.reduce((acc: number, s: any) => acc + (s.publishing || 0), 0) ?? 0);

            const masterTotal = masterSplits.reduce(
              (acc: number, m: any) => acc + (m.ownership_percent || 0),
              0
            ) || (meta.splits?.reduce((acc: number, s: any) => acc + (s.master || 0), 0) ?? 0);

            const isPub100 = Math.abs(pubTotal - 100) < 0.01;
            const isMaster100 = Math.abs(masterTotal - 100) < 0.01;

            const features = meta.features
              ? Array.isArray(meta.features)
                ? meta.features.join(", ")
                : meta.features
              : "";
            const producers = meta.producers
              ? Array.isArray(meta.producers)
                ? meta.producers.join(", ")
                : meta.producers
              : "";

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
                    disabled={!t.audio_file_url}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition shadow-sm ${
                      isThisTrackPlaying
                        ? "bg-brand text-white shadow-brand/30 animate-pulse"
                        : "bg-card border border-line text-ink hover:border-brand hover:text-brand"
                    }`}
                    title={!t.audio_file_url ? "No audio uploaded" : isThisTrackPlaying ? "Pause" : "Play"}
                  >
                    {isThisTrackPlaying ? (
                      <Pause className="h-3.5 w-3.5" weight="fill" />
                    ) : (
                      <Play className="h-3.5 w-3.5 ml-0.5" weight="fill" />
                    )}
                  </button>
                </td>

                {/* Song Details */}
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
                      <p className="text-[11px] text-ink-soft truncate max-w-[220px]">
                        {meta.artist || "Unknown"}
                        {features && <span className="text-ink-faint"> feat. {features}</span>}
                        {producers && <span className="text-ink-faint"> (Prod. {producers})</span>}
                      </p>
                    </div>
                  </div>
                </td>

                {/* ISRC / UPC */}
                <td className="px-4 py-3 font-mono text-[11px] text-ink-soft">
                  <div className="space-y-0.5">
                    {t.isrc ? (
                      <div className="flex items-center gap-1">
                        <span>{t.isrc}</span>
                        <button
                          onClick={() => copyText(t.id + "-isrc", t.isrc!)}
                          className="text-ink-faint hover:text-ink transition"
                          title="Copy ISRC"
                        >
                          {copiedId === t.id + "-isrc" ? (
                            <CheckCircle className="h-3 w-3 text-green-600" weight="fill" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    ) : (
                      <span className="text-ink-faint italic text-[10px]">No ISRC</span>
                    )}

                    {meta.upc && (
                      <div className="text-[10px] text-ink-faint">
                        <span>UPC: {meta.upc}</span>
                      </div>
                    )}
                  </div>
                </td>

                {/* Genre / Style */}
                <td className="px-3 py-3 text-ink-soft">
                  <span className="truncate block max-w-[110px] font-medium text-ink">
                    {t.primary_genre || "Unknown"}
                  </span>
                  <span className="text-[10px] text-ink-faint block truncate max-w-[110px]">
                    {meta.style || "Unknown"}
                  </span>
                </td>

                {/* BPM / Key / Frequency */}
                <td className="px-3 py-3 font-mono text-[11px] text-ink">
                  <div>
                    {t.bpm ? `${t.bpm} BPM` : "--"}
                    {t.musical_key ? ` • ${t.musical_key}` : ""}
                  </div>
                  <div className="text-[10px] text-ink-faint">
                    {formatFrequency(meta.frequency || meta.sample_rate)}
                  </div>
                </td>

                {/* Length */}
                <td className="px-3 py-3 font-mono text-[11px] text-ink-soft">
                  {formatDuration(t.duration_seconds)}
                </td>

                {/* Publishing % */}
                <td className="px-3 py-3">
                  <span
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-mono font-semibold ${
                      isPub100
                        ? "bg-green-500/10 text-green-700 dark:text-green-400"
                        : "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                    }`}
                  >
                    {isPub100 ? (
                      <ShieldCheck className="h-3 w-3 text-green-600" />
                    ) : (
                      <WarningCircle className="h-3 w-3 text-amber-600" />
                    )}
                    <span>{pubSplits.length || meta.splits?.length ? `${pubTotal.toFixed(0)}% declared` : "Unknown"}</span>
                  </span>
                </td>

                {/* Masters % */}
                <td className="px-3 py-3">
                  <span
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-mono font-semibold ${
                      isMaster100
                        ? "bg-green-500/10 text-green-700 dark:text-green-400"
                        : "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                    }`}
                  >
                    {isMaster100 ? (
                      <ShieldCheck className="h-3 w-3 text-green-600" />
                    ) : (
                      <WarningCircle className="h-3 w-3 text-amber-600" />
                    )}
                    <span>{masterSplits.length || meta.splits?.length ? `${masterTotal.toFixed(0)}% declared` : "Unknown"}</span>
                  </span>
                </td>

                {/* Agreements */}
                <td className="px-3 py-3">
                  {agreements.length > 0 ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-brand">
                      <FileText className="h-3.5 w-3.5" />
                      <span>{agreements.length} linked</span>
                    </span>
                  ) : (
                    <span className="text-[10px] text-ink-faint">None</span>
                  )}
                </td>

                {/* Sync Status */}
                <td className="px-3 py-3">
                  {t.sync_ready ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2 py-0.5 text-[10px] font-semibold text-green-700 dark:text-green-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                      <span>Marked sync-ready</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                      <span>Rights review needed</span>
                    </span>
                  )}
                </td>

                {/* Status */}
                <td className="px-3 py-3">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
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
                      title="Edit Track & Splits"
                    >
                      <ArrowsOutSimple className="h-4 w-4" />
                    </button>

                    <a
                      href={`/api/catalog/splits/${t.id}/document`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded p-1.5 text-ink-soft hover:bg-muted hover:text-brand transition"
                      title="View Split Sheet Draft"
                    >
                      <FileText className="h-4 w-4" />
                    </a>

                    {t.audio_file_url && (<a
                      href={`/api/catalog/audio/${t.id}?stream=1`}
                      download
                      className="rounded p-1.5 text-ink-soft hover:bg-muted hover:text-ink transition"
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
