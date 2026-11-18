"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
type Note = { id: string; title: string; body: string; created_at: string };
export default function ArtistMemoryPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [workspace, setWorkspace] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  async function load() {
    try { const r = await fetch("/api/artist-memory", { cache: "no-store" }); const d = await r.json(); if (!r.ok) throw new Error(d.error ?? "Memory unavailable"); setNotes(d.memories); setWorkspace(d.workspaceName); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Memory unavailable"); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  async function remove(note: Note) {
    if (!window.confirm(`Forget this saved note?\n${note.title}: ${note.body}`)) return;
    setBusy(note.id);
    try { const r = await fetch(`/api/artist-memory?id=${encodeURIComponent(note.id)}`, { method: "DELETE" }); const d = await r.json(); if (!r.ok) throw new Error(d.error); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not forget note"); }
    finally { setBusy(""); }
  }
  return <main className="mx-auto w-full max-w-3xl space-y-6 p-6 sm:p-10">
    <Link href="/app/settings" className="text-sm text-brand underline">Back to Settings</Link>
    <div><p className="text-xs uppercase tracking-widest text-brand">Artist memory</p><h1 className="mt-2 font-display text-3xl text-ink">What Artie remembers</h1><p className="mt-3 text-sm text-ink-soft">Only notes you review and approve are saved here. Artie uses them across chats in this workspace. Profile facts and chat history are separate.</p></div>
    {workspace && <p className="rounded-ap border border-line bg-card p-4 text-sm">Active workspace: {workspace}. {notes.length} of 40 saved notes.</p>}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {loading ? <p role="status">Loading saved notes...</p> : !error && notes.length === 0 ? <p className="rounded-ap border border-line p-6 text-sm text-ink-soft">No notes saved. In Ask Artie, say what you want remembered. Artie will show the exact note and ask before saving. Do not save passwords, payment details or private information about other people.</p> : notes.map(note => <article key={note.id} className="rounded-ap border border-line bg-card p-5"><h2 className="font-semibold text-ink">{note.title}</h2><p className="mt-2 whitespace-pre-wrap text-sm text-ink-soft">{note.body}</p><button disabled={Boolean(busy)} onClick={() => void remove(note)} className="mt-4 rounded-ap border border-line px-3 py-2 text-sm text-red-700 disabled:opacity-50">{busy === note.id ? "Forgetting..." : "Forget note"}</button></article>)}
    <p className="text-xs text-ink-soft">Forgetting removes the saved memory note. It does not erase old chat messages or profile records. To correct a note, forget it here and ask Artie to remember the replacement.</p>
    <Link href="/app" className="inline-flex rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white">Open Ask Artie</Link>
  </main>;
}
