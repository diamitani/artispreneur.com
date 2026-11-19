"use client";

import React, { useState, useEffect } from "react";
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
  FileText,
  PaperPlaneTilt,
  Plus,
  FloppyDisk,
  ShieldCheck,
  CurrencyDollar,
  TrendUp,
} from "@phosphor-icons/react";
import { CatalogTrack } from "./types";
import { estimateTrackValuation } from "@/lib/catana/export-spreadsheet";

interface TrackPageViewModalProps {
  track: CatalogTrack | null;
  isOpen: boolean;
  onClose: () => void;
  onPlayTrack?: (track: CatalogTrack) => void;
  isPlaying?: boolean;
  onDeleteTrack?: (trackId: string) => void;
  onTrackUpdated?: (updatedTrack: CatalogTrack) => void;
}

export default function TrackPageViewModal({
  track,
  isOpen,
  onClose,
  onPlayTrack,
  isPlaying = false,
  onDeleteTrack,
  onTrackUpdated,
}: TrackPageViewModalProps) {
  const [activeTab, setActiveTab] = useState<"metadata" | "splits" | "agreements" | "valuation" | "storage">("metadata");
  const [copiedIsrc, setCopiedIsrc] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Editable Song Details & Meta Data
  const metadata = (track?.metadata as Record<string, any>) || {};
  const [editTitle, setEditTitle] = useState(track?.title || "");
  const [editArtist, setEditArtist] = useState(metadata.artist || "");
  const [editFeatures, setEditFeatures] = useState(
    Array.isArray(metadata.features) ? metadata.features.join(", ") : metadata.features || ""
  );
  const [editProducers, setEditProducers] = useState(
    Array.isArray(metadata.producers) ? metadata.producers.join(", ") : metadata.producers || ""
  );
  const [editWriters, setEditWriters] = useState(
    Array.isArray(metadata.writers) ? metadata.writers.join(", ") : metadata.writers || ""
  );
  const [editCredits, setEditCredits] = useState(metadata.credits || "");
  const [editReleaseDate, setEditReleaseDate] = useState(metadata.release_date || "");
  const [editIsrc, setEditIsrc] = useState(track?.isrc || "");
  const [editUpc, setEditUpc] = useState(metadata.upc || "");
  const [editBpm, setEditBpm] = useState<number | string>(track?.bpm || "");
  const [editKey, setEditKey] = useState(track?.musical_key || "");
  const [editFrequency, setEditFrequency] = useState<number | string>(metadata.frequency ?? metadata.sample_rate ?? "");
  const [editStyle, setEditStyle] = useState(metadata.style || "");
  const [editGenre, setEditGenre] = useState(track?.primary_genre || "");
  const [editStatus, setEditStatus] = useState(track?.status || "draft");

  const [pubSplits, setPubSplits] = useState<any[]>(metadata.publishing_splits || []);
  const [masterSplits, setMasterSplits] = useState<any[]>(metadata.master_splits || []);

  // Agreements state
  const [agreements, setAgreements] = useState<any[]>(metadata.agreements || []);

  // Send Split Sheet Approval Modal State
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendSuccessMsg, setSendSuccessMsg] = useState<string | null>(null);

  // Hydrate each newly opened record. Mount-time null must not overwrite facts.
  useEffect(() => {
    if (!isOpen || !track) return;
    const m = (track.metadata as Record<string, any>) || {};
    const text = (v: unknown) => Array.isArray(v) ? v.join(", ") : typeof v === "string" ? v : "";
    setEditTitle(track.title ?? ""); setEditArtist(text(m.artist));
    setEditFeatures(text(m.features)); setEditProducers(text(m.producers));
    setEditWriters(text(m.writers)); setEditCredits(text(m.credits));
    setEditReleaseDate(text(m.release_date)); setEditIsrc(track.isrc ?? "");
    setEditUpc(text(m.upc)); setEditBpm(track.bpm ?? ""); setEditKey(track.musical_key ?? "");
    setEditFrequency(m.frequency ?? m.sample_rate ?? ""); setEditStyle(text(m.style));
    setEditGenre(track.primary_genre ?? ""); setEditStatus(track.status ?? "draft");
    setPubSplits(m.publishing_splits || []); setMasterSplits(m.master_splits || []);
    setAgreements(m.agreements || []); setSaveSuccess(false); setActiveTab("metadata");
  }, [track, isOpen]);

  if (!isOpen || !track) return null;

  const copyIsrc = () => {
    if (track.isrc) {
      navigator.clipboard.writeText(track.isrc);
      setCopiedIsrc(true);
      setTimeout(() => setCopiedIsrc(false), 2000);
    }
  };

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

  // Calculation of totals
  const pubTotal = Math.round(
    pubSplits.reduce((acc, p) => acc + (Number(p.total_composition_share_percent) || 0), 0) * 100
  ) / 100;

  const masterTotal = Math.round(
    masterSplits.reduce((acc, m) => acc + (Number(m.ownership_percent) || 0), 0) * 100
  ) / 100;

  const isPub100 = Math.abs(pubTotal - 100.0) < 0.01;
  const isMaster100 = Math.abs(masterTotal - 100.0) < 0.01;

  const valuation = estimateTrackValuation(track);

  // Save changes
  const handleSaveChanges = async () => {
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      const payload: Record<string, any> = {
        title: editTitle,
        artist: editArtist,
        features: editFeatures ? editFeatures.split(",").map((s: string) => s.trim()).filter(Boolean) : [],
        producers: editProducers ? editProducers.split(",").map((s: string) => s.trim()).filter(Boolean) : [],
        writers: editWriters ? editWriters.split(",").map((s: string) => s.trim()).filter(Boolean) : [],
        credits: editCredits,
        release_date: editReleaseDate || null,
        isrc: editIsrc || null,
        upc: editUpc || null,
        bpm: editBpm ? Number(editBpm) : null,
        musical_key: editKey || null,
        frequency: editFrequency ? Number(editFrequency) : null,
        style: editStyle,
        primary_genre: editGenre,
        status: editStatus,
        publishing_splits: pubSplits,
        master_splits: masterSplits,
        agreements,
      };

      const res = await fetch(`/api/catalog/${track.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2500);
        if (onTrackUpdated && data.track) {
          onTrackUpdated(data.track);
        }
      }
    } catch (err) {
      console.error("Save failed:", err);
    } finally {
      setIsSaving(false);
    }
  };

  // Add new publishing split row
  const addPubSplit = () => {
    setPubSplits((prev) => [
      ...prev,
      {
        contributor_name: "",
        legal_name: "",
        email: "",
        role: "Songwriter",
        writer_share_percent: 50.0,
        publisher_share_percent: 50.0,
        total_composition_share_percent: 0.0,
        pro_affiliation: "None",
        pro_cae_ipi: "",
        publisher_name: "",
        status: "draft",
      },
    ]);
  };

  // Add new master split row
  const addMasterSplit = () => {
    setMasterSplits((prev) => [
      ...prev,
      {
        contributor_name: "",
        legal_name: "",
        email: "",
        role: "Featured Artist",
        ownership_percent: 0.0,
        revenue_share_percent: 0.0,
        label_or_master_owner: "",
        recoupment_terms: "Standard",
        status: "draft",
      },
    ]);
  };

  // Add new agreement
  const addAgreement = () => {
    setAgreements((prev) => [
      ...prev,
      {
        id: `agr_${Date.now().toString().slice(-4)}`,
        agreement_type: "production",
        title: "Producer Royalty Agreement",
        parties: [editArtist, "Producer"],
        effective_date: new Date().toISOString().slice(0, 10),
        status: "signed",
        notes: "Fully executed written agreement",
      },
    ]);
  };

  // Send Split Sheet with approval
  const handleSendSplitSheet = async () => {
    setIsSending(true);
    setSendSuccessMsg(null);

    const recipients = [
      ...pubSplits
        .filter((p) => p.email && p.email.includes("@"))
        .map((p) => ({ name: p.legal_name || p.contributor_name, email: p.email, role: p.role })),
      ...masterSplits
        .filter((m) => m.email && m.email.includes("@") && !pubSplits.some((p) => p.email === m.email))
        .map((m) => ({ name: m.legal_name || m.contributor_name, email: m.email, role: m.role })),
    ];

    if (recipients.length === 0) {
      alert("Please add at least one collaborator with a valid email address to send the split sheet.");
      setIsSending(false);
      return;
    }

    try {
      const res = await fetch("/api/catalog/splits/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track_id: track.id,
          approval_confirmed: true,
          recipients,
          signature_provider: "in_app",
        }),
      });

      if (res.ok) {
        setSendSuccessMsg(`Split sheet sent to ${recipients.length} collaborator(s)!`);
        setTimeout(() => {
          setIsSendModalOpen(false);
          setSendSuccessMsg(null);
        }, 2000);
      } else {
        const err = await res.json();
        alert(err.error || "Failed to send split sheet");
      }
    } catch (err) {
      console.error(err);
      alert("Error sending split sheet");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fade-in">
      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col rounded-ap border border-line bg-elevated shadow-2xl overflow-hidden">
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-line bg-card/60 px-6 py-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => onPlayTrack && onPlayTrack(track)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white shadow-md transition hover:bg-brand-deep"
              title={isPlaying ? "Pause Track" : "Play Track"}
            >
              {isPlaying ? <Pause className="h-4 w-4" weight="fill" /> : <Play className="h-4 w-4 ml-0.5" weight="fill" />}
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-bold text-ink sm:text-lg">{track.title}</h2>
                {track.audio_format && (
                  <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-mono font-semibold uppercase text-ink-soft">
                    {track.audio_format}
                  </span>
                )}
              </div>
              <p className="text-xs text-ink-soft">
                {editArtist} • ID: <span className="font-mono">{track.id.slice(0, 8)}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSaveChanges}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-deep disabled:opacity-50"
            >
              <FloppyDisk className="h-4 w-4" />
              <span>{isSaving ? "Saving..." : saveSuccess ? "Saved!" : "Save Changes"}</span>
            </button>

            {track.audio_file_url && (<a
              href={`/api/catalog/audio/${track.id}?stream=1`}
              download={`${track.title}.${track.audio_format || "mp3"}`}
              className="inline-flex items-center gap-1 rounded-ap border border-line bg-card px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:border-brand/40"
              title="Download Master Audio"
            >
              <DownloadSimple className="h-4 w-4" />
              <span className="hidden sm:inline">Download</span>
            </a>)}

            <button aria-label="Close track editor" onClick={onClose} className="rounded p-1.5 text-ink-soft hover:bg-muted hover:text-ink transition">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-line bg-card px-6 text-xs text-ink-soft overflow-x-auto">
          <button
            onClick={() => setActiveTab("metadata")}
            className={`flex items-center gap-1.5 border-b-2 py-3 px-3 transition shrink-0 ${
              activeTab === "metadata" ? "border-brand text-brand font-semibold" : "border-transparent hover:text-ink"
            }`}
          >
            <Disc className="h-4 w-4" />
            <span>Song Details & Metadata</span>
          </button>

          <button
            onClick={() => setActiveTab("splits")}
            className={`flex items-center gap-1.5 border-b-2 py-3 px-3 transition shrink-0 ${
              activeTab === "splits" ? "border-brand text-brand font-semibold" : "border-transparent hover:text-ink"
            }`}
          >
            <Scales className="h-4 w-4" />
            <span>Ownership Splits</span>
          </button>

          <button
            onClick={() => setActiveTab("agreements")}
            className={`flex items-center gap-1.5 border-b-2 py-3 px-3 transition shrink-0 ${
              activeTab === "agreements" ? "border-brand text-brand font-semibold" : "border-transparent hover:text-ink"
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>Agreements & Contracts ({agreements.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("valuation")}
            className={`flex items-center gap-1.5 border-b-2 py-3 px-3 transition shrink-0 ${
              activeTab === "valuation" ? "border-brand text-brand font-semibold" : "border-transparent hover:text-ink"
            }`}
          >
            <CurrencyDollar className="h-4 w-4" />
            <span>Valuation & Royalties</span>
          </button>

          <button
            onClick={() => setActiveTab("storage")}
            className={`flex items-center gap-1.5 border-b-2 py-3 px-3 transition shrink-0 ${
              activeTab === "storage" ? "border-brand text-brand font-semibold" : "border-transparent hover:text-ink"
            }`}
          >
            <HardDrives className="h-4 w-4" />
            <span>Vault & Downloads</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: SONG DETAILS & METADATA */}
          {activeTab === "metadata" && (
            <div className="space-y-6">
              <div className="rounded-ap border border-line bg-card p-5 space-y-4">
                <h4 className="font-display text-xs font-bold uppercase tracking-wider text-ink">
                  Song Details (Master Catalogue Tab 3 & 4)
                </h4>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-semibold text-ink-soft">Song Title *</label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="mt-1 w-full rounded border border-line bg-elevated px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-ink-soft">Primary Artist *</label>
                    <input
                      type="text"
                      value={editArtist}
                      onChange={(e) => setEditArtist(e.target.value)}
                      className="mt-1 w-full rounded border border-line bg-elevated px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-ink-soft">Featured Artists (comma separated)</label>
                    <input
                      type="text"
                      value={editFeatures}
                      onChange={(e) => setEditFeatures(e.target.value)}
                      placeholder="e.g. Drake, Lil Wayne"
                      className="mt-1 w-full rounded border border-line bg-elevated px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-ink-soft">Producers</label>
                    <input
                      type="text"
                      value={editProducers}
                      onChange={(e) => setEditProducers(e.target.value)}
                      placeholder="e.g. Metro Boomin"
                      className="mt-1 w-full rounded border border-line bg-elevated px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-ink-soft">Songwriters</label>
                    <input
                      type="text"
                      value={editWriters}
                      onChange={(e) => setEditWriters(e.target.value)}
                      placeholder="e.g. Patrick Diamitani"
                      className="mt-1 w-full rounded border border-line bg-elevated px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-ink-soft">Release Date</label>
                    <input
                      type="date"
                      value={editReleaseDate}
                      onChange={(e) => setEditReleaseDate(e.target.value)}
                      className="mt-1 w-full rounded border border-line bg-elevated px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-ink-soft">Credits & Liner Notes</label>
                    <textarea
                      rows={2}
                      value={editCredits}
                      onChange={(e) => setEditCredits(e.target.value)}
                      placeholder="Mixing by..., Recorded at Studio X..."
                      className="mt-1 w-full rounded border border-line bg-elevated px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* TECHNICAL METADATA */}
              <div className="rounded-ap border border-line bg-card p-5 space-y-4">
                <h4 className="font-display text-xs font-bold uppercase tracking-wider text-ink">
                  Technical Audio & Industry Identifiers
                </h4>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="text-[11px] font-semibold text-ink-soft">ISRC Code</label>
                    <div className="mt-1 flex items-center gap-1">
                      <input
                        type="text"
                        value={editIsrc}
                        onChange={(e) => setEditIsrc(e.target.value.toUpperCase())}
                        placeholder="US-XXX-26-00001"
                        className="w-full rounded border border-line bg-elevated px-3 py-1.5 text-xs font-mono text-ink focus:border-brand focus:outline-none"
                      />
                      <button onClick={copyIsrc} className="rounded border border-line p-1.5 text-ink-soft hover:text-ink">
                        {copiedIsrc ? <CheckCircle className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-ink-soft">UPC / EAN</label>
                    <input
                      type="text"
                      value={editUpc}
                      onChange={(e) => setEditUpc(e.target.value)}
                      placeholder="123456789012"
                      className="mt-1 w-full rounded border border-line bg-elevated px-3 py-1.5 text-xs font-mono text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-ink-soft">Status</label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as any)}
                      className="mt-1 w-full rounded border border-line bg-elevated px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none capitalize"
                    >
                      <option value="draft">Draft</option>
                      <option value="unreleased">Unreleased</option>
                      <option value="released">Released</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-ink-soft">BPM</label>
                    <input
                      type="number"
                      value={editBpm}
                      onChange={(e) => setEditBpm(e.target.value)}
                      placeholder="128"
                      className="mt-1 w-full rounded border border-line bg-elevated px-3 py-1.5 text-xs font-mono text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-ink-soft">Musical Key</label>
                    <input
                      type="text"
                      value={editKey}
                      onChange={(e) => setEditKey(e.target.value)}
                      placeholder="C# Minor"
                      className="mt-1 w-full rounded border border-line bg-elevated px-3 py-1.5 text-xs font-mono text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-ink-soft">Frequency (Sample Rate Hz)</label>
                    <input
                      type="number"
                      value={editFrequency}
                      onChange={(e) => setEditFrequency(e.target.value)}
                      placeholder="48000"
                      className="mt-1 w-full rounded border border-line bg-elevated px-3 py-1.5 text-xs font-mono text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-ink-soft">Genre</label>
                    <input
                      type="text"
                      value={editGenre}
                      onChange={(e) => setEditGenre(e.target.value)}
                      className="mt-1 w-full rounded border border-line bg-elevated px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-ink-soft">Style / Mood</label>
                    <input
                      type="text"
                      value={editStyle}
                      onChange={(e) => setEditStyle(e.target.value)}
                      placeholder="Late-night, Melodic"
                      className="mt-1 w-full rounded border border-line bg-elevated px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-ink-soft">Duration</label>
                    <input
                      type="text"
                      disabled
                      value={formatDuration(track.duration_seconds)}
                      className="mt-1 w-full rounded border border-line bg-muted px-3 py-1.5 text-xs font-mono text-ink-soft"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: OWNERSHIP & SPLITS */}
          {activeTab === "splits" && (
            <div className="space-y-6">
              {/* PUBLISHING SPLITS (COMPOSITION) */}
              <div className="rounded-ap border border-line bg-card p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-line pb-3">
                  <div>
                    <h4 className="font-display text-xs font-bold uppercase tracking-wider text-ink">
                      1. Underlying Composition / Publishing Splits
                    </h4>
                    <p className="text-xs text-ink-soft">
                      Covers lyrics, melody, and songwriting. Declared totals must equal 100.00%. This does not verify ownership or signatures.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-mono font-bold ${
                        isPub100
                          ? "bg-green-500/10 text-green-700 dark:text-green-400"
                          : "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                      }`}
                    >
                      {isPub100 ? <CheckCircle className="h-4 w-4 text-green-600" /> : <WarningCircle className="h-4 w-4" />}
                      <span>Total: {pubTotal.toFixed(2)}%</span>
                    </span>
                    <button
                      onClick={addPubSplit}
                      className="inline-flex items-center gap-1 rounded border border-line bg-elevated px-2 py-1 text-xs text-ink hover:border-brand"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Writer</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-line/60 text-ink-faint text-[10px] uppercase">
                        <th className="py-2">Contributor</th>
                        <th className="py-2">Legal Name</th>
                        <th className="py-2">Email</th>
                        <th className="py-2">Role</th>
                        <th className="py-2">PRO</th>
                        <th className="py-2 text-right">Writer %</th>
                        <th className="py-2 text-right">Pub %</th>
                        <th className="py-2 text-right">Total %</th>
                        <th className="py-2 w-8"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/40">
                      {pubSplits.map((p, idx) => (
                        <tr key={idx}>
                          <td className="py-2 pr-2">
                            <input
                              type="text"
                              value={p.contributor_name}
                              onChange={(e) => {
                                const val = e.target.value;
                                setPubSplits((prev) => prev.map((item, i) => (i === idx ? { ...item, contributor_name: val } : item)));
                              }}
                              placeholder="Name"
                              className="w-28 rounded border border-line bg-elevated px-2 py-1 text-xs text-ink"
                            />
                          </td>
                          <td className="py-2 pr-2">
                            <input
                              type="text"
                              value={p.legal_name || ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                setPubSplits((prev) => prev.map((item, i) => (i === idx ? { ...item, legal_name: val } : item)));
                              }}
                              placeholder="Legal Name"
                              className="w-28 rounded border border-line bg-elevated px-2 py-1 text-xs text-ink"
                            />
                          </td>
                          <td className="py-2 pr-2">
                            <input
                              type="email"
                              value={p.email || ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                setPubSplits((prev) => prev.map((item, i) => (i === idx ? { ...item, email: val } : item)));
                              }}
                              placeholder="email@example.com"
                              className="w-32 rounded border border-line bg-elevated px-2 py-1 text-xs text-ink"
                            />
                          </td>
                          <td className="py-2 pr-2">
                            <select
                              value={p.role}
                              onChange={(e) => {
                                const val = e.target.value;
                                setPubSplits((prev) => prev.map((item, i) => (i === idx ? { ...item, role: val } : item)));
                              }}
                              className="rounded border border-line bg-elevated px-2 py-1 text-xs text-ink"
                            >
                              <option value="Songwriter">Songwriter</option>
                              <option value="Composer">Composer</option>
                              <option value="Lyricist">Lyricist</option>
                              <option value="Producer-Songwriter">Producer</option>
                            </select>
                          </td>
                          <td className="py-2 pr-2">
                            <input
                              type="text"
                              value={p.pro_affiliation || ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                setPubSplits((prev) => prev.map((item, i) => (i === idx ? { ...item, pro_affiliation: val } : item)));
                              }}
                              placeholder="ASCAP/BMI"
                              className="w-20 rounded border border-line bg-elevated px-2 py-1 text-xs text-ink"
                            />
                          </td>
                          <td className="py-2 pr-2 text-right">
                            <input
                              type="number"
                              value={p.writer_share_percent}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setPubSplits((prev) => prev.map((item, i) => (i === idx ? { ...item, writer_share_percent: val } : item)));
                              }}
                              className="w-16 rounded border border-line bg-elevated px-2 py-1 text-right text-xs font-mono text-ink"
                            />
                          </td>
                          <td className="py-2 pr-2 text-right">
                            <input
                              type="number"
                              value={p.publisher_share_percent}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setPubSplits((prev) => prev.map((item, i) => (i === idx ? { ...item, publisher_share_percent: val } : item)));
                              }}
                              className="w-16 rounded border border-line bg-elevated px-2 py-1 text-right text-xs font-mono text-ink"
                            />
                          </td>
                          <td className="py-2 pr-2 text-right">
                            <input
                              type="number"
                              value={p.total_composition_share_percent}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setPubSplits((prev) => prev.map((item, i) => (i === idx ? { ...item, total_composition_share_percent: val } : item)));
                              }}
                              className="w-16 rounded border border-line bg-elevated px-2 py-1 text-right text-xs font-mono font-bold text-ink"
                            />
                          </td>
                          <td className="py-2 text-right">
                            {pubSplits.length > 1 && (
                              <button
                                onClick={() => setPubSplits((prev) => prev.filter((_, i) => i !== idx))}
                                className="text-ink-faint hover:text-red-600"
                              >
                                <Trash className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* MASTER SPLITS (SOUND RECORDING) */}
              <div className="rounded-ap border border-line bg-card p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-line pb-3">
                  <div>
                    <h4 className="font-display text-xs font-bold uppercase tracking-wider text-ink">
                      2. Sound Recording / Master Ownership Splits
                    </h4>
                    <p className="text-xs text-ink-soft">
                      Covers recorded master audio and streaming revenue. Declared totals must equal 100.00%. This does not verify ownership or signatures.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-mono font-bold ${
                        isMaster100
                          ? "bg-green-500/10 text-green-700 dark:text-green-400"
                          : "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                      }`}
                    >
                      {isMaster100 ? <CheckCircle className="h-4 w-4 text-green-600" /> : <WarningCircle className="h-4 w-4" />}
                      <span>Total: {masterTotal.toFixed(2)}%</span>
                    </span>
                    <button
                      onClick={addMasterSplit}
                      className="inline-flex items-center gap-1 rounded border border-line bg-elevated px-2 py-1 text-xs text-ink hover:border-brand"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Owner</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-line/60 text-ink-faint text-[10px] uppercase">
                        <th className="py-2">Owner / Entity</th>
                        <th className="py-2">Legal Name</th>
                        <th className="py-2">Email</th>
                        <th className="py-2">Role</th>
                        <th className="py-2">Label / Master Owner</th>
                        <th className="py-2 text-right">Ownership %</th>
                        <th className="py-2 text-right">Rev Share %</th>
                        <th className="py-2 w-8"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/40">
                      {masterSplits.map((m, idx) => (
                        <tr key={idx}>
                          <td className="py-2 pr-2">
                            <input
                              type="text"
                              value={m.contributor_name}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMasterSplits((prev) => prev.map((item, i) => (i === idx ? { ...item, contributor_name: val } : item)));
                              }}
                              placeholder="Name"
                              className="w-28 rounded border border-line bg-elevated px-2 py-1 text-xs text-ink"
                            />
                          </td>
                          <td className="py-2 pr-2">
                            <input
                              type="text"
                              value={m.legal_name || ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMasterSplits((prev) => prev.map((item, i) => (i === idx ? { ...item, legal_name: val } : item)));
                              }}
                              placeholder="Legal Name"
                              className="w-28 rounded border border-line bg-elevated px-2 py-1 text-xs text-ink"
                            />
                          </td>
                          <td className="py-2 pr-2">
                            <input
                              type="email"
                              value={m.email || ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMasterSplits((prev) => prev.map((item, i) => (i === idx ? { ...item, email: val } : item)));
                              }}
                              placeholder="email@example.com"
                              className="w-32 rounded border border-line bg-elevated px-2 py-1 text-xs text-ink"
                            />
                          </td>
                          <td className="py-2 pr-2">
                            <select
                              value={m.role}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMasterSplits((prev) => prev.map((item, i) => (i === idx ? { ...item, role: val } : item)));
                              }}
                              className="rounded border border-line bg-elevated px-2 py-1 text-xs text-ink"
                            >
                              <option value="Primary Artist">Primary Artist</option>
                              <option value="Featured Artist">Featured Artist</option>
                              <option value="Producer">Producer</option>
                              <option value="Label">Label</option>
                            </select>
                          </td>
                          <td className="py-2 pr-2">
                            <input
                              type="text"
                              value={m.label_or_master_owner || ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMasterSplits((prev) => prev.map((item, i) => (i === idx ? { ...item, label_or_master_owner: val } : item)));
                              }}
                              placeholder="Independent"
                              className="w-24 rounded border border-line bg-elevated px-2 py-1 text-xs text-ink"
                            />
                          </td>
                          <td className="py-2 pr-2 text-right">
                            <input
                              type="number"
                              value={m.ownership_percent}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setMasterSplits((prev) => prev.map((item, i) => (i === idx ? { ...item, ownership_percent: val } : item)));
                              }}
                              className="w-16 rounded border border-line bg-elevated px-2 py-1 text-right text-xs font-mono font-bold text-ink"
                            />
                          </td>
                          <td className="py-2 pr-2 text-right">
                            <input
                              type="number"
                              value={m.revenue_share_percent}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setMasterSplits((prev) => prev.map((item, i) => (i === idx ? { ...item, revenue_share_percent: val } : item)));
                              }}
                              className="w-16 rounded border border-line bg-elevated px-2 py-1 text-right text-xs font-mono text-ink"
                            />
                          </td>
                          <td className="py-2 text-right">
                            {masterSplits.length > 1 && (
                              <button
                                onClick={() => setMasterSplits((prev) => prev.filter((_, i) => i !== idx))}
                                className="text-ink-faint hover:text-red-600"
                              >
                                <Trash className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* SPLIT SHEET ACTIONS */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-ap border border-line bg-muted/30 p-4">
                <div className="flex items-center gap-2">
                  <a
                    href={`/api/catalog/splits/${track.id}/document`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-ap border border-line bg-card px-3 py-2 text-xs font-semibold text-ink transition hover:border-brand"
                  >
                    <FileText className="h-4 w-4" />
                    <span>View Official Split Sheet</span>
                  </a>

                  <a
                    href={`/api/catalog/splits/${track.id}/document?download=1`}
                    className="inline-flex items-center gap-1.5 rounded-ap border border-line bg-card px-3 py-2 text-xs font-semibold text-ink transition hover:border-brand"
                  >
                    <DownloadSimple className="h-4 w-4" />
                    <span>Download Split Sheet (HTML)</span>
                  </a>
                </div>

                <button
                  onClick={() => setIsSendModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-4 py-2 text-xs font-semibold text-white shadow-ap transition hover:bg-brand-deep"
                >
                  <PaperPlaneTilt className="h-4 w-4" />
                  <span>Send Split Sheet for Signature</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: AGREEMENTS & CONTRACTS */}
          {activeTab === "agreements" && (
            <div className="space-y-4">
              <div className="rounded-ap border border-line bg-card p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-line pb-3">
                  <div>
                    <h4 className="font-display text-xs font-bold uppercase tracking-wider text-ink">
                      Associated Music Industry Agreements
                    </h4>
                    <p className="text-xs text-ink-soft">
                      Production agreements, Work-for-Hire contracts, and Songwriter agreements.
                    </p>
                  </div>
                  <button
                    onClick={addAgreement}
                    className="inline-flex items-center gap-1 rounded border border-line bg-elevated px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-brand"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Link Agreement</span>
                  </button>
                </div>

                {agreements.length === 0 ? (
                  <div className="py-8 text-center text-xs text-ink-soft">
                    <p className="font-medium text-ink">No written agreements linked yet.</p>
                    <p className="mt-1">Link producer contracts or work-for-hire releases to pre-clear sync placement.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {agreements.map((a, idx) => (
                      <div key={idx} className="flex items-center justify-between rounded border border-line/60 bg-elevated p-3 text-xs">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-ink">{a.title}</span>
                            <span className="rounded bg-muted px-1.5 py-0.5 text-[9px] uppercase font-mono text-ink-soft">
                              {a.agreement_type}
                            </span>
                          </div>
                          <p className="text-[11px] text-ink-soft mt-0.5">
                            Parties: {Array.isArray(a.parties) ? a.parties.join(", ") : a.parties} • Status: {a.status}
                          </p>
                        </div>
                        <button
                          onClick={() => setAgreements((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-ink-faint hover:text-red-600"
                        >
                          <Trash className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: VALUATION & ROYALTIES */}
          {activeTab === "valuation" && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-ap border border-brand/20 bg-brand/5 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-brand">Estimated Annual Earnings</span>
                    <CurrencyDollar className="h-5 w-5 text-brand" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-ink">
                    {valuation.estimatedAnnualRoyaltiesUsd === null ? "Unknown" : `$${valuation.estimatedAnnualRoyaltiesUsd.toLocaleString()}`}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-soft">Requires artist-reported annual royalties</p>
                </div>

                <div className="rounded-ap border border-green-500/20 bg-green-500/5 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-green-400">
                      Catalogue Valuation
                    </span>
                    <TrendUp className="h-5 w-5 text-green-600" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-ink">
                    {valuation.catalogueValuationUsd === null ? "Unknown" : `$${valuation.catalogueValuationUsd.toLocaleString()}`}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-soft">{valuation.valuationMultiple === null ? "Requires a user-supplied multiple. Not an appraisal." : `${valuation.valuationMultiple}x user-supplied illustrative multiple. Not an appraisal.`}</p>
                </div>

                <div className="rounded-ap border border-line bg-card p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-ink-soft">Sync Pre-Clearance</span>
                    {track.sync_ready ? (
                      <CheckCircle className="h-5 w-5 text-green-600" weight="fill" />
                    ) : (
                      <WarningCircle className="h-5 w-5 text-amber-600" />
                    )}
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-ink">
                    {track.sync_ready ? "Marked sync-ready" : "Action Needed"}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-soft">
                    {track.sync_ready ? "Confirm rights and signed agreements before licensing" : "Publishing splits must equal 100%"}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: VAULT FOOTPRINT & DOWNLOADS */}
          {activeTab === "storage" && (
            <div className="space-y-4">
              <div className="rounded-ap border border-line bg-card p-5">
                <h4 className="font-display text-xs font-bold uppercase tracking-wider text-ink">
                  Supabase Vault Storage Footprint
                </h4>
                <p className="mt-1 text-xs text-ink-soft">Stored securely in your private Artispreneur audio vault.</p>

                <div className="mt-4 space-y-3 text-xs">
                  <div className="flex justify-between border-b border-line/60 pb-2">
                    <span className="text-ink-soft">Asset Size:</span>
                    <span className="font-mono font-semibold text-ink">{formatFileSize(track.audio_file_size)}</span>
                  </div>
                  <div className="flex justify-between border-b border-line/60 pb-2">
                    <span className="text-ink-soft">Storage Path:</span>
                    <span className="font-mono text-ink-soft truncate max-w-[280px]">
                      {track.audio_file_url || "No audio uploaded"}
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line">
                  {track.audio_file_url && (<a
                    href={`/api/catalog/audio/${track.id}?stream=1`}
                    download
                    className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-4 py-2 text-xs font-semibold text-white shadow-ap transition hover:bg-brand-deep"
                  >
                    <DownloadSimple className="h-4 w-4" />
                    <span>Download Master Audio</span>
                  </a>)}

                  {onDeleteTrack && (
                    <button
                      onClick={async () => {
                        if (confirm(`Delete "${track.title}" from catalog? Storage will be reclaimed.`)) {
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

      {/* SEND SPLIT SHEET CONFIRMATION MODAL */}
      {isSendModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-ap border border-line bg-elevated p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-ink">Send Split Sheet for Signature</h3>
              <button onClick={() => setIsSendModalOpen(false)} className="text-ink-soft hover:text-ink">
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-ink-soft">
              This will dispatch official split-sheet review notices to your collaborators. Per Artispreneur operating principles, this requires your explicit approval.
            </p>

            <div className="rounded border border-line bg-card p-3 text-xs space-y-2">
              <span className="font-semibold text-ink">Recipients with Email:</span>
              <ul className="space-y-1 text-ink-soft">
                {[...pubSplits, ...masterSplits]
                  .filter((p) => p.email && p.email.includes("@"))
                  .map((p, i) => (
                    <li key={i} className="flex justify-between">
                      <span>{p.legal_name || p.contributor_name}</span>
                      <span className="font-mono text-ink-faint">{p.email}</span>
                    </li>
                  ))}
              </ul>
            </div>

            {sendSuccessMsg ? (
              <div className="rounded bg-green-500/10 p-3 text-center text-xs font-semibold text-green-700 dark:text-green-400">
                {sendSuccessMsg}
              </div>
            ) : (
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setIsSendModalOpen(false)}
                  className="rounded px-3 py-1.5 text-xs text-ink-soft hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSendSplitSheet}
                  disabled={isSending}
                  className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-4 py-2 text-xs font-semibold text-white shadow-ap hover:bg-brand-deep disabled:opacity-50"
                >
                  <PaperPlaneTilt className="h-4 w-4" />
                  <span>{isSending ? "Dispatching..." : "Approve & Send"}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
