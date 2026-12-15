"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

/*
 * Paste a streaming link → preview → confirm.
 *  - One track (Spotify, Apple Music, YouTube, SoundCloud…): shows the match and one button.
 *  - A whole album, artist profile or playlist (Spotify, Apple Music): lists every track
 *    with a tick box; the artist picks which to import and confirms once.
 * Confirming never overwrites a track already in the catalog: it adds the link and fills empty fields.
 */

type Decision = "matched" | "needs_review" | "create";
interface Plan { decision: Decision; matchedId: string | null; reason: string; possibleMatches: { id: string; title: string }[] }
interface TrackPreview {
  kind: "track";
  snapshot: { source: { platform: string; url: string; title: string; artist: string; coverArtUrl?: string; durationSeconds?: number } };
  plan: Plan; expires: number; signature: string;
}
interface CollectionTrackRow {
  platformTrackId: string; url: string; title: string; artist: string; durationSeconds?: number; isrc?: string;
  albumTitle?: string; trackNumber?: number; releaseDate?: string; genre?: string; explicit?: boolean;
}
interface CollectionPreview {
  kind: "collection";
  snapshot: { collection: { platform: string; kind: string; url: string; title: string; artist: string; coverArtUrl?: string; via: string; complete: boolean }; tracks: CollectionTrackRow[] };
  plans: (Plan & { platformTrackId: string })[];
  summary: { total: number; create: number; matched: number; needs_review: number };
  notes: string[]; expires: number; signature: string;
}
type Preview = TrackPreview | CollectionPreview;
interface Done { note: string; imported: number; linked: number; skipped?: { title: string; reason: string }[] }

const PLATFORM: Record<string, string> = { spotify: "Spotify", apple_music: "Apple Music", youtube: "YouTube", soundcloud: "SoundCloud", bandcamp: "Bandcamp", other: "Link" };
const VIA: Record<string, string> = { "spotify-api": "Spotify Web API", "spotify-embed": "Spotify public page", "itunes-lookup": "Apple Music public catalogue" };
const mmss = (s?: number) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "–");
const BADGE: Record<Decision, { label: string; cls: string }> = {
  create: { label: "New", cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
  matched: { label: "In catalog · will link", cls: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
  needs_review: { label: "Check first", cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
};

export default function DspLinkImport({ onImported }: { onImported?: () => void }) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<"" | "preview" | "commit">("");
  const [error, setError] = useState("");
  const [done, setDone] = useState<Done | null>(null);

  const planById = useMemo(() => {
    const m = new Map<string, Plan>();
    if (preview?.kind === "collection") for (const p of preview.plans) m.set(p.platformTrackId, p);
    return m;
  }, [preview]);

  function reset(next = "") { setUrl(next); setPreview(null); setDone(null); setError(""); setSelected(new Set()); }

  async function post(body: unknown) {
    const r = await fetch("/api/catalog/import-dsp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || `Import failed (HTTP ${r.status})`);
    return d;
  }

  async function runPreview() {
    setBusy("preview"); setError(""); setDone(null);
    try {
      const d: Preview = await post({ mode: "preview", url: url.trim(), status: "released" });
      setPreview(d);
      // Pre-tick everything that can be saved safely: new tracks and confident matches.
      if (d.kind === "collection") setSelected(new Set(d.plans.filter((p) => p.decision !== "needs_review").map((p) => p.platformTrackId)));
    } catch (e) { setPreview(null); setError(e instanceof Error ? e.message : "Link could not be read"); }
    finally { setBusy(""); }
  }

  async function runCommit() {
    if (!preview) return;
    setBusy("commit"); setError("");
    try {
      const d = preview.kind === "track"
        ? await post({ mode: "commit", snapshot: preview.snapshot, expires: preview.expires, signature: preview.signature, reviewed: true })
        : await post({ mode: "commit-collection", snapshot: preview.snapshot, expires: preview.expires, signature: preview.signature, selected: Array.from(selected), reviewed: true });
      setDone({ note: d.note, imported: d.imported ?? 0, linked: d.linked ?? 0, skipped: d.skipped });
      onImported?.();
      router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Import failed"); }
    finally { setBusy(""); }
  }

  function toggle(id: string) {
    setSelected((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  }

  const selectable = preview?.kind === "collection" ? preview.plans.filter((p) => p.decision !== "needs_review").map((p) => p.platformTrackId) : [];

  return (
    <section className="mt-5 space-y-4 rounded-ap border border-line bg-card p-5">
      <div>
        <h2 className="font-semibold">Import from a streaming link</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Paste one track, or a whole <strong>album</strong>, <strong>artist profile</strong> or <strong>playlist</strong> from Spotify or Apple Music.
          We list every track, show which are already in your catalog, and you confirm what to save.
          Metadata only: no audio download, rights check or royalty lookup.
        </p>
      </div>

      <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); if (url.trim()) void runPreview(); }}>
        <input
          aria-label="Streaming link"
          type="url"
          value={url}
          onChange={(e) => reset(e.target.value)}
          placeholder="https://open.spotify.com/album/…  or  /artist/…  or  /track/…"
          className="w-full rounded-ap border border-line bg-bg px-3 py-3 text-sm"
        />
        <button type="submit" disabled={!!busy || !url.trim()} className="shrink-0 rounded-ap bg-brand px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
          {busy === "preview" ? "Reading…" : "Preview"}
        </button>
      </form>
      {busy === "preview" && <p className="text-xs text-ink-soft">Reading the link. Whole artist profiles can take up to 30 seconds.</p>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}

      {preview?.kind === "track" && (
        <div className="space-y-3 border-t border-line pt-4">
          <div className="flex gap-3">
            {preview.snapshot.source.coverArtUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview.snapshot.source.coverArtUrl} alt="" className="h-16 w-16 shrink-0 rounded object-cover" />
            )}
            <div className="min-w-0">
              <h3 className="truncate font-semibold">{preview.snapshot.source.title}</h3>
              <p className="text-sm text-ink-soft">{preview.snapshot.source.artist || "Artist not shown by the platform"} · {PLATFORM[preview.snapshot.source.platform] ?? "Link"} · {mmss(preview.snapshot.source.durationSeconds)}</p>
              <a className="text-xs underline" href={preview.snapshot.source.url} target="_blank" rel="noreferrer">Open source</a>
            </div>
          </div>
          <p className="text-sm"><span className={`mr-2 rounded px-2 py-0.5 text-xs font-semibold ${BADGE[preview.plan.decision].cls}`}>{BADGE[preview.plan.decision].label}</span>{preview.plan.reason}</p>
          {preview.plan.decision === "needs_review" && (
            <>
              {preview.plan.possibleMatches.map((m) => <p key={m.id} className="text-sm">Possible existing track: {m.title}</p>)}
              <Link href="/app/catalog/import" className="block text-sm underline">Use CSV with ISRC or duration to match safely</Link>
            </>
          )}
          {preview.plan.decision !== "needs_review" && !done && (
            <button type="button" disabled={!!busy} onClick={() => void runCommit()} className="rounded-ap bg-brand px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
              {busy === "commit" ? "Saving…" : preview.plan.decision === "matched" ? "Link to my existing track" : "Add to my catalog"}
            </button>
          )}
        </div>
      )}

      {preview?.kind === "collection" && (
        <div className="space-y-3 border-t border-line pt-4">
          <div className="flex gap-3">
            {preview.snapshot.collection.coverArtUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview.snapshot.collection.coverArtUrl} alt="" className="h-16 w-16 shrink-0 rounded object-cover" />
            )}
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-wide text-ink-soft">{PLATFORM[preview.snapshot.collection.platform]} {preview.snapshot.collection.kind === "artist" ? "artist profile" : preview.snapshot.collection.kind}</p>
              <h3 className="truncate font-semibold">{preview.snapshot.collection.title}</h3>
              <p className="text-sm text-ink-soft">
                {preview.snapshot.collection.kind !== "artist" && preview.snapshot.collection.artist ? `${preview.snapshot.collection.artist} · ` : ""}
                {preview.summary.total} tracks · {preview.summary.create} new · {preview.summary.matched} already in catalog{preview.summary.needs_review ? ` · ${preview.summary.needs_review} to check` : ""}
              </p>
              <p className="text-xs text-ink-soft">Source: {VIA[preview.snapshot.collection.via] ?? preview.snapshot.collection.via}</p>
            </div>
          </div>
          {preview.notes.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-xs text-ink-soft">{preview.notes.map((n) => <li key={n}>{n}</li>)}</ul>
          )}

          <div className="flex items-center gap-3 text-xs">
            <button type="button" className="underline" onClick={() => setSelected(new Set(selectable))}>Select all</button>
            <button type="button" className="underline" onClick={() => setSelected(new Set())}>Select none</button>
            <span className="text-ink-soft">{selected.size} selected</span>
          </div>

          <ul className="max-h-[420px] divide-y divide-line overflow-y-auto rounded-ap border border-line">
            {preview.snapshot.tracks.map((t) => {
              const plan = planById.get(t.platformTrackId);
              const decision = plan?.decision ?? "create";
              const locked = decision === "needs_review";
              return (
                <li key={t.platformTrackId} className="flex items-start gap-3 px-3 py-2 text-sm">
                  <input
                    type="checkbox"
                    aria-label={`Import ${t.title}`}
                    className="mt-1 h-4 w-4 shrink-0"
                    checked={selected.has(t.platformTrackId)}
                    disabled={locked || !!done}
                    onChange={() => toggle(t.platformTrackId)}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{t.trackNumber ? `${t.trackNumber}. ` : ""}{t.title}{t.explicit ? " 🅴" : ""}</p>
                    <p className="truncate text-xs text-ink-soft">
                      {[t.artist, preview.snapshot.collection.kind !== "album" ? t.albumTitle : "", mmss(t.durationSeconds), t.genre, t.releaseDate, t.isrc ? `ISRC ${t.isrc}` : ""].filter(Boolean).join(" · ")}
                    </p>
                    {locked && <p className="text-xs text-amber-700 dark:text-amber-300">{plan?.reason}</p>}
                  </div>
                  <span className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-semibold ${BADGE[decision].cls}`}>{BADGE[decision].label}</span>
                </li>
              );
            })}
          </ul>

          {!done && (
            <button type="button" disabled={!!busy || selected.size === 0} onClick={() => void runCommit()} className="rounded-ap bg-brand px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
              {busy === "commit" ? "Importing…" : `Import ${selected.size} track${selected.size === 1 ? "" : "s"} to my catalog`}
            </button>
          )}
          <p className="text-xs text-ink-soft">Tracks already in your catalog keep their title, genre and rights. We only add the link and fill empty fields (art, length, ISRC, release date).</p>
        </div>
      )}

      {done && (
        <div role="status" className="space-y-2 rounded-ap border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm">
          <p>{done.note}</p>
          {done.skipped && done.skipped.length > 0 && (
            <details><summary className="cursor-pointer text-xs">Held for you to check ({done.skipped.length})</summary>
              <ul className="mt-1 list-disc pl-5 text-xs">{done.skipped.map((s, i) => <li key={`${s.title}-${i}`}>{s.title}: {s.reason}</li>)}</ul>
            </details>
          )}
          <div className="flex gap-4">
            <Link href="/app/catalog" className="font-semibold underline">Open catalog</Link>
            <button type="button" className="underline" onClick={() => reset("")}>Import another link</button>
          </div>
        </div>
      )}
    </section>
  );
}
