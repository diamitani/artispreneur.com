"use client";

import React, { useState } from "react";
import {
  X,
  Play,
  Pause,
  DownloadSimple,
  Trash,
  CheckCircle,
  WarningCircle,
  Copy,
  Sparkle,
  HardDrives,
  Disc,
  Scales,
} from "@phosphor-icons/react";
import { CatalogTrack } from "./types";

interface TrackPageViewModalProps {
  track: CatalogTrack | null;
  isOpen: boolean;
  onClose: () => void;
  onPlayTrack?: (track: CatalogTrack) => void;
  isPlaying?: boolean;
  onDeleteTrack?: (trackId: string) => void;
}

export default function TrackPageViewModal({
  track,
  isOpen,
  onClose,
  onPlayTrack,
  isPlaying = false,
  onDeleteTrack,
}: TrackPageViewModalProps) {
  const [activeTab, setActiveTab] = useState<"metadata" | "audit" | "splits" | "storage">("metadata");
  const [copiedIsrc, setCopiedIsrc] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!isOpen || !track) return null;

  const copyIsrc = () => {
    if (track.isrc) {
      navigator.clipboard.writeText(track.isrc);
      setCopiedIsrc(true);
      setTimeout(() => setCopiedIsrc(false), 2000);
    }
  };

  const metadata = (track.metadata as Record<string, any>) || {};
  const aiEval = metadata.ai_evaluation || {};
  const splits = metadata.splits || [];

  const formatDuration = (seconds?: number | null) => {
    if (!seconds) return "--:--";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const formatFileSize = (bytes?: number | null) => {
    if (!bytes) return "0 MB";
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const completeness = track.completeness_score ?? 0;
  const completenessColor =
    completeness >= 80
      ? "text-green-600 bg-green-500/10 border-green-500/20"
      : completeness >= 50
      ? "text-brand bg-brand/10 border-brand/20"
      : "text-amber-600 bg-amber-500/10 border-amber-500/20";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fade-in">
      <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col rounded-ap border border-line bg-elevated shadow-2xl overflow-hidden">
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-line bg-card/60 px-6 py-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => onPlayTrack && onPlayTrack(track)}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-brand text-white shadow-md transition hover:bg-brand-deep"
              title={isPlaying ? "Pause Track" : "Play Track"}
            >
              {isPlaying ? (
                <Pause className="h-5 w-5" weight="fill" />
              ) : (
                <Play className="h-5 w-5 ml-0.5" weight="fill" />
              )}
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-bold text-ink sm:text-xl">
                  {track.title}
                </h2>
                {track.audio_format && (
                  <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-mono font-semibold uppercase text-ink-soft">
                    {track.audio_format}
                  </span>
                )}
              </div>
              <p className="text-xs text-ink-soft">
                {metadata.artist || "Independent Artist"} • Added {new Date(track.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={`/api/catalog/audio/${track.id}?stream=1`}
              download={`${track.title}.${track.audio_format || "mp3"}`}
              className="inline-flex items-center gap-1 rounded-ap border border-line bg-card px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:border-brand/40"
              title="Download Master Audio"
            >
              <DownloadSimple className="h-4 w-4" />
              <span className="hidden sm:inline">Download</span>
            </a>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-ink-faint hover:bg-muted hover:text-ink transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-line bg-card px-6 text-xs font-medium text-ink-soft">
          <button
            onClick={() => setActiveTab("metadata")}
            className={`flex items-center gap-1.5 border-b-2 py-3 px-3 transition ${
              activeTab === "metadata"
                ? "border-brand text-brand font-semibold"
                : "border-transparent hover:text-ink"
            }`}
          >
            <Disc className="h-4 w-4" />
            <span>Extracted Metadata</span>
          </button>
          <button
            onClick={() => setActiveTab("audit")}
            className={`flex items-center gap-1.5 border-b-2 py-3 px-3 transition ${
              activeTab === "audit"
                ? "border-brand text-brand font-semibold"
                : "border-transparent hover:text-ink"
            }`}
          >
            <Sparkle className="h-4 w-4" />
            <span>AI Rights & Sync Audit</span>
          </button>
          <button
            onClick={() => setActiveTab("splits")}
            className={`flex items-center gap-1.5 border-b-2 py-3 px-3 transition ${
              activeTab === "splits"
                ? "border-brand text-brand font-semibold"
                : "border-transparent hover:text-ink"
            }`}
          >
            <Scales className="h-4 w-4" />
            <span>Ownership & Splits</span>
          </button>
          <button
            onClick={() => setActiveTab("storage")}
            className={`flex items-center gap-1.5 border-b-2 py-3 px-3 transition ${
              activeTab === "storage"
                ? "border-brand text-brand font-semibold"
                : "border-transparent hover:text-ink"
            }`}
          >
            <HardDrives className="h-4 w-4" />
            <span>Vault Footprint</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === "metadata" && (
            <div className="space-y-5">
              {/* Quick Specs Grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-ap border border-line bg-card p-3.5">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-ink-faint">
                    Duration
                  </span>
                  <p className="mt-1 font-display text-base font-bold text-ink">
                    {formatDuration(track.duration_seconds)}
                  </p>
                </div>
                <div className="rounded-ap border border-line bg-card p-3.5">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-ink-faint">
                    Tempo / BPM
                  </span>
                  <p className="mt-1 font-display text-base font-bold text-ink">
                    {track.bpm ? `${track.bpm} BPM` : "Auto Detected"}
                  </p>
                </div>
                <div className="rounded-ap border border-line bg-card p-3.5">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-ink-faint">
                    Musical Key
                  </span>
                  <p className="mt-1 font-display text-base font-bold text-ink">
                    {track.musical_key || "Auto Detected"}
                  </p>
                </div>
                <div className="rounded-ap border border-line bg-card p-3.5">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-ink-faint">
                    Primary Genre
                  </span>
                  <p className="mt-1 font-display text-base font-bold text-ink">
                    {track.primary_genre || "Hip-Hop / Rap"}
                  </p>
                </div>
              </div>

              {/* Technical Specifications */}
              <div className="rounded-ap border border-line bg-card p-5">
                <h4 className="font-display text-xs font-bold uppercase tracking-wider text-ink">
                  Technical Audio Specifications
                </h4>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
                  <div className="flex justify-between border-b border-line/60 pb-2">
                    <span className="text-ink-soft">Audio Codec / Format:</span>
                    <span className="font-mono font-semibold uppercase text-ink">
                      {track.audio_format || "MP3"}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-line/60 pb-2">
                    <span className="text-ink-soft">File Size:</span>
                    <span className="font-mono font-semibold text-ink">
                      {formatFileSize(track.audio_file_size)}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-line/60 pb-2">
                    <span className="text-ink-soft">Sample Rate:</span>
                    <span className="font-mono font-semibold text-ink">
                      {metadata.sample_rate ? `${metadata.sample_rate / 1000} kHz` : "44.1 kHz"}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-line/60 pb-2">
                    <span className="text-ink-soft">Bit Depth:</span>
                    <span className="font-mono font-semibold text-ink">
                      {metadata.bit_depth ? `${metadata.bit_depth}-bit` : "16-bit"}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-line/60 pb-2">
                    <span className="text-ink-soft">Channels:</span>
                    <span className="font-mono font-semibold text-ink">
                      {metadata.channels === 1 ? "Mono" : "Stereo (2 Ch)"}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-line/60 pb-2">
                    <span className="text-ink-soft">Storage Vault Path:</span>
                    <span className="font-mono text-[11px] truncate max-w-[180px] text-ink-soft">
                      {track.audio_file_url || "Stored"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Industry Identifiers */}
              <div className="rounded-ap border border-line bg-card p-5">
                <h4 className="font-display text-xs font-bold uppercase tracking-wider text-ink">
                  Industry Registration & Identifiers
                </h4>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="text-ink-soft">ISRC (International Standard Recording Code):</span>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-ink">
                        {track.isrc || "No ISRC Assigned"}
                      </span>
                      {track.isrc && (
                        <button
                          onClick={copyIsrc}
                          className="text-ink-faint hover:text-brand transition"
                          title="Copy ISRC"
                        >
                          {copiedIsrc ? (
                            <CheckCircle className="h-4 w-4 text-green-600" weight="fill" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-ink-soft">Release Status:</span>
                    <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-semibold capitalize text-brand">
                      {track.status}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "audit" && (
            <div className="space-y-5">
              {/* Completeness & Sync Header */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className={`rounded-ap border p-4 ${completenessColor}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Completeness Rating
                    </span>
                    <span className="text-xl font-bold font-display">{completeness}%</span>
                  </div>
                  <p className="mt-1 text-xs opacity-90">
                    Tier: {aiEval.completeness_tier || "Standard"} • DSP & DDEX Compliance
                  </p>
                </div>

                <div
                  className={`rounded-ap border p-4 ${
                    track.sync_ready
                      ? "text-green-700 bg-green-500/10 border-green-500/20"
                      : "text-amber-700 bg-amber-500/10 border-amber-500/20"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Sync Licensing Readiness
                    </span>
                    <span className="text-xs font-bold uppercase">
                      {track.sync_ready ? "100% Pre-Cleared" : "Needs Clearance"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs opacity-90">
                    Suitability score: {Math.round((aiEval.sync_suitability ?? 0.7) * 100)}% for film, TV, and gaming placement.
                  </p>
                </div>
              </div>

              {/* Rights Opportunities & Risks */}
              <div className="rounded-ap border border-line bg-card p-5 space-y-4">
                <h4 className="font-display text-xs font-bold uppercase tracking-wider text-ink">
                  Catana AI System One Rights Analysis
                </h4>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-ap border border-line/60 bg-muted/40 p-3.5 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-ink">
                      {track.copyright_alert ? (
                        <WarningCircle className="h-4 w-4 text-amber-500" weight="fill" />
                      ) : (
                        <CheckCircle className="h-4 w-4 text-green-500" weight="fill" />
                      )}
                      <span>Copyright & Sample Risk</span>
                    </div>
                    <p className="mt-1.5 text-ink-soft">
                      {track.copyright_alert
                        ? "Potential uncleared samples or non-100% split totals detected. Execute written split sheets before releasing."
                        : "No copyright flags detected. Clean provenance chain."}
                    </p>
                  </div>

                  <div className="rounded-ap border border-line/60 bg-muted/40 p-3.5 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-ink">
                      <Sparkle className="h-4 w-4 text-brand" />
                      <span>PRO Royalty Opportunity</span>
                    </div>
                    <p className="mt-1.5 text-ink-soft">
                      {aiEval.has_pro_opportunity
                        ? "Track is eligible for uncollected performance royalties. Register with ASCAP/BMI and The MLC."
                        : "PRO opportunity monitored. Track is in draft or registered state."}
                    </p>
                  </div>
                </div>

                {/* Recommendations */}
                {aiEval.recommendations && aiEval.recommendations.length > 0 && (
                  <div className="pt-2">
                    <span className="text-[11px] font-semibold text-ink uppercase tracking-wider">
                      Recommended Next Actions
                    </span>
                    <ul className="mt-2 space-y-1.5 text-xs text-ink-soft">
                      {aiEval.recommendations.map((rec: string, i: number) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-brand">•</span>
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "splits" && (
            <div className="space-y-4">
              <div className="rounded-ap border border-line bg-card p-5">
                <div className="flex items-center justify-between pb-3 border-b border-line">
                  <div>
                    <h4 className="font-display text-xs font-bold uppercase tracking-wider text-ink">
                      Collaborator Splits & Percentages
                    </h4>
                    <p className="text-xs text-ink-soft">
                      Publishing and Master allocations must total 100% for sync placement.
                    </p>
                  </div>
                </div>

                {splits.length === 0 ? (
                  <div className="py-8 text-center text-xs text-ink-soft">
                    <p className="font-medium text-ink">No split sheets defined yet.</p>
                    <p className="mt-1 max-w-sm mx-auto">
                      Currently 100% allocated to primary artist ({metadata.artist || "Independent Artist"}).
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-line/60 text-ink-faint">
                          <th className="py-2">Collaborator</th>
                          <th className="py-2">Role</th>
                          <th className="py-2">Publishing %</th>
                          <th className="py-2">Master %</th>
                          <th className="py-2">PRO</th>
                        </tr>
                      </thead>
                      <tbody>
                        {splits.map((s: any, idx: number) => (
                          <tr key={idx} className="border-b border-line/40">
                            <td className="py-2 font-medium text-ink">{s.name}</td>
                            <td className="py-2 text-ink-soft">{s.role}</td>
                            <td className="py-2 font-mono">{s.publishing}%</td>
                            <td className="py-2 font-mono">{s.master}%</td>
                            <td className="py-2 text-ink-soft">{s.proAffiliation || "None"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "storage" && (
            <div className="space-y-4">
              <div className="rounded-ap border border-line bg-card p-5">
                <h4 className="font-display text-xs font-bold uppercase tracking-wider text-ink">
                  Supabase Vault Storage Footprint
                </h4>
                <p className="mt-1 text-xs text-ink-soft">
                  Stored securely in your private Catana audio bucket.
                </p>

                <div className="mt-4 space-y-3 text-xs">
                  <div className="flex justify-between border-b border-line/60 pb-2">
                    <span className="text-ink-soft">Asset Size:</span>
                    <span className="font-mono font-semibold text-ink">
                      {formatFileSize(track.audio_file_size)}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-line/60 pb-2">
                    <span className="text-ink-soft">Free Tier Vault Allocation:</span>
                    <span className="font-semibold text-brand">5.0 GB Master Vault</span>
                  </div>
                  <div className="flex justify-between border-b border-line/60 pb-2">
                    <span className="text-ink-soft">Storage Path:</span>
                    <span className="font-mono text-ink-soft truncate max-w-[280px]">
                      {track.audio_file_url || "vault/master"}
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line">
                  <a
                    href={`/api/catalog/audio/${track.id}?stream=1`}
                    download
                    className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-4 py-2 text-xs font-semibold text-white shadow-ap transition hover:bg-brand-deep"
                  >
                    <DownloadSimple className="h-4 w-4" />
                    <span>Download Master Audio</span>
                  </a>

                  {onDeleteTrack && (
                    <button
                      onClick={async () => {
                        if (confirm(`Are you sure you want to delete "${track.title}" from your catalog? Storage will be reclaimed.`)) {
                          setIsDeleting(true);
                          await onDeleteTrack(track.id);
                          onClose();
                        }
                      }}
                      disabled={isDeleting}
                      className="inline-flex items-center gap-1.5 rounded-ap border border-red-500/30 bg-red-500/5 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-500/10 disabled:opacity-50"
                    >
                      <Trash className="h-4 w-4" />
                      <span>{isDeleting ? "Deleting..." : "Delete Track & Free Space"}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
