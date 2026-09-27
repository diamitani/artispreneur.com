"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowSquareOut,
  CheckCircle,
  CloudArrowUp,
  FileText,
  MusicNotes,
  SpinnerGap,
  Waveform,
  WarningCircle,
} from "@phosphor-icons/react";
import { INTAKE_FIELDS, INTAKE_LABELS, emptyIntakeAnswers, type IntakeAnswers } from "@/lib/intake";

type AssetKind = "press_kit" | "lyrics" | "release_brief" | "bio" | "reference" | "audio" | "artwork";

interface ArtistAsset {
  id: string;
  asset_kind: AssetKind;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  notes: string | null;
  created_at: string;
}

const KINDS: { value: AssetKind; label: string }[] = [
  { value: "press_kit", label: "Press kit" },
  { value: "lyrics", label: "Lyrics" },
  { value: "release_brief", label: "Release brief" },
  { value: "bio", label: "Artist bio" },
  { value: "reference", label: "Reference / notes" },
  { value: "audio", label: "Audio" },
  { value: "artwork", label: "Artwork" },
];

const FIELD_HELP: Partial<Record<keyof IntakeAnswers, string>> = {
  artistName: "The name fans, venues, and press should use.",
  primaryGoal: "What you most need the agent to help you accomplish now.",
  priorityAreas: "Comma-separate your next three priorities.",
};

function readableBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ArtistProfileClient() {
  const [profile, setProfile] = useState<IntakeAnswers>(emptyIntakeAnswers);
  const [assets, setAssets] = useState<ArtistAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [kind, setKind] = useState<AssetKind>("reference");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const profileReady = useMemo(
    () => [profile.artistName, profile.genre, profile.careerStage, profile.primaryGoal].every((value) => value.trim()),
    [profile],
  );

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [profileResponse, assetsResponse] = await Promise.all([
        fetch("/api/artist-profile"),
        fetch("/api/artist-assets"),
      ]);
      const profileData = await profileResponse.json();
      const assetsData = await assetsResponse.json();
      if (!profileResponse.ok) throw new Error(profileData.error ?? "Could not load your artist profile.");
      if (profileData.profile) {
        const next = emptyIntakeAnswers();
        for (const field of INTAKE_FIELDS) next[field] = profileData.profile[field] ?? "";
        setProfile(next);
      }
      if (assetsResponse.ok) setAssets(assetsData.assets ?? []);
      else if (assetsData.error) setNotice(assetsData.error);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load your artist profile.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/artist-profile", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(profile),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not save your artist profile.");
      setNotice("Your agent profile is saved. New chats will use these details.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save your artist profile.");
    } finally {
      setSaving(false);
    }
  };

  const upload = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!file) {
      setError("Choose a file to add to your private artist library.");
      return;
    }
    setUploading(true);
    setError("");
    setNotice("");
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("kind", kind);
      form.set("notes", notes);
      const response = await fetch("/api/artist-assets", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not upload that file.");
      setAssets((current) => [data.asset as ArtistAsset, ...current]);
      setFile(null);
      setNotes("");
      if (fileInput.current) fileInput.current.value = "";
      setNotice("Private source added. The agent can use its filename, your note, and text it can safely extract in new chats.");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Could not upload that file.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Artist intelligence</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">Give your agent the right context.</h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">
          Your saved profile and private artist materials personalize future chats. The agent treats them as artist-provided reference, cites a file when it uses one, and never sends, publishes, or files anything without your approval.
        </p>
      </header>

      {/* Public Profile & Directory Shortcut Banner */}
      <div className="mt-6 flex flex-col justify-between gap-4 rounded-ap border border-brand/30 bg-brand/5 p-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-ap">
            <Waveform className="h-6 w-6" />
          </span>
          <div>
            <h3 className="font-display text-base font-bold text-ink">Public Artist Showcase & EPK</h3>
            <p className="text-xs text-ink-soft">
              Your public-facing profile with audio player, listener growth metrics, verified badge, and booking CTAs.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/epk/profile"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-4 py-2 text-xs font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
          >
            <span>Open Live EPK</span>
            <ArrowSquareOut className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/artists"
            className="inline-flex items-center gap-1.5 rounded-ap border border-line bg-card px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-brand"
          >
            <span>Browse Directory</span>
          </Link>
        </div>
      </div>

      {error ? <p className="mt-6 rounded-ap border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p> : null}
      {notice ? <p className="mt-6 rounded-ap border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900" role="status">{notice}</p> : null}

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.75fr)]">
        <section className="rounded-ap border border-line bg-card p-5 shadow-ap sm:p-7" aria-labelledby="profile-title">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="profile-title" className="font-display text-2xl font-bold text-ink">Your artist profile</h2>
              <p className="mt-1 text-sm text-ink-soft">Required fields keep the agent grounded; add the rest when it matters.</p>
            </div>
            {profileReady ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><CheckCircle className="h-4 w-4" weight="fill" /> Ready</span> : null}
          </div>
          {loading ? <p className="mt-8 text-sm text-ink-soft">Loading your profile…</p> : (
            <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={saveProfile}>
              {INTAKE_FIELDS.map((field) => (
                <label key={field} className={field === "priorityAreas" || field === "currentTools" ? "sm:col-span-2" : ""}>
                  <span className="text-sm font-semibold text-ink">{INTAKE_LABELS[field]}{["artistName", "genre", "careerStage", "primaryGoal"].includes(field) ? " *" : ""}</span>
                  {FIELD_HELP[field] ? <span className="mt-0.5 block text-xs text-ink-faint">{FIELD_HELP[field]}</span> : null}
                  <input
                    value={profile[field]}
                    onChange={(event) => setProfile((current) => ({ ...current, [field]: event.target.value }))}
                    maxLength={240}
                    required={["artistName", "genre", "careerStage", "primaryGoal"].includes(field)}
                    className="mt-2 w-full rounded-ap border border-line bg-bg px-3 py-2.5 text-sm text-ink placeholder:text-ink-faint"
                  />
                </label>
              ))}
              <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-2">
                <button type="submit" disabled={saving} className="rounded-ap bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-deep disabled:opacity-60">
                  {saving ? "Saving profile…" : "Save artist profile"}
                </button>
                <Link href="/app" className="text-sm font-semibold text-brand hover:underline">Open personalized agent →</Link>
              </div>
            </form>
          )}
        </section>

        <section className="rounded-ap border border-line bg-card p-5 shadow-ap sm:p-7" aria-labelledby="files-title">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ap bg-brand/10 text-brand"><MusicNotes className="h-5 w-5" /></span>
            <div>
              <h2 id="files-title" className="font-display text-2xl font-bold text-ink">Private source files</h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">PDF, DOCX, text, audio, or artwork — up to 10 MB each.</p>
            </div>
          </div>
          <form className="mt-6 space-y-4" onSubmit={upload}>
            <label className="block">
              <span className="text-sm font-semibold text-ink">Material type</span>
              <select value={kind} onChange={(event) => setKind(event.target.value as AssetKind)} className="mt-2 w-full rounded-ap border border-line bg-bg px-3 py-2.5 text-sm text-ink">
                {KINDS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <label className="block rounded-ap border border-dashed border-line bg-muted/40 p-4 text-center transition hover:border-brand">
              <CloudArrowUp className="mx-auto h-6 w-6 text-brand" />
              <span className="mt-2 block text-sm font-semibold text-ink">{file ? file.name : "Choose a private artist file"}</span>
              <span className="mt-1 block text-xs text-ink-soft">TXT, MD, CSV, JSON, PDF, DOCX, MP3, WAV, FLAC, JPG, PNG, or WebP</span>
              <input ref={fileInput} type="file" className="sr-only" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-ink">What should the agent know about this file?</span>
              <textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={500} rows={3} placeholder="Example: final press bio approved May 2026; use its credits, not the old EPK." className="mt-2 w-full resize-y rounded-ap border border-line bg-bg px-3 py-2.5 text-sm text-ink placeholder:text-ink-faint" />
            </label>
            <p className="flex gap-2 text-xs leading-relaxed text-ink-faint"><WarningCircle className="mt-0.5 h-4 w-4 shrink-0 text-gold" />Do not upload SSNs, government IDs, bank logins, full tax returns, or anything you would not want an assistant to reference.</p>
            <button type="submit" disabled={uploading} className="inline-flex w-full items-center justify-center gap-2 rounded-ap bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand disabled:opacity-60">
              {uploading ? <SpinnerGap className="h-4 w-4 animate-spin" /> : <CloudArrowUp className="h-4 w-4" />}
              {uploading ? "Adding private source…" : "Add to private artist library"}
            </button>
          </form>
          <div className="mt-7 border-t border-line pt-5">
            <h3 className="text-sm font-semibold text-ink">Your library</h3>
            {assets.length === 0 ? <p className="mt-3 text-sm text-ink-soft">No private sources yet. Add an approved bio, release brief, or lyrics to make the next chat more specific.</p> : (
              <ul className="mt-3 space-y-2">
                {assets.map((asset) => <li key={asset.id} className="flex items-start gap-3 rounded-ap bg-muted/50 p-3"><FileText className="mt-0.5 h-4 w-4 shrink-0 text-brand" /><span className="min-w-0"><span className="block truncate text-sm font-semibold text-ink">{asset.file_name}</span><span className="block text-xs text-ink-soft">{KINDS.find((item) => item.value === asset.asset_kind)?.label ?? asset.asset_kind} · {readableBytes(asset.file_size_bytes)}</span>{asset.notes ? <span className="mt-1 block text-xs text-ink-faint">{asset.notes}</span> : null}</span></li>)}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
