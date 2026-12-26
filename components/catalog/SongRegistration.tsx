"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import type { BusinessIdentity } from "@/lib/contracts/prefill";
import { SONG_PROS, keySheetCsv, proName, songPacket, type KeySheet, type SheetSong, type SongProId } from "@/lib/royalties/song-registry";

const BUTTON = "inline-flex min-h-11 items-center justify-center rounded-ap bg-brand px-4 text-sm font-semibold text-white disabled:opacity-60";
const GHOST = "inline-flex min-h-11 items-center justify-center rounded-ap border border-line bg-card px-4 text-sm font-semibold text-ink";

export function SongRegistration({ identity, initialSongs }: { identity: BusinessIdentity; initialSongs: SheetSong[] }) {
  const [saved, setSaved] = useState(identity);
  const [draft, setDraft] = useState(identity);
  const [songs, setSongs] = useState(initialSongs);
  const [note, setNote] = useState("");
  const sheet: KeySheet = { legalName: saved.legalName, stageName: saved.stageName, pro: saved.proAffiliation, ipi: saved.ipi, publisher: saved.publisherName };
  const done = songs.filter((s) => s.filings.length).length;

  async function saveSheet(e: FormEvent) {
    e.preventDefault();
    setNote("Saving your key sheet…");
    const res = await fetch("/api/vault/identity", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(draft) }).catch(() => null);
    if (res?.ok) { setSaved(draft); setNote("Key sheet saved."); }
    else setNote((await res?.json().catch(() => null))?.error ?? "Couldn't save your key sheet. Try again.");
  }

  function download() {
    const url = URL.createObjectURL(new Blob([keySheetCsv(sheet, songs)], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = "artist-key-sheet.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  const field = (label: string, key: keyof BusinessIdentity) => (
    <label className="block text-sm font-semibold text-ink">
      {label}
      <input className="ap-input mt-1.5 w-full" maxLength={200} value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
    </label>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Catalogue</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-ink">Song registration and key sheet</h1>
        <p className="mt-2 text-sm text-ink-soft">
          You register each song on your PRO&apos;s own site, then record the work ID here. Artispreneur doesn&apos;t file for you or check the ID with your PRO, and never asks for your PRO password.
          Not a member yet? <Link className="font-semibold text-brand" href="/register-business">Read the PRO guide first</Link>.
        </p>
      </div>

      <form onSubmit={saveSheet} className="rounded-ap border border-line bg-card p-5">
        <h2 className="font-display text-xl font-bold text-ink">Your key sheet</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {field("Legal name", "legalName")}
          {field("Artist name", "stageName")}
          {field("PRO (ASCAP, BMI...)", "proAffiliation")}
          {field("IPI / CAE number", "ipi")}
          {field("Publishing company", "publisherName")}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="submit" className={BUTTON}>Save key sheet</button>
          <button type="button" className={GHOST} onClick={download}>Download key sheet (CSV)</button>
          <p className="text-sm text-ink-soft">{done} of {songs.length} songs have a work ID recorded.</p>
        </div>
      </form>

      <p role="status" className="text-sm font-semibold text-ink">{note}</p>

      {songs.length === 0 ? (
        <div className="rounded-ap border border-line bg-card p-5 text-sm text-ink">
          No songs in your catalogue yet. <Link className="font-semibold text-brand" href="/app/catalog/upload">Add your first song</Link> and it will show up here.
        </div>
      ) : (
        songs.map((song) => (
          <Song key={song.trackId} song={song} sheet={sheet} onNote={setNote}
            onChange={(next) => setSongs((all) => all.map((s) => (s.trackId === next.trackId ? next : s)))} />
        ))
      )}
    </div>
  );
}

function Song({ song, sheet, onChange, onNote }: { song: SheetSong; sheet: KeySheet; onChange: (s: SheetSong) => void; onNote: (n: string) => void }) {
  const [picked, setRegistry] = useState<SongProId | null>(null);
  // Follows the PRO on the key sheet until the artist picks one for this song.
  const registry: SongProId = picked ?? (/bmi/i.test(sheet.pro) ? "bmi_songview" : "ascap");
  const [workId, setWorkId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pro = SONG_PROS.find((p) => p.id === registry)!;
  const packet = songPacket(sheet, song);

  async function record(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const res = await fetch("/api/royalties/songs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ trackId: song.trackId, registry, workId }) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok || !data?.filing) { setError(data?.error ?? "Couldn't save. Try again."); return; }
    onChange({ ...song, filings: [...song.filings.filter((f) => f.registry !== data.filing.registry), data.filing] });
    setWorkId("");
    onNote(`${song.title}: work ID saved to your key sheet.`);
  }

  async function remove(id: string) {
    const res = await fetch(`/api/royalties/songs?id=${id}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) { setError("Couldn't remove it. Try again."); return; }
    onChange({ ...song, filings: song.filings.filter((f) => f.id !== id) });
    onNote(`${song.title}: record removed. Nothing changed at your PRO.`);
  }

  return (
    <section className="rounded-ap border border-line bg-card p-5" aria-label={song.title}>
      <h2 className="font-display text-lg font-bold text-ink">{song.title}</h2>
      {song.filings.map((f) => (
        <p key={f.id} className="mt-2 flex flex-wrap items-center gap-3 text-sm text-ink">
          <span><strong>{proName(f.registry)}</strong> work ID {f.workId}, recorded by you {f.date}</span>
          <button type="button" className="min-h-11 text-sm font-semibold text-brand" onClick={() => remove(f.id)}>Remove</button>
        </p>
      ))}
      <details className="mt-3">
        <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold text-brand">{song.filings.length ? "Register with another PRO" : "Register this song"}</summary>
        <pre className="mt-2 whitespace-pre-wrap rounded-ap bg-muted p-3 text-xs text-ink">{packet}</pre>
        <div className="mt-3 flex flex-wrap gap-3">
          <button type="button" className={GHOST} onClick={() => navigator.clipboard.writeText(packet).then(() => onNote(`${song.title}: details copied.`), () => setError("Copy didn't work. Select the text instead."))}>Copy these details</button>
          <a className={GHOST} href={pro.url} target="_blank" rel="noreferrer">Open {pro.name} and register it</a>
        </div>
        <form onSubmit={record} className="mt-4 flex flex-wrap items-end gap-3">
          <label className="text-sm font-semibold text-ink">
            PRO
            <select className="ap-input mt-1.5 block" value={registry} onChange={(e) => setRegistry(e.target.value as SongProId)}>
              {SONG_PROS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-ink">
            Work ID from {pro.name}
            <input className="ap-input mt-1.5 block" required value={workId} maxLength={24} onChange={(e) => setWorkId(e.target.value)} />
          </label>
          <button type="submit" className={BUTTON} disabled={busy}>{busy ? "Saving…" : "Save work ID"}</button>
        </form>
      </details>
      {error ? <p role="alert" className="mt-2 text-sm text-brand">{error}</p> : null}
    </section>
  );
}
