"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  UploadSimple,
  FileAudio,
  CheckCircle,
  WarningCircle,
  Sparkle,
  Disc,
  Waveform,
  Link as LinkIcon,
  Globe,
} from "@phosphor-icons/react";
import StorageQuotaGauge from "@/components/catalog/StorageQuotaGauge";
import { StorageQuota, CatalogTrack } from "@/components/catalog/types";
import { parseFilenameHeuristics } from "@/lib/catana/audio-parser";
import { identifyDspPlatform } from "@/lib/catana/dsp-platform";

interface DedicatedUploadClientProps {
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

export default function DedicatedUploadClient({
  storageQuota,
}: DedicatedUploadClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"file" | "dsp">("file");

  // File Upload State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [status, setStatus] = useState<"draft" | "unreleased" | "released">("unreleased");
  const [isrc, setIsrc] = useState("");
  const [step, setStep] = useState<UploadStep>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [quota, setQuota] = useState<StorageQuota | null>(storageQuota);
  const [uploadedTrack, setUploadedTrack] = useState<CatalogTrack | null>(null);

  // DSP Link State
  const [dspUrl, setDspUrl] = useState("");
  const [detectedPlatform, setDetectedPlatform] = useState<string | null>(null);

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

  const handleFileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setErrorMessage("Please select an audio file to upload.");
      return;
    }

    if (quota && file.size > quota.remainingBytes) {
      setErrorMessage(
        `File is ${(file.size / (1024 * 1024)).toFixed(1)} MB, but you only have ${quota.formattedRemaining} remaining in your free tier.`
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
      if (data.storage) setQuota(data.storage);
      setStep("success");
    } catch (err) {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      setStep("error");
      setErrorMessage(err instanceof Error ? err.message : "Upload and extraction failed.");
    }
  };

  const handleDspSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dspUrl.trim()) {
      setErrorMessage("Please enter a valid streaming link.");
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
    } catch (err) {
      setStep("error");
      setErrorMessage(err instanceof Error ? err.message : "Could not import from streaming link.");
    }
  };

  const resetForm = () => {
    setFile(null);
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
    <div className="space-y-6">
      <StorageQuotaGauge quota={quota} />

      <div className="rounded-ap border border-line bg-card p-6 shadow-sm">
        {step !== "success" && (
          <div className="mb-6 flex rounded-ap border border-line bg-elevated p-1 text-xs">
            <button
              onClick={() => {
                setTab("file");
                setErrorMessage(null);
              }}
              className={`flex flex-1 items-center justify-center gap-2 rounded py-2 font-semibold transition ${
                tab === "file" ? "bg-brand text-white shadow-sm" : "text-ink-soft hover:text-ink"
              }`}
            >
              <FileAudio className="h-4 w-4" />
              <span>Master Audio File (Vault)</span>
            </button>
            <button
              onClick={() => {
                setTab("dsp");
                setErrorMessage(null);
              }}
              className={`flex flex-1 items-center justify-center gap-2 rounded py-2 font-semibold transition ${
                tab === "dsp" ? "bg-brand text-white shadow-sm" : "text-ink-soft hover:text-ink"
              }`}
            >
              <LinkIcon className="h-4 w-4" />
              <span>SoundCloud / YouTube / Spotify</span>
            </button>
          </div>
        )}

        {step === "success" && uploadedTrack ? (
          <div className="py-6 space-y-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-950 dark:text-green-400">
              <CheckCircle className="h-8 w-8" weight="fill" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-ink">
                Track Registered & Saved to Catalogue
              </h3>
              <p className="mt-1 text-sm text-ink-soft">
                &ldquo;{uploadedTrack.title}&rdquo; is now stored and analyzed in your Artispreneur catalogue.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {uploadedTrack.bpm && (
                <span className="rounded-full bg-muted px-3 py-1 text-xs font-mono font-semibold text-ink">
                  {uploadedTrack.bpm} BPM
                </span>
              )}
              {uploadedTrack.musical_key && (
                <span className="rounded-full bg-muted px-3 py-1 text-xs font-mono font-semibold text-ink">
                  Key: {uploadedTrack.musical_key}
                </span>
              )}
              {uploadedTrack.primary_genre && (
                <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-ink">
                  {uploadedTrack.primary_genre}
                </span>
              )}
              {uploadedTrack.completeness_score !== null && (
                <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
                  {uploadedTrack.completeness_score}% Completeness
                </span>
              )}
              {uploadedTrack.sync_ready && (
                <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs font-semibold text-green-700 dark:text-green-400">
                  100% Sync Ready
                </span>
              )}
            </div>

            <div className="flex justify-center gap-3 pt-6">
              <button
                onClick={resetForm}
                className="rounded-ap border border-line bg-elevated px-4 py-2 text-xs font-semibold text-ink transition hover:border-brand/50"
              >
                Add Another Track
              </button>
              <button
                onClick={() => router.push("/app/catalog")}
                className="rounded-ap bg-brand px-5 py-2 text-xs font-semibold text-white transition hover:bg-brand-deep"
              >
                Go to Catalogue
              </button>
            </div>
          </div>
        ) : tab === "file" ? (
          <form onSubmit={handleFileSubmit} className="space-y-5">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`flex flex-col items-center justify-center rounded-ap border-2 border-dashed p-8 text-center transition cursor-pointer ${
                isDragOver
                  ? "border-brand bg-brand/5"
                  : file
                  ? "border-green-500/40 bg-green-500/5"
                  : "border-line bg-elevated hover:border-brand/40"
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
                <div className="flex flex-col items-center gap-2">
                  <FileAudio className="h-12 w-12 text-brand" weight="duotone" />
                  <p className="font-display text-base font-bold text-ink">{file.name}</p>
                  <p className="text-xs text-ink-soft">
                    {(file.size / (1024 * 1024)).toFixed(2)} MB • Ready for metadata extraction
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand/10 text-brand">
                    <Waveform className="h-7 w-7" />
                  </div>
                  <p className="font-display text-base font-bold text-ink">
                    Drop your master audio file here, or click to browse
                  </p>
                  <p className="text-xs text-ink-soft">
                    Supports WAV, MP3, FLAC, AIFF up to 150 MB (Free tier 5.0 GB vault)
                  </p>
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-ink">Track Title</label>
                <input
                  type="text"
                  placeholder="e.g. Midnight Vibes"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-ap border border-line bg-elevated px-3.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink">Primary Artist / Producer</label>
                <input
                  type="text"
                  placeholder="e.g. Your Artist Name"
                  value={artist}
                  onChange={(e) => setArtist(e.target.value)}
                  className="mt-1 w-full rounded-ap border border-line bg-elevated px-3.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-ink">Release Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="mt-1 w-full rounded-ap border border-line bg-elevated px-3.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                >
                  <option value="unreleased">Unreleased (Master in Vault)</option>
                  <option value="released">Released (Streaming Live)</option>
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
                  className="mt-1 w-full rounded-ap border border-line bg-elevated px-3.5 py-2 text-xs font-mono text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            {errorMessage && (
              <div className="flex items-center gap-2 rounded-ap border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-600 dark:text-red-400">
                <WarningCircle className="h-4 w-4 shrink-0" weight="fill" />
                <span>{errorMessage}</span>
              </div>
            )}

            {step !== "idle" && step !== "error" && (
              <div className="space-y-2 rounded-ap border border-line bg-elevated p-4 text-xs">
                <div className="flex items-center gap-2 font-semibold text-brand animate-pulse">
                  <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand border-t-transparent" />
                  <span>
                    {step === "uploading_storage" && "1/4 Storing audio master into Supabase storage..."}
                    {step === "extracting_audio" && "2/4 Extracting audio headers, duration, BPM, Key..."}
                    {step === "evaluating_ai" && "3/4 TypeSafe AI evaluating completeness & sync rights..."}
                    {step === "persisting" && "4/4 Persisting track & linking catalog assets..."}
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={!file || (step !== "idle" && step !== "error")}
                className="inline-flex items-center gap-2 rounded-ap bg-brand px-6 py-2.5 text-xs font-semibold text-white shadow-ap transition hover:bg-brand-deep disabled:opacity-50"
              >
                <Sparkle className="h-4 w-4" />
                <span>Upload & Extract Metadata</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleDspSubmit} className="space-y-5">
            <div className="rounded-ap border border-line bg-elevated p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Globe className="h-4 w-4 text-brand" />
                <span>Paste Streaming Track URL</span>
              </div>
              <p className="text-xs text-ink-soft">
                Enter any public SoundCloud, YouTube, or Spotify link. Artispreneur automatically extracts the title, artist, cover art, and checks for uncollected PRO royalties.
              </p>

              <div className="relative pt-1">
                <input
                  type="url"
                  placeholder="https://soundcloud.com/artist/track or https://youtube.com/watch?v=..."
                  value={dspUrl}
                  onChange={(e) => handleDspUrlChange(e.target.value)}
                  className="w-full rounded-ap border border-line bg-card px-4 py-3 text-xs text-ink focus:border-brand focus:outline-none font-mono"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <span className="text-[11px] text-ink-faint">Detected Platform:</span>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                  detectedPlatform === "soundcloud" ? "bg-orange-500 text-white" : "bg-muted text-ink-soft"
                }`}>
                  SoundCloud
                </span>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                  detectedPlatform === "youtube" ? "bg-red-500 text-white" : "bg-muted text-ink-soft"
                }`}>
                  YouTube / Music
                </span>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                  detectedPlatform === "spotify" ? "bg-green-500 text-white" : "bg-muted text-ink-soft"
                }`}>
                  Spotify
                </span>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                  detectedPlatform === "apple_music" ? "bg-pink-500 text-white" : "bg-muted text-ink-soft"
                }`}>
                  Apple Music
                </span>
              </div>
            </div>

            {errorMessage && (
              <div className="flex items-center gap-2 rounded-ap border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-600 dark:text-red-400">
                <WarningCircle className="h-4 w-4 shrink-0" weight="fill" />
                <span>{errorMessage}</span>
              </div>
            )}

            {step === "fetching_dsp" && (
              <div className="flex items-center gap-2 rounded-ap border border-line bg-elevated p-4 text-xs font-semibold text-brand animate-pulse">
                <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand border-t-transparent" />
                <span>Querying DSP streaming metadata & running TypeSafe AI audit...</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={!dspUrl.trim() || step === "fetching_dsp"}
                className="inline-flex items-center gap-2 rounded-ap bg-brand px-6 py-2.5 text-xs font-semibold text-white shadow-ap transition hover:bg-brand-deep disabled:opacity-50"
              >
                <Sparkle className="h-4 w-4" />
                <span>Extract from Streaming Link</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
