"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  UploadSimple,
  Table,
  SquaresFour,
  MagnifyingGlass,
  Sparkle,
  MusicNotes,
  CheckCircle,
  Funnel,
  Disc,
  DownloadSimple,
  TrendUp,
  Waveform,
} from "@phosphor-icons/react";
import { requestDeepScan, storedDeepScan } from "@/lib/catana/client-deep-scan";
import { CatalogTrack, StorageQuota } from "./types";
import { estimateTrackValuation } from "@/lib/catana/export-spreadsheet";
import StorageQuotaGauge from "./StorageQuotaGauge";
import TrackSpreadsheetTable from "./TrackSpreadsheetTable";
import TrackCardGrid from "./TrackCardGrid";
import TrackUploadModal from "./TrackUploadModal";
import TrackPageViewModal from "./TrackPageViewModal";
import AudioPlayerBar from "./AudioPlayerBar";

interface CatalogClientProps {
  initialTracks: CatalogTrack[];
  initialQuota: StorageQuota | null;
}

export default function CatalogClient({
  initialTracks,
  initialQuota,
}: CatalogClientProps) {
  const [tracks, setTracks] = useState<CatalogTrack[]>(initialTracks);
  const [quota, setQuota] = useState<StorageQuota | null>(initialQuota);
  const [viewMode, setViewMode] = useState<"spreadsheet" | "cards">("spreadsheet");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [syncOnlyFilter, setSyncOnlyFilter] = useState(false);

  // Audio Playback State
  const [playingTrack, setPlayingTrack] = useState<CatalogTrack | null>(null);

  // Modals
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [pageViewTrack, setPageViewTrack] = useState<CatalogTrack | null>(null);

  const handlePlayTrack = (track: CatalogTrack) => {
    if (!track.audio_file_url) return;
    if (playingTrack?.id === track.id) {
      setPlayingTrack(null);
    } else {
      setPlayingTrack(track);
    }
  };

  const handleUploadSuccess = (newTrack: CatalogTrack, updatedQuota: StorageQuota) => {
    setTracks((prev) => [newTrack, ...prev.filter((track) => track.id !== newTrack.id)]);
    setQuota(updatedQuota);
  };

  // Streaming-link imports can add or update many tracks at once: reload the list.
  const reloadCatalog = async () => {
    try {
      const res = await fetch("/api/catalog", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.tracks)) setTracks(data.tracks);
      if (data.storageQuota) setQuota(data.storageQuota);
    } catch { /* the list stays as it was; the success message links to the catalog */ }
  };

  // Bulk deep scan: one track at a time (each reads the whole file and may
  // transcribe lyrics), only tracks with a file that have not been scanned.
  const [bulkScan, setBulkScan] = useState<{ running: boolean; done: number; total: number; failed: string[]; current?: string } | null>(null);
  const unscanned = useMemo(() => tracks.filter((t) => t.audio_file_url && !storedDeepScan(t)), [tracks]);
  const runBulkScan = async () => {
    const queue = [...unscanned];
    if (!queue.length) return;
    const failed: string[] = [];
    setBulkScan({ running: true, done: 0, total: queue.length, failed });
    for (let i = 0; i < queue.length; i++) {
      const t = queue[i];
      setBulkScan({ running: true, done: i, total: queue.length, failed: [...failed], current: t.title });
      let attempt = 0;
      for (;;) {
        try {
          const res = await requestDeepScan<CatalogTrack>(t.id);
          setTracks((prev) => prev.map((x) => (x.id === res.track.id ? res.track : x)));
          break;
        } catch (err) {
          const msg = err instanceof Error ? err.message : "failed";
          // Rate limit: wait, then retry once.
          if (attempt === 0 && /too many scans/i.test(msg)) {
            attempt++;
            await new Promise((r) => setTimeout(r, 20_000));
            continue;
          }
          failed.push(`${t.title}: ${msg}`);
          break;
        }
      }
    }
    setBulkScan({ running: false, done: queue.length, total: queue.length, failed });
  };

  const [deleteError, setDeleteError] = useState<string | null>(null);
  const handleDeleteTrack = async (trackId: string) => {
    setDeleteError(null);
    try {
      const res = await fetch(`/api/catalog/${trackId}`, { method: "DELETE" });
      if (!res.ok) {
        setDeleteError("The track could not be removed. Refresh the catalog and try again.");
        return false;
      }
      const result = await res.json();
      if (result.success !== true || result.deletedId !== trackId) {
        setDeleteError("Track removal was not confirmed. Refresh the catalog before trying again.");
        return false;
      }
      if (res.ok) {
        setTracks((prev) => prev.filter((t) => t.id !== trackId));
        if (playingTrack?.id === trackId) setPlayingTrack(null);
        if (pageViewTrack?.id === trackId) setPageViewTrack(null);

        // Refresh quota
        try {
          const quotaRes = await fetch("/api/catalog");
          if (quotaRes.ok) {
            const data = await quotaRes.json();
            if (data.storageQuota) setQuota(data.storageQuota);
          }
        } catch {
          setDeleteError("The track was removed, but storage usage could not be refreshed. Reload to see the latest usage.");
        }
      }
      return true;
    } catch (err) {
      setDeleteError("Track removal was not confirmed. Check your connection and refresh before trying again.");
      console.error("Delete failed:", err);
      return false;
    }
  };

  // Filtered tracks
  const filteredTracks = useMemo(() => {
    return tracks.filter((t) => {
      // Search
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const titleMatch = t.title.toLowerCase().includes(query);
        const artistMatch = (t.metadata?.artist || "").toLowerCase().includes(query);
        const isrcMatch = (t.isrc || "").toLowerCase().includes(query);
        const genreMatch = (t.primary_genre || "").toLowerCase().includes(query);
        const keyMatch = (t.musical_key || "").toLowerCase().includes(query);
        if (!titleMatch && !artistMatch && !isrcMatch && !genreMatch && !keyMatch) {
          return false;
        }
      }

      // Status
      if (statusFilter !== "all" && t.status !== statusFilter) {
        return false;
      }

      // Sync Ready
      if (syncOnlyFilter && !t.sync_ready) {
        return false;
      }

      return true;
    });
  }, [tracks, searchQuery, statusFilter, syncOnlyFilter]);

  // Catalog stats
  const totalTracks = tracks.length;
  const syncReadyCount = tracks.filter((t) => t.sync_ready).length;
  const releasedCount = tracks.filter((t) => t.status === "released").length;

  const totalEstimatedValuation = useMemo(() => {
    return tracks.some(t => estimateTrackValuation(t).catalogueValuationUsd === null) ? null : tracks.reduce((acc, t) => acc + (estimateTrackValuation(t).catalogueValuationUsd ?? 0), 0);
  }, [tracks]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6 pb-28">
      {deleteError && <p role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-900">{deleteError}</p>}
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Your music catalog
            </h1>
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-ink-soft">
              {totalTracks} Tracks
            </span>
          </div>
          <p className="mt-1 text-sm text-ink-soft">
            Your recordings, audio and metadata in one place. Review missing details before release or registration.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <a href="/app/catalog/registration" className="inline-flex items-center gap-1.5 rounded-ap border border-line bg-white px-3 py-2 text-xs font-semibold text-ink transition hover:bg-muted">Register songs with your PRO</a>
          <a href="/app/catalog/import" className="inline-flex items-center gap-1.5 rounded-ap border border-line bg-white px-3 py-2 text-xs font-semibold text-ink transition hover:bg-muted">Import CSV</a>
          <a
            href="/api/catalog/export"
            download
            className="inline-flex items-center gap-1.5 rounded-ap border border-line bg-white px-3 py-2 text-xs font-semibold text-ink transition hover:bg-muted"
            title="Download Master Catalogue Spreadsheet (CSV)"
          >
            <DownloadSimple className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </a>

          <button
            onClick={runBulkScan}
            disabled={Boolean(bulkScan?.running) || unscanned.length === 0}
            className="inline-flex items-center gap-1.5 rounded-ap border border-line bg-white px-3 py-2 text-xs font-semibold text-ink transition hover:bg-muted disabled:opacity-50"
            title="Measure tempo, key, tuning (Hz), loudness and transcribe lyrics for every track not scanned yet"
          >
            <Waveform className="h-3.5 w-3.5 text-brand" />
            <span>
              {bulkScan?.running
                ? `Scanning ${bulkScan.done + 1}/${bulkScan.total}…`
                : unscanned.length
                ? `Deep scan ${unscanned.length} track${unscanned.length === 1 ? "" : "s"}`
                : "All tracks scanned"}
            </span>
          </button>

          <Link
            href="/app?seed=Extract%20metadata%20from%20my%20latest%20tracks%20and%20run%20a%20PRO%20royalty%20audit."
            className="inline-flex items-center gap-1.5 rounded-ap border border-line bg-white px-3 py-2 text-xs font-semibold text-ink transition hover:bg-muted"
          >
            <Sparkle className="h-3.5 w-3.5 text-brand" />
            <span>AI Catalog Agent</span>
          </Link>

          <button
            onClick={() => setIsUploadOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-3.5 py-2 text-xs font-semibold text-white shadow-ap transition hover:bg-brand-deep"
          >
            <UploadSimple className="h-4 w-4" weight="bold" />
            <span>Upload Track</span>
          </button>
        </div>
      </div>

      {bulkScan && (
        <div role="status" className="rounded-ap border border-line bg-card px-4 py-3 text-xs text-ink-soft">
          {bulkScan.running ? (
            <span>Deep scanning &ldquo;{bulkScan.current}&rdquo; ({bulkScan.done + 1} of {bulkScan.total}). Keep this page open; each track can take up to a minute.</span>
          ) : (
            <span>
              Deep scan finished: {bulkScan.total - bulkScan.failed.length} of {bulkScan.total} tracks scanned. Lyrics drafts are on each track and in your Files.
              {bulkScan.failed.length > 0 && <span className="mt-1 block text-amber-900">Not scanned: {bulkScan.failed.join(" · ")}</span>}
            </span>
          )}
        </div>
      )}

      {/* Storage Quota Gauge (5GB Free Tier Adjusted) */}
      <StorageQuotaGauge quota={quota} />

      {/* Summary KPI Badges */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-ap border border-line bg-white p-4">
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-faint">
            Total Tracks
          </span>
          <p className="mt-1 font-display text-2xl font-semibold text-ink">{totalTracks}</p>
        </div>
        <div className="rounded-ap border border-line bg-white p-4">
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-faint">
            Marked sync-ready
          </span>
          <p className="mt-1 font-display text-2xl font-semibold text-ink">
            {syncReadyCount}
          </p>
        </div>
        <div className="rounded-ap border border-line bg-white p-4">
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-faint">
            Marked released
          </span>
          <p className="mt-1 font-display text-2xl font-semibold text-ink">{releasedCount}</p>
        </div>
        <div className="rounded-ap border border-line bg-white p-4">
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-faint">
            Est. Catalogue Valuation
          </span>
          <p className="mt-1 font-display text-2xl font-semibold text-ink">
            {totalEstimatedValuation === null ? "Unknown" : `$${totalEstimatedValuation.toLocaleString()}`}
          </p>
        </div>
      </div>

      {/* Controls Bar: Search, Filters, View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-ap border border-line bg-card p-3.5">
        {/* Search */}
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <MagnifyingGlass className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <input
            type="text"
            placeholder="Search tracks by title, artist, ISRC, genre, BPM, key..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-ap border border-line bg-elevated pl-9 pr-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-ap border border-line bg-muted p-0.5 text-xs">
            <button
              onClick={() => setStatusFilter("all")}
              className={`rounded px-2.5 py-1 transition ${
                statusFilter === "all" ? "bg-white text-ink font-semibold shadow-sm" : "text-ink-soft hover:text-ink"
              }`}
            >
              All
            </button>
            <button
              onClick={() => setStatusFilter("released")}
              className={`rounded px-2.5 py-1 transition ${
                statusFilter === "released" ? "bg-white text-ink font-semibold shadow-sm" : "text-ink-soft hover:text-ink"
              }`}
            >
              Released
            </button>
            <button
              onClick={() => setStatusFilter("unreleased")}
              className={`rounded px-2.5 py-1 transition ${
                statusFilter === "unreleased" ? "bg-white text-ink font-semibold shadow-sm" : "text-ink-soft hover:text-ink"
              }`}
            >
              Unreleased
            </button>
            <button
              onClick={() => setStatusFilter("draft")}
              className={`rounded px-2.5 py-1 transition ${
                statusFilter === "draft" ? "bg-white text-ink font-semibold shadow-sm" : "text-ink-soft hover:text-ink"
              }`}
            >
              Drafts
            </button>
          </div>

          <button
            onClick={() => setSyncOnlyFilter(!syncOnlyFilter)}
            className={`inline-flex items-center gap-1.5 rounded-ap border px-2.5 py-1.5 text-xs font-medium transition ${
              syncOnlyFilter
                ? "border-green-500 bg-green-500/10 text-green-700 dark:text-green-400"
                : "border-line bg-elevated text-ink-soft hover:text-ink"
            }`}
          >
            <CheckCircle className="h-3.5 w-3.5" />
            <span>Sync-Ready Only</span>
          </button>
        </div>

        {/* View Switcher: Spreadsheet vs Grid */}
        <div className="flex items-center rounded-ap border border-line bg-muted p-0.5">
          <button
            onClick={() => setViewMode("spreadsheet")}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === "spreadsheet"
                ? "bg-white text-ink shadow-sm"
                : "text-ink-soft hover:text-ink"
            }`}
            title="Dense Spreadsheet Table View"
          >
            <Table className="h-4 w-4" />
            <span className="hidden sm:inline">Spreadsheet</span>
          </button>
          <button
            onClick={() => setViewMode("cards")}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === "cards"
                ? "bg-white text-ink shadow-sm"
                : "text-ink-soft hover:text-ink"
            }`}
            title="Card Grid Display View"
          >
            <SquaresFour className="h-4 w-4" />
            <span className="hidden sm:inline">Grid Cards</span>
          </button>
        </div>
      </div>

      {/* Main Track Display */}
      {filteredTracks.length === 0 ? (
        <div className="rounded-ap border border-dashed border-line bg-card p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
            <MusicNotes className="h-6 w-6" weight="duotone" />
          </div>
          <h3 className="mt-3 font-display text-lg font-bold text-ink">
            {tracks.length === 0 ? "No tracks in your catalogue yet" : "No matching tracks found"}
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-xs text-ink-soft">
            {tracks.length === 0
              ? "Upload your master audio files (WAV, MP3, FLAC). Artispreneur will extract all metadata, calculate completeness, and check sync readiness automatically."
              : "Try adjusting your search query or filters to find what you are looking for."}
          </p>
          {tracks.length === 0 && (
            <button
              onClick={() => setIsUploadOpen(true)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-ap bg-brand px-4 py-2 text-xs font-semibold text-white shadow-ap transition hover:bg-brand-deep"
            >
              <UploadSimple className="h-4 w-4" />
              <span>Upload First Track</span>
            </button>
          )}
        </div>
      ) : viewMode === "spreadsheet" ? (
        <TrackSpreadsheetTable
          tracks={filteredTracks}
          currentTrackId={playingTrack?.id}
          isPlaying={Boolean(playingTrack)}
          onPlayTrack={handlePlayTrack}
          onOpenPageView={(track) => setPageViewTrack(track)}
          onDeleteTrack={handleDeleteTrack}
        />
      ) : (
        <TrackCardGrid
          tracks={filteredTracks}
          currentTrackId={playingTrack?.id}
          isPlaying={Boolean(playingTrack)}
          onPlayTrack={handlePlayTrack}
          onOpenPageView={(track) => setPageViewTrack(track)}
          onDeleteTrack={handleDeleteTrack}
        />
      )}

      {/* Docked Floating Audio Player Bar */}
      <AudioPlayerBar
        track={playingTrack}
        onClose={() => setPlayingTrack(null)}
        onOpenPageView={(track) => setPageViewTrack(track)}
      />

      {/* Track Upload Modal */}
      <TrackUploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUploadSuccess={handleUploadSuccess}
        onCatalogChanged={() => void reloadCatalog()}
        storageQuota={quota}
      />

      {/* Track Page View Modal */}
      <TrackPageViewModal
        track={pageViewTrack}
        isOpen={Boolean(pageViewTrack)}
        onClose={() => setPageViewTrack(null)}
        onPlayTrack={handlePlayTrack}
        isPlaying={playingTrack?.id === pageViewTrack?.id}
        onDeleteTrack={handleDeleteTrack}
        onTrackUpdated={(updated) => {
          setTracks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
          setPageViewTrack(updated);
        }}
      />
    </div>
  );
}
