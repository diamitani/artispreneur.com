"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { buildPitch } from "@/lib/submit/pitch";
import { STATUS_LABELS, type SubmissionStatus } from "@/lib/submissions";

type Outlet = { id: string; name: string; url: string | null; email: string | null };
type Item = { id: string; title: string; status: SubmissionStatus; url: string | null; song_title: string; song_link: string; contact_email: string | null; directory_listing_id: string };
type Board = { outlets: Outlet[]; submissions: Item[]; songs: string[]; epkUrl: string | null; mailboxes: { id: string; from: string }[]; profile: { artistName: string; genre: string } };

const BUTTON = "inline-flex min-h-11 items-center justify-center rounded-ap bg-brand px-4 text-sm font-semibold text-white disabled:opacity-60";
const GHOST = "inline-flex min-h-11 items-center justify-center rounded-ap border border-line bg-card px-4 text-sm font-semibold text-ink disabled:opacity-60";
const FIELD = "min-h-11 w-full rounded-ap border border-line bg-card px-3 text-sm text-ink";
const CARD = "rounded-ap border border-line bg-card p-5";

export function SubmitBoard() {
  const [board, setBoard] = useState<Board | null>(null);
  const [kind, setKind] = useState("playlist");
  const [q, setQ] = useState("");
  const [song, setSong] = useState("");
  const [link, setLink] = useState("");
  const [draft, setDraft] = useState<{ id: string; subject: string; body: string; opened: boolean } | null>(null);
  const [pages, setPages] = useState<{ id: string; list: { url: string; title: string }[] } | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (k: string, term: string) => {
    const res = await fetch(`/api/submit?kind=${k}&q=${encodeURIComponent(term)}`).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok || !data?.outlets) setNote(data?.error ?? "Couldn't load submissions.");
    else setBoard(data);
  }, []);
  useEffect(() => { load("playlist", ""); }, [load]);

  async function post(body: object) {
    setBusy(true); setNote("");
    const res = await fetch("/api/submit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok) setNote(data?.error ?? "That didn't save. Try again.");
    else await load(kind, q);
    setBusy(false);
    return res?.ok ? data : null;
  }

  function search(e: FormEvent) { e.preventDefault(); load(kind, q.trim()); }

  async function find(item: Item) {
    const data = await post({ action: "find", id: item.id });
    if (data) { setPages({ id: item.id, list: data.pages }); if (data.note) setNote(data.note); }
  }

  function open(item: Item) {
    if (!board) return;
    const outlet = item.title.slice(item.song_title.length + 4);
    setNote("");
    setDraft({ id: item.id, opened: false, ...buildPitch({ artistName: board.profile.artistName, genre: board.profile.genre, songTitle: item.song_title, songLink: item.song_link, outlet, epkUrl: board.epkUrl }) });
  }

  async function send(channel: "mailbox" | "self" | "form", id: string) {
    const ok = await post({ action: "send", id, channel, mailboxId: board?.mailboxes[0]?.id, subject: draft?.subject ?? "", body: draft?.body ?? "" });
    if (ok) { setDraft(null); setNote(channel === "mailbox" ? "Sent from your mailbox." : "Recorded as submitted."); }
  }

  const ready = song.trim() && link.trim().startsWith("https://");
  const added = new Set(board?.submissions.filter((s) => s.song_title.toLowerCase() === song.trim().toLowerCase()).map((s) => s.directory_listing_id));
  const mailbox = board?.mailboxes[0];

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Get heard</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-ink">Submit your song or record</h1>
        <p className="mt-2 text-sm text-ink-soft">Name the song, pick outlets, then approve each submission. Nothing goes out without your tap.</p>
      </div>
      {note && <p role="status" className="rounded-ap border border-line bg-card p-3 text-sm text-ink">{note}</p>}

      <section className={CARD} aria-label="Your song">
        <h2 className="font-display text-xl font-bold text-ink">1. Your song or record</h2>
        <label className="mt-3 block text-sm text-ink">Title<input className={FIELD} list="songs" value={song} onChange={(e) => setSong(e.target.value)} maxLength={160} /></label>
        <datalist id="songs">{board?.songs.map((s) => <option key={s} value={s} />)}</datalist>
        <label className="mt-2 block text-sm text-ink">Listening link<input className={FIELD} type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" /></label>
      </section>

      <section className={CARD} aria-label="Outlets">
        <h2 className="font-display text-xl font-bold text-ink">2. Pick outlets</h2>
        <form onSubmit={search} className="mt-3 flex flex-wrap gap-2">
          <select aria-label="Outlet type" className={`${FIELD} w-40`} value={kind} onChange={(e) => { setKind(e.target.value); load(e.target.value, q.trim()); }}>
            <option value="playlist">Playlists</option><option value="radio">Radio</option><option value="blog">Music blogs</option>
          </select>
          <input aria-label="Search outlets" className={`${FIELD} flex-1`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Genre, name or city" />
          <button className={GHOST}>Search</button>
        </form>
        {!ready && <p className="mt-2 text-xs text-ink-soft">Add a title and link above to start adding outlets.</p>}
        <ul className="mt-3 max-h-96 divide-y divide-line overflow-y-auto">
          {board?.outlets.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0"><p className="truncate text-sm font-semibold text-ink">{o.name}</p><p className="truncate text-xs text-ink-soft">{o.email ?? o.url ?? "No contact listed"}</p></div>
              <button className={GHOST} disabled={busy || !ready || added.has(o.id)} onClick={() => post({ action: "add", listingId: o.id, songTitle: song.trim(), songLink: link.trim() })}>{added.has(o.id) ? "Added" : "Add"}</button>
            </li>
          ))}
        </ul>
      </section>

      <section className={CARD} aria-label="Submissions">
        <h2 className="font-display text-xl font-bold text-ink">3. Submit and track</h2>
        {board && !board.mailboxes.length && <p className="mt-2 text-sm text-ink-soft"><Link className="font-semibold text-brand underline" href="/app/settings/email">Connect your mailbox</Link> to send from here, or use your own email app.</p>}
        {board?.submissions.length === 0 && <p className="mt-3 text-sm text-ink-soft">Nothing yet. Add outlets above.</p>}
        <ul className="mt-3 divide-y divide-line">
          {board?.submissions.map((s) => {
            const waiting = s.status === "preparing" || s.status === "idea";
            return (
              <li key={s.id} className="py-3">
                <p className="text-sm font-semibold text-ink">{s.title}</p>
                <p className="text-xs text-ink-soft">{STATUS_LABELS[s.status]}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {waiting && s.contact_email && <button className={BUTTON} onClick={() => open(s)}>Review email</button>}
                  {waiting && s.url && <button className={GHOST} disabled={busy} onClick={() => find(s)}>Find their submission page</button>}
                  {s.status === "submitted" && <button className={GHOST} disabled={busy} onClick={() => post({ action: "status", id: s.id, status: "accepted" })}>Accepted</button>}
                  {s.status === "submitted" && <button className={GHOST} disabled={busy} onClick={() => post({ action: "status", id: s.id, status: "declined" })}>Declined</button>}
                </div>
                {pages?.id === s.id && pages.list.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {pages.list.map((p) => <a key={p.url} className="block break-all text-sm font-semibold text-brand underline" href={p.url} target="_blank" rel="noopener noreferrer">{p.title}</a>)}
                    {waiting && <button className={GHOST} disabled={busy} onClick={() => send("form", s.id)}>I submitted on their page</button>}
                  </div>
                )}
                {draft?.id === s.id && waiting && (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs text-ink-soft">To {s.contact_email}</p>
                    <label className="block text-sm text-ink">Subject<input className={FIELD} value={draft.subject} maxLength={200} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} /></label>
                    <label className="block text-sm text-ink">Message<textarea className={`${FIELD} h-56 py-2`} value={draft.body} maxLength={5000} onChange={(e) => setDraft({ ...draft, body: e.target.value })} /></label>
                    <div className="flex flex-wrap gap-2">
                      {mailbox && <button className={BUTTON} disabled={busy} onClick={() => send("mailbox", s.id)}>Send from {mailbox.from}</button>}
                      <a className={GHOST} href={`mailto:${encodeURIComponent(s.contact_email ?? "")}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`} onClick={() => setDraft({ ...draft, opened: true })}>Open in my email app</a>
                      {draft.opened && <button className={GHOST} disabled={busy} onClick={() => send("self", s.id)}>I sent it</button>}
                      <button className={GHOST} onClick={() => setDraft(null)}>Close</button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
