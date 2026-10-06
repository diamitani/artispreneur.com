"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

interface Claim {
  id: string;
  listingName: string;
  listingSlug: string;
  email: string;
  message: string;
  createdAt: string;
}

interface ImportResult {
  dryRun?: boolean;
  valid?: number;
  created?: number;
  updated?: number;
  skippedClaimed?: number;
  errors?: string[];
  error?: string;
}

/** Operator tools for the artist directory: import a CSV of artists, review claim requests. */
export default function ArtistListingsAdmin() {
  const [csv, setCsv] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [claimsError, setClaimsError] = useState("");

  const loadClaims = useCallback(async () => {
    setClaimsError("");
    try {
      const response = await fetch("/api/admin/artist-claims");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not load claim requests.");
      setClaims(data.claims ?? []);
    } catch (error) {
      setClaimsError(error instanceof Error ? error.message : "Could not load claim requests.");
    }
  }, []);

  useEffect(() => { void loadClaims(); }, [loadClaims]);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setResult(null);
    setCsv(await file.text());
  };

  const run = async (dryRun: boolean) => {
    setBusy(true);
    setResult(null);
    try {
      const response = await fetch("/api/admin/artist-listings/import", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ csv, dryRun }),
      });
      setResult(await response.json());
    } catch {
      setResult({ error: "Something went wrong. Try again." });
    } finally {
      setBusy(false);
    }
  };

  const decide = async (id: string, approve: boolean) => {
    const response = await fetch("/api/admin/artist-claims", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, approve }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) setClaimsError(data.error ?? "Could not update that claim.");
    await loadClaims();
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link href="/admin" className="text-sm font-semibold text-brand hover:underline">← Operator console</Link>
      <h1 className="mt-3 font-display text-3xl font-bold text-ink">Artist listings</h1>

      <section className="mt-8 rounded-ap border border-line bg-card p-5 shadow-ap sm:p-7">
        <h2 className="font-display text-xl font-bold text-ink">1. Import your artist list</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Each artist becomes an <strong>unclaimed</strong> public page they can claim. Re-importing is safe — pages artists already claimed are never changed.
          Only <code>name</code> is required. Columns: name, genre, city, bio, website, instagram, tiktok, youtube, spotify, apple_music, soundcloud, email, image_url.
          The <code>email</code> column is private: if that artist signs up with the same email, their claim is approved instantly.
        </p>
        <p className="mt-2 text-sm"><a href="/templates/artist-listings-template.csv" download className="font-semibold text-brand hover:underline">Download the CSV template</a></p>

        <input type="file" accept=".csv,text/csv" onChange={(e) => void onFile(e.target.files?.[0])} className="mt-4 block text-sm" aria-label="Choose a CSV file" />
        <textarea
          value={csv}
          onChange={(e) => { setCsv(e.target.value); setResult(null); }}
          rows={8}
          placeholder="…or paste your CSV here (first row = column names)"
          className="mt-3 w-full resize-y rounded-ap border border-line bg-bg px-3 py-2.5 font-mono text-xs text-ink placeholder:text-ink-faint"
        />
        <div className="mt-3 flex flex-wrap gap-3">
          <button type="button" disabled={busy || !csv.trim()} onClick={() => void run(true)} className="rounded-ap border border-line bg-card px-4 py-2.5 text-sm font-semibold text-ink disabled:opacity-50">
            Check first
          </button>
          <button type="button" disabled={busy || !csv.trim()} onClick={() => void run(false)} className="rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            {busy ? "Working…" : "Import artists"}
          </button>
        </div>

        {result ? (
          <div className={`mt-4 rounded-ap border px-4 py-3 text-sm ${result.error ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`} role="status">
            {result.error ? <p>{result.error}</p> : result.dryRun ? (
              <p><strong>{result.valid}</strong> artists look good and are ready to import.</p>
            ) : (
              <p>Done. <strong>{result.created}</strong> added, <strong>{result.updated}</strong> refreshed, <strong>{result.skippedClaimed}</strong> skipped (already claimed). <Link href="/artists" className="font-semibold underline">See the directory →</Link></p>
            )}
            {result.errors && result.errors.length > 0 ? (
              <ul className="mt-2 list-disc pl-5 text-xs">
                {result.errors.slice(0, 20).map((line) => <li key={line}>{line}</li>)}
                {result.errors.length > 20 ? <li>…and {result.errors.length - 20} more</li> : null}
              </ul>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="mt-8 rounded-ap border border-line bg-card p-5 shadow-ap sm:p-7">
        <h2 className="font-display text-xl font-bold text-ink">2. Claim requests</h2>
        <p className="mt-1 text-sm text-ink-soft">People who asked to take over a page but didn&apos;t sign up with the listing&apos;s email. Check their proof, then approve or reject.</p>
        {claimsError ? <p className="mt-3 text-sm text-red-800" role="alert">{claimsError}</p> : null}
        {claims.length === 0 && !claimsError ? <p className="mt-4 text-sm text-ink-soft">No pending requests.</p> : (
          <ul className="mt-4 space-y-3">
            {claims.map((claim) => (
              <li key={claim.id} className="rounded-ap border border-line bg-bg p-4 text-sm">
                <p className="font-semibold text-ink">
                  <Link href={`/artists/${claim.listingSlug}`} className="text-brand hover:underline" target="_blank">{claim.listingName}</Link>
                  <span className="font-normal text-ink-soft"> — requested by {claim.email || "unknown email"}</span>
                </p>
                <p className="mt-1 whitespace-pre-line text-ink-soft">{claim.message}</p>
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => void decide(claim.id, true)} className="rounded-ap bg-brand px-4 py-2 text-xs font-semibold text-white">Approve</button>
                  <button type="button" onClick={() => void decide(claim.id, false)} className="rounded-ap border border-line bg-card px-4 py-2 text-xs font-semibold text-ink">Reject</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
