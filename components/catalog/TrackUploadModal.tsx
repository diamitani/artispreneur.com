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
} from "@phosphor-icons/react";
import { CatalogTrack, StorageQuota } from "./types";
import { parseFilenameHeuristics } from "@/lib/catana/audio-parser";

interface TrackUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadSuccess: (track: CatalogTrack, storage: StorageQuota) => void;
  storageQuota: StorageQuota | null;
}

type UploadStep = "idle" | "uploading_storage" | "extracting_audio" | "evaluating_ai" | "persisting" | "success" | "error";

export default function TrackUploadModal({
  isOpen,
  onClose,
  onUploadSuccess,
  storageQuota,
}: TrackUploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [status, setStatus] = useState<"draft" | "unreleased" | "released">("unreleased");
  const [isrc, setIsrc] = useState("");
  const [step, setStep] = useState<UploadStep>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadedTrack, setUploadedTrack] = useState<CatalogTrack | null>(null);

  if (!isOpen) return null;

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setErrorMessage(null);

    // Heuristics from filename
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

  const handleSubmit = async (e: React.FormEvent) => {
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

    // Advance simulated stages for smooth user feedback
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

  const resetForm = () => {
    setFile(null);
    setTitle("");
    setArtist("");
    setIsrc("");
    setStatus("unreleased");
    setStep("idle");
    setErrorMessage(null);
    setUploadedTrack(null);
  };

  const renderStepIndicator = () => {
    const steps: { key: UploadStep; label: string }[] = [
      { key: "uploading_storage", label: "1. Storing audio in Supabase vault" },
      { key: "extracting_audio", label: "2. Extracting audio metadata & tags" },
      { key: "evaluating_ai", label: "3. Running TypeSafe AI rights & sync audit" },
      { key: "persisting", label: "4. Saving to Catana catalogue" },
    ];

    return (
      <div className="my-6 space-y-3 rounded-ap border border-line bg-card p-5">
        <p className="font-display text-xs font-bold uppercase tracking-wider text-ink">
          Processing Track Pipeline
        </p>
        <div className="space-y-2.5">
          {steps.map((s, idx) => {
            let stateClass = "text-ink-faint";
            if (s.key === step) {
              stateClass = "text-brand font-semibold animate-pulse";
            } else if (
              (step === "extracting_audio" && idx < 1) ||
              (step === "evaluating_ai" && idx < 2) ||
              (step === "persisting" && idx < 3) ||
              step === "success"
            ) {
              stateClass = "text-green-600 font-medium";
            }

            return (
              <div key={s.key} className={`flex items-center gap-2 text-xs ${stateClass}`}>
                {step === s.key ? (
                  <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand border-t-transparent" />
                ) : (
                  <Disc className="h-3.5 w-3.5" weight="duotone" />
                )}
                <span>{s.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-ap border border-line bg-elevated p-6 shadow-2xl">
        <button
          onClick={() => {
            resetForm();
            onClose();
          }}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-ink-faint hover:bg-muted hover:text-ink transition"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand/10 text-brand">
            <UploadSimple className="h-5 w-5" weight="bold" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Upload Master Audio</h2>
            <p className="text-xs text-ink-soft">
              Catana will upload to your Supabase vault and extract metadata automatically.
            </p>
          </div>
        </div>

        {step === "success" && uploadedTrack ? (
          <div className="mt-6 space-y-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-950 dark:text-green-400">
              <CheckCircle className="h-8 w-8" weight="fill" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-ink">
                Track Successfully Extracted & Stored
              </h3>
              <p className="mt-1 text-xs text-ink-soft">
                &ldquo;{uploadedTrack.title}&rdquo; is now registered in your Catana catalogue.
              </p>
            </div>

            {/* Extracted pills summary */}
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
                Upload Another Track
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
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {/* Dropzone */}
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
                accept="audio/mp3,audio/wav,audio/flac,audio/aiff,audio/x-m4a,audio/*,.wav,.mp3,.flac,.aiff,.m4a"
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
                    {(file.size / (1024 * 1024)).toFixed(2)} MB • Click or drop to replace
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
                    WAV, MP3, FLAC, AIFF up to 150 MB (Supported by 5GB free vault)
                  </p>
                </div>
              )}
            </div>

            {/* Track Info Inputs */}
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

            {/* Quota space notice */}
            {storageQuota && (
              <div className="flex items-center justify-between rounded-ap bg-muted/60 px-3.5 py-2 text-[11px] text-ink-soft">
                <span>Account Storage: {storageQuota.formattedUsed} used of {storageQuota.formattedLimit}</span>
                <span className="font-semibold text-brand">{storageQuota.formattedRemaining} Free</span>
              </div>
            )}

            {/* Processing Steps */}
            {step !== "idle" && step !== "error" && renderStepIndicator()}

            {/* Error Message */}
            {errorMessage && (
              <div className="flex items-center gap-2 rounded-ap border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
                <WarningCircle className="h-4 w-4 shrink-0" weight="fill" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3">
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
        )}
      </div>
    </div>
  );
}
