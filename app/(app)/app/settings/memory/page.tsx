"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
type Note = { id: string; title: string; body: string; created_at: string };
type Session = { id: string; source: "chat" | "artie_run"; summary: string; artist_said: string; result: "ok" | "failed"; created_at: string };

/** The artist context engine log: past chats and Artie runs for this workspace, deletable. */
function HistoryLog() {
  const [state, setState] = useState<{ enabled: boolean; sessions: Session[] } | null>(null);
  const [error, setError] = useState("");
  const [confirmAll, setConfirmAll] = useState(false);
  const [busy, setBusy] = useState("");
  async function load() {
    try { const r = await fetch("/api/artist-memory?history=1", { cache: "no-store" }); const d = await r.json(); if (!r.ok) throw new Error(d.error ?? "History unavailable"); setState({ enabled: Boolean(d.enabled), sessions: d.sessions ?? [] }); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "History unavailable"); }
  }
  useEffect(() => { void load(); }, []);
  async function remove(id: string) {
    setConfirmAll(false); setBusy(id);
    try { const r = await fetch(`/api/artist-memory?session=${encodeURIComponent(id)}`, { method: "DELETE" }); const d = await r.json(); if (!r.ok) throw new Error(d.error); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not delete history"); }
    finally { setBusy(""); }
  }
  if (!state && !error) return <p role="status" className="text-sm text-ink-soft">Loading history...</p>;
  if (state && !state.enabled) return null;
  const sessions = state?.sessions ?? [];
  return <section aria-label="Session history" className="space-y-3">
    <div><h2 className="font-display text-xl text-ink">Session history</h2><p className="mt-1 text-sm text-ink-soft">A record of your chats and Artie runs in this workspace: what you asked, what ran and whether it worked. Artie reads the newest few before each run and can search the rest. Nobody else sees it, and you can delete any of it.</p></div>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {confirmAll && <div role="alertdialog" aria-label="Confirm clear history" className="rounded-ap border border-amber-300 bg-amber-50 p-4 text-sm"><p>Delete all {sessions.length} history records for this workspace? Saved notes and chats stay.</p><div className="mt-3 flex gap-3"><button className="rounded-ap bg-ink px-4 py-2 text-white" onClick={() => void remove("all")}>Delete all history</button><button className="rounded-ap border border-line px-4 py-2" onClick={() => setConfirmAll(false)}>Keep history</button></div></div>}
    {sessions.length === 0 ? <p className="rounded-ap border border-line p-6 text-sm text-ink-soft">No history yet. It starts with your next chat or Artie run.</p> : <>
      {sessions.map(s => <article key={s.id} className="rounded-ap border border-line bg-card p-4 text-sm"><p className="text-xs text-ink-soft">{s.created_at.slice(0, 10)} · {s.source === "artie_run" ? "Artie run" : "Chat"}{s.result === "failed" ? " · did not finish" : ""}</p><p className="mt-1 font-semibold text-ink">{s.summary}</p>{s.artist_said && <p className="mt-1 whitespace-pre-wrap text-ink-soft">You said: {s.artist_said.slice(0, 300)}</p>}<button disabled={Boolean(busy)} onClick={() => void remove(s.id)} className="mt-3 rounded-ap border border-line px-3 py-1.5 text-xs text-red-700 disabled:opacity-50">{busy === s.id ? "Deleting..." : "Delete"}</button></article>)}
      <button disabled={Boolean(busy)} onClick={() => setConfirmAll(true)} className="rounded-ap border border-line px-3 py-2 text-sm text-red-700 disabled:opacity-50">Delete all history</button>
    </>}
  </section>;
}
export default function ArtistMemoryPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [workspace, setWorkspace] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<Note | null>(null);
  const [busy, setBusy] = useState("");
  async function load() {
    try { const r = await fetch("/api/artist-memory", { cache: "no-store" }); const d = await r.json(); if (!r.ok) throw new Error(d.error ?? "Memory unavailable"); setNotes(d.memories); setWorkspace(d.workspaceName); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Memory unavailable"); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  async function remove(note: Note) {
    setPending(null);
    setBusy(note.id);
    try { const r = await fetch(`/api/artist-memory?id=${encodeURIComponent(note.id)}`, { method: "DELETE" }); const d = await r.json(); if (!r.ok) throw new Error(d.error); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not forget note"); }
    finally { setBusy(""); }
  }
  return <main className="mx-auto w-full max-w-3xl space-y-6 p-6 sm:p-10">
    <Link href="/app/settings" className="text-sm text-brand underline">Back to Settings</Link>
    <div><p className="text-xs uppercase tracking-widest text-brand">Artist memory</p><h1 className="mt-2 font-display text-3xl text-ink">What Artie remembers</h1><p className="mt-3 text-sm text-ink-soft">Only notes you review and approve are saved here. Artie uses them across chats in this workspace. Profile facts and session history are separate.</p></div>
    {workspace && <p className="rounded-ap border border-line bg-card p-4 text-sm">Active workspace: {workspace}. {notes.length} of 40 saved notes.</p>}
    {pending && <section role="alertdialog" aria-label="Confirm forget note" className="rounded-ap border border-amber-300 bg-amber-50 p-4 text-sm"><p>Forget this saved note: {pending.title}?</p><div className="mt-3 flex gap-3"><button className="rounded-ap bg-ink px-4 py-2 text-white" onClick={() => void remove(pending)}>Confirm forget</button><button className="rounded-ap border border-line px-4 py-2" onClick={() => setPending(null)}>Keep note</button></div></section>}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {loading ? <p role="status">Loading saved notes...</p> : !error && notes.length === 0 ? <p className="rounded-ap border border-line p-6 text-sm text-ink-soft">No notes saved. In Ask Artie, say what you want remembered. Artie will show the exact note and ask before saving. Do not save passwords, payment details or private information about other people.</p> : notes.map(note => <article key={note.id} className="rounded-ap border border-line bg-card p-5"><h2 className="font-semibold text-ink">{note.title}</h2><p className="mt-2 whitespace-pre-wrap text-sm text-ink-soft">{note.body}</p><button disabled={Boolean(busy)} onClick={() => setPending(note)} className="mt-4 rounded-ap border border-line px-3 py-2 text-sm text-red-700 disabled:opacity-50">{busy === note.id ? "Forgetting..." : "Forget note"}</button></article>)}
    <HistoryLog />
    <p className="text-xs text-ink-soft">Forgetting removes the saved memory note. It does not erase old chat messages or profile records. To correct a note, forget it here and ask Artie to remember the replacement.</p>
    <Link href="/app" className="inline-flex rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white">Open Ask Artie</Link>
  </main>;
}
