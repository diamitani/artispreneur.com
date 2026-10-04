"use client";

import React, { useState, useRef } from "react";
import {
  UploadSimple,
  X,
  FileAudio,
  CheckCircle,
  WarningCircle,
  Sparkle,
  Disc,
  Waveform,
  Link as LinkIcon,
  Globe,
} from "@phosphor-icons/react";
import { CatalogTrack, StorageQuota } from "./types";
import { parseFilenameHeuristics } from "@/lib/catana/audio-parser";
import { identifyDspPlatform } from "@/lib/catana/dsp-platform";

interface TrackUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadSuccess: (track: CatalogTrack, storage: StorageQuota) => void;
  storageQuota: StorageQuota | null;
}

type UploadStep =
  | "idle"
  | "uploading_storage"
  | "extracting_audio"
  | "evaluating_ai"
  | "persisting"
  | "fetching_dsp"
  | "success"
  | "error";

export default function TrackUploadModal({
  isOpen,
  onClose,
  onUploadSuccess,
  storageQuota,
}: TrackUploadModalProps) {
  const [tab, setTab] = useState<"file" | "url" | "dsp">("file");

  // File Upload State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState("");
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [status, setStatus] = useState<"draft" | "unreleased" | "released">("unreleased");
  const [isrc, setIsrc] = useState("");
  const [step, setStep] = useState<UploadStep>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadedTrack, setUploadedTrack] = useState<CatalogTrack | null>(null);

  // DSP Link State
  const [dspUrl, setDspUrl] = useState("");
  const [detectedPlatform, setDetectedPlatform] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setErrorMessage(null);

    const heuristics = parseFilenameHeuristics(selectedFile.name);
    if (!title && heuristics.title) setTitle(heuristics.title);
    if (!artist && heuristics.artist) setArtist(heuristics.artist);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleDspUrlChange = (val: string) => {
    setDspUrl(val);
    setErrorMessage(null);
    if (val.trim().length > 5) {
      const p = identifyDspPlatform(val.trim());
      setDetectedPlatform(p !== "other" ? p : "streaming link");
    } else {
      setDetectedPlatform(null);
    }
  };

  // Submit File Upload
  const handleFileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setErrorMessage("Please select an audio file to upload.");
      return;
    }

    if (storageQuota && file.size > storageQuota.remainingBytes) {
      setErrorMessage(
        `File is ${(file.size / (1024 * 1024)).toFixed(1)} MB, but you only have ${storageQuota.formattedRemaining} remaining in your free tier storage.`
      );
      return;
    }

    setErrorMessage(null);
    setStep("uploading_storage");

    const formData = new FormData();
    formData.append("file", file);
    if (title.trim()) formData.append("title", title.trim());
    if (artist.trim()) formData.append("artist", artist.trim());
    formData.append("status", status);
    if (isrc.trim()) formData.append("isrc", isrc.trim());

    const t1 = setTimeout(() => setStep("extracting_audio"), 900);
    const t2 = setTimeout(() => setStep("evaluating_ai"), 1800);
    const t3 = setTimeout(() => setStep("persisting"), 2700);

    try {
      const response = await fetch("/api/catalog/upload", {
        method: "POST",
        body: formData,
      });

      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Upload failed");
      }

      setUploadedTrack(data.track);
      setStep("success");
      onUploadSuccess(data.track, data.storage);
    } catch (err) {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      setStep("error");
      setErrorMessage(err instanceof Error ? err.message : "Upload and extraction failed.");
    }
  };

  // Submit DSP Link Import
  const handleDspSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dspUrl.trim()) {
      setErrorMessage("Please enter a SoundCloud, YouTube, or Spotify URL.");
      return;
    }

    setErrorMessage(null);
    setStep("fetching_dsp");

    try {
      const response = await fetch("/api/catalog/import-dsp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: dspUrl.trim(), status: "released" }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to import from link.");
      }

      setUploadedTrack(data.track);
      setStep("success");
      // Storage quota is unaffected by remote DSP link
      if (storageQuota) {
        onUploadSuccess(data.track, storageQuota);
      }
    } catch (err) {
      setStep("error");
      setErrorMessage(err instanceof Error ? err.message : "Could not import from link.");
    }
  };

  // Submit Audio File URL Ingestion
  const handleUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileUrl.trim()) {
      setErrorMessage("Please enter a direct audio file URL (HTTPS).");
      return;
    }

    setErrorMessage(null);
    setStep("uploading_storage");

    const t1 = setTimeout(() => setStep("extracting_audio"), 1200);
    const t2 = setTimeout(() => setStep("evaluating_ai"), 2400);

    try {
      const response = await fetch("/api/catalog/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          file_url: fileUrl.trim(),
          song_context: {
            recording_title: title.trim() || undefined,
            primary_artist: artist.trim() || undefined,
            isrc: isrc.trim() || undefined,
          },
        }),
      });

      clearTimeout(t1);
      clearTimeout(t2);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Ingestion from URL failed.");
      }

      setUploadedTrack(data.track);
      setStep("success");
      if (storageQuota) {
        onUploadSuccess(data.track, storageQuota);
      }
    } catch (err) {
      clearTimeout(t1);
      clearTimeout(t2);
      setStep("error");
      setErrorMessage(err instanceof Error ? err.message : "Could not ingest file from URL.");
    }
  };

  const resetForm = () => {
    setFile(null);
    setFileUrl("");
    setTitle("");
    setArtist("");
    setIsrc("");
    setStatus("unreleased");
    setDspUrl("");
    setDetectedPlatform(null);
    setStep("idle");
    setErrorMessage(null);
    setUploadedTrack(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-ap border border-line bg-elevated p-6 shadow-2xl">
        <button
          onClick={() => {
            resetForm();
            onClose();
          }}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-ink-faint hover:bg-muted hover:text-ink transition"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand/10 text-brand">
            <UploadSimple className="h-5 w-5" weight="bold" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Add Track to Catalogue</h2>
            <p className="text-xs text-ink-soft">
              Upload audio masters to your Supabase vault or ingest directly by URL or DSP link.
            </p>
          </div>
        </div>

        {/* Mode Switcher Tabs */}
        {step !== "success" && (
          <div className="mt-5 flex rounded-ap border border-line bg-card p-1 text-xs">
            <button
              onClick={() => {
                setTab("file");
                setErrorMessage(null);
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded py-2 font-semibold transition ${
                tab === "file" ? "bg-brand text-white shadow-sm" : "text-ink-soft hover:text-ink"
              }`}
            >
              <FileAudio className="h-3.5 w-3.5" />
              <span>File Upload</span>
            </button>
            <button
              onClick={() => {
                setTab("url");
                setErrorMessage(null);
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded py-2 font-semibold transition ${
                tab === "url" ? "bg-brand text-white shadow-sm" : "text-ink-soft hover:text-ink"
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              <span>File URL (Ingest)</span>
            </button>
            <button
              onClick={() => {
                setTab("dsp");
                setErrorMessage(null);
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded py-2 font-semibold transition ${
                tab === "dsp" ? "bg-brand text-white shadow-sm" : "text-ink-soft hover:text-ink"
              }`}
            >
              <LinkIcon className="h-3.5 w-3.5" />
              <span>DSP Link</span>
            </button>
          </div>
        )}

        {/* Success Screen */}
        {step === "success" && uploadedTrack ? (
          <div className="mt-6 space-y-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-950 dark:text-green-400">
              <CheckCircle className="h-8 w-8" weight="fill" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-ink">
                Track Successfully Registered & Enriched
              </h3>
              <p className="mt-1 text-xs text-ink-soft">
                &ldquo;{uploadedTrack.title}&rdquo; is now live in your Artispreneur catalogue.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {uploadedTrack.bpm && (
                <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-mono font-semibold text-ink">
                  {uploadedTrack.bpm} BPM
                </span>
              )}
              {uploadedTrack.musical_key && (
                <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-mono font-semibold text-ink">
                  Key: {uploadedTrack.musical_key}
                </span>
              )}
              {uploadedTrack.primary_genre && (
                <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-ink">
                  {uploadedTrack.primary_genre}
                </span>
              )}
              {uploadedTrack.completeness_score !== null && (
                <span className="rounded-full bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand">
                  {uploadedTrack.completeness_score}% Completeness
                </span>
              )}
              {uploadedTrack.sync_ready && (
                <span className="rounded-full bg-green-500/10 px-2.5 py-1 text-xs font-semibold text-green-700 dark:text-green-400">
                  Sync Ready
                </span>
              )}
            </div>

            <div className="flex justify-center gap-3 pt-4">
              <button
                onClick={resetForm}
                className="rounded-ap border border-line bg-card px-4 py-2 text-xs font-semibold text-ink transition hover:border-brand/50"
              >
                Add Another Track
              </button>
              <button
                onClick={() => {
                  resetForm();
                  onClose();
                }}
                className="rounded-ap bg-brand px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-deep"
              >
                View in Catalogue
              </button>
            </div>
          </div>
        ) : tab === "file" ? (
          /* File Upload Form */
          <form onSubmit={handleFileSubmit} className="mt-5 space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`flex flex-col items-center justify-center rounded-ap border-2 border-dashed p-6 text-center transition cursor-pointer ${
                isDragOver
                  ? "border-brand bg-brand/5"
                  : file
                  ? "border-green-500/40 bg-green-500/5"
                  : "border-line bg-card hover:border-brand/40"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.wav,.mp3,.flac,.aiff,.m4a"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileSelect(e.target.files[0]);
                  }
                }}
              />

              {file ? (
                <div className="flex flex-col items-center gap-1.5">
                  <FileAudio className="h-10 w-10 text-brand" weight="duotone" />
                  <p className="font-display text-sm font-bold text-ink">{file.name}</p>
                  <p className="text-xs text-ink-soft">
                    {(file.size / (1024 * 1024)).toFixed(2)} MB • Ready for vault upload
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
                    <Waveform className="h-6 w-6" />
                  </div>
                  <p className="font-display text-sm font-bold text-ink">
                    Drop your master audio file here
                  </p>
                  <p className="text-xs text-ink-soft">
                    WAV, MP3, FLAC, AIFF up to 150 MB (Adjusted for 5.0 GB free vault)
                  </p>
                </div>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-ink">Track Title</label>
                <input
                  type="text"
                  placeholder="e.g. Moonlight Sonata"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-ap border border-line bg-card px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink">Primary Artist / Producer</label>
                <input
                  type="text"
                  placeholder="e.g. Your Artist Name"
                  value={artist}
                  onChange={(e) => setArtist(e.target.value)}
                  className="mt-1 w-full rounded-ap border border-line bg-card px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-ink">Release Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="mt-1 w-full rounded-ap border border-line bg-card px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                >
                  <option value="unreleased">Unreleased (Master in Vault)</option>
                  <option value="released">Released (Live on DSPs)</option>
                  <option value="draft">Draft (Work in Progress)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink">ISRC Code (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. US-S1Z-24-00001"
                  value={isrc}
                  onChange={(e) => setIsrc(e.target.value)}
                  className="mt-1 w-full rounded-ap border border-line bg-card px-3 py-2 text-xs font-mono text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            {storageQuota && (
              <div className="flex items-center justify-between rounded-ap bg-muted/60 px-3.5 py-2 text-[11px] text-ink-soft">
                <span>Account Vault: {storageQuota.formattedUsed} used of {storageQuota.formattedLimit}</span>
                <span className="font-semibold text-brand">{storageQuota.formattedRemaining} Free</span>
              </div>
            )}

            {errorMessage && (
              <div className="flex items-center gap-2 rounded-ap border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
                <WarningCircle className="h-4 w-4 shrink-0" weight="fill" />
                <span>{errorMessage}</span>
              </div>
            )}

            {step !== "idle" && step !== "error" && (
              <div className="flex items-center gap-2 rounded-ap border border-line bg-card p-3 text-xs font-semibold text-brand animate-pulse">
                <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand border-t-transparent" />
                <span>
                  {step === "uploading_storage" && "Storing audio in Supabase vault..."}
                  {step === "extracting_audio" && "Extracting audio headers & tags..."}
                  {step === "evaluating_ai" && "Running TypeSafe AI rights & sync audit..."}
                  {step === "persisting" && "Saving to Artispreneur catalogue..."}
                </span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  onClose();
                }}
                disabled={step !== "idle" && step !== "error"}
                className="rounded-ap border border-line bg-card px-4 py-2 text-xs font-semibold text-ink transition hover:bg-muted disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!file || (step !== "idle" && step !== "error")}
                className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-5 py-2 text-xs font-semibold text-white shadow-ap transition hover:bg-brand-deep disabled:opacity-50"
              >
                <Sparkle className="h-3.5 w-3.5" />
                <span>Upload & Extract Metadata</span>
              </button>
            </div>
          </form>
        ) : tab === "url" ? (
          /* Audio File URL Direct Ingest Form */
          <form onSubmit={handleUrlSubmit} className="mt-5 space-y-4">
            <div className="rounded-ap border border-line bg-card p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                <Globe className="h-4 w-4 text-brand" />
                <span>Audio File URL (Direct Vault Ingestion)</span>
              </div>
              <p className="text-xs text-ink-soft">
                Enter any public HTTPS link to a master WAV, MP3, or FLAC audio file. Artispreneur downloads the stream, calculates the SHA-256 hash, parses audio headers, and stores the master safely in your vault.
              </p>

              <div>
                <label className="block text-xs font-semibold text-ink">Direct Audio File URL *</label>
                <input
                  type="url"
                  placeholder="https://storage.example.com/audio/master.wav"
                  value={fileUrl}
                  onChange={(e) => setFileUrl(e.target.value)}
                  className="mt-1 w-full rounded-ap border border-line bg-elevated px-3.5 py-2 text-xs text-ink focus:border-brand focus:outline-none font-mono"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-ink">Title (Optional override)</label>
                  <input
                    type="text"
                    placeholder="Auto-detected from tags"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="mt-1 w-full rounded-ap border border-line bg-elevated px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink">Artist (Optional override)</label>
                  <input
                    type="text"
                    placeholder="Auto-detected from tags"
                    value={artist}
                    onChange={(e) => setArtist(e.target.value)}
                    className="mt-1 w-full rounded-ap border border-line bg-elevated px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {errorMessage && (
              <div className="flex items-center gap-2 rounded-ap border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
                <WarningCircle className="h-4 w-4 shrink-0" weight="fill" />
                <span>{errorMessage}</span>
              </div>
            )}

            {step !== "idle" && step !== "error" && (
              <div className="flex items-center gap-2 rounded-ap border border-line bg-card p-3 text-xs font-semibold text-brand animate-pulse">
                <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand border-t-transparent" />
                <span>
                  {step === "uploading_storage" && "Fetching file from URL & storing in vault..."}
                  {step === "extracting_audio" && "Extracting audio headers, frequency & tags..."}
                  {step === "evaluating_ai" && "Evaluating TypeSafe AI rights & sync audit..."}
                </span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  onClose();
                }}
                disabled={step !== "idle" && step !== "error"}
                className="rounded-ap border border-line bg-card px-4 py-2 text-xs font-semibold text-ink transition hover:bg-muted disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!fileUrl.trim() || (step !== "idle" && step !== "error")}
                className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-5 py-2 text-xs font-semibold text-white shadow-ap transition hover:bg-brand-deep disabled:opacity-50"
              >
                <Sparkle className="h-3.5 w-3.5" />
                <span>Ingest & Extract Metadata</span>
              </button>
            </div>
          </form>
        ) : (
          /* DSP Link Import Form */
          <form onSubmit={handleDspSubmit} className="mt-5 space-y-4">
            <div className="rounded-ap border border-line bg-card p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                <Globe className="h-4 w-4 text-brand" />
                <span>Paste Streaming Track URL</span>
              </div>
              <p className="text-xs text-ink-soft">
                Artispreneur extracts title, artist, cover artwork, and runs TypeSafe AI PRO royalty opportunity detection via oEmbed.
              </p>

              <div className="relative">
                <input
                  type="url"
                  placeholder="https://soundcloud.com/artist/track or https://youtube.com/watch?v=..."
                  value={dspUrl}
                  onChange={(e) => handleDspUrlChange(e.target.value)}
                  className="w-full rounded-ap border border-line bg-elevated px-3.5 py-2.5 text-xs text-ink focus:border-brand focus:outline-none font-mono"
                />
              </div>

              {/* Supported Platforms Pill */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] text-ink-faint">Supported:</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                  detectedPlatform === "soundcloud" ? "bg-orange-500 text-white" : "bg-muted text-ink-soft"
                }`}>
                  SoundCloud
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                  detectedPlatform === "youtube" ? "bg-red-500 text-white" : "bg-muted text-ink-soft"
                }`}>
                  YouTube / Music
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                  detectedPlatform === "spotify" ? "bg-green-500 text-white" : "bg-muted text-ink-soft"
                }`}>
                  Spotify
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                  detectedPlatform === "apple_music" ? "bg-pink-500 text-white" : "bg-muted text-ink-soft"
                }`}>
                  Apple Music
                </span>
              </div>
            </div>

            {errorMessage && (
              <div className="flex items-center gap-2 rounded-ap border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
                <WarningCircle className="h-4 w-4 shrink-0" weight="fill" />
                <span>{errorMessage}</span>
              </div>
            )}

            {step === "fetching_dsp" && (
              <div className="flex items-center gap-2 rounded-ap border border-line bg-card p-3 text-xs font-semibold text-brand animate-pulse">
                <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand border-t-transparent" />
                <span>Connecting to streaming service & extracting metadata...</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  onClose();
                }}
                disabled={step === "fetching_dsp"}
                className="rounded-ap border border-line bg-card px-4 py-2 text-xs font-semibold text-ink transition hover:bg-muted disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!dspUrl.trim() || step === "fetching_dsp"}
                className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-5 py-2 text-xs font-semibold text-white shadow-ap transition hover:bg-brand-deep disabled:opacity-50"
              >
                <Sparkle className="h-3.5 w-3.5" />
                <span>Extract from Link</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
