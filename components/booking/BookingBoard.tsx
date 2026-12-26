"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { LAST_STEP, SEQUENCE, buildStep, parsePlace, type Progress } from "@/lib/booking/sequence";
import { STAGE_LABELS, type ContactStage } from "@/lib/contacts";

type Venue = { id: string; name: string; city: string | null; state: string | null; url: string | null; email: string };
type Target = { id: string; name: string; email: string | null; stage: ContactStage; listingId: string | null; sends: { step: number; sentAt: string }[]; progress: Progress };
type Board = { venues: Venue[]; targets: Target[]; epkUrl: string | null; mailboxes: { id: string; from: string }[]; profile: { artistName: string; genre: string; city: string; state: string } };

const BUTTON = "inline-flex min-h-11 items-center justify-center rounded-ap bg-brand px-4 text-sm font-semibold text-white disabled:opacity-60";
const GHOST = "inline-flex min-h-11 items-center justify-center rounded-ap border border-line bg-card px-4 text-sm font-semibold text-ink disabled:opacity-60";
const FIELD = "min-h-11 w-full rounded-ap border border-line bg-card px-3 text-sm text-ink";
const CARD = "rounded-ap border border-line bg-card p-5";

export function BookingBoard() {
  const [board, setBoard] = useState<Board | null>(null);
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [searched, setSearched] = useState(false);
  const [draft, setDraft] = useState<{ id: string; step: number; subject: string; body: string; opened: boolean } | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (c: string, s: string) => {
    const res = await fetch(`/api/booking?city=${encodeURIComponent(c)}&state=${encodeURIComponent(s)}`).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok || !data?.targets) { setNote(data?.error ?? "Couldn't load your booking board."); return null; }
    setBoard(data);
    return data as Board;
  }, []);

  useEffect(() => {
    load("", "").then((data) => {
      // Profiles sometimes hold "Chicago, IL" in the city field.
      const typed = parsePlace(data?.profile.city);
      const saved = (data?.profile.state ?? "").trim().toUpperCase();
      const place = { city: typed.city, state: saved.length === 2 ? saved : typed.state };
      setCity(place.city); setState(place.state);
      if (place.state) { setSearched(true); load(place.city, place.state); }
    });
  }, [load]);

  async function post(body: object) {
    setBusy(true); setNote("");
    const res = await fetch("/api/booking", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok) setNote(data?.error ?? "That didn't save. Try again.");
    else await load(city, state);
    setBusy(false);
    return Boolean(res?.ok);
  }

  function find(e: FormEvent) {
    e.preventDefault();
    setSearched(true); setNote("");
    load(city.trim(), state.trim());
  }

  function open(t: Target) {
    if (!board || !t.progress.nextStep) return;
    const place = parsePlace(board.profile.city);
    const built = buildStep(t.progress.nextStep, { artistName: board.profile.artistName, genre: board.profile.genre, city: place.city, venueName: t.name, epkUrl: board.epkUrl });
    setNote("");
    setDraft({ id: t.id, step: t.progress.nextStep, ...built, opened: false });
  }

  async function send(channel: "mailbox" | "self") {
    if (!draft) return;
    if (await post({ action: "send", contactId: draft.id, step: draft.step, channel, mailboxId: board?.mailboxes[0]?.id, subject: draft.subject, body: draft.body })) {
      setDraft(null);
      setNote(channel === "mailbox" ? "Sent from your mailbox." : "Recorded as sent.");
    }
  }

  const added = new Set(board?.targets.map((t) => t.listingId));
  const mailbox = board?.mailboxes[0];

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Get booked and paid</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-ink">Email venues near you</h1>
        <p className="mt-2 text-sm text-ink-soft">Find rooms, build a target list, then send each one up to {LAST_STEP} emails: an intro, a follow-up {SEQUENCE[1].waitDays} days later and a last note {SEQUENCE[2].waitDays} days after that. You read every email before it goes.</p>
      </div>
      {note && <p role="status" className="rounded-ap border border-line bg-card p-3 text-sm text-ink">{note}</p>}
      {board && !board.epkUrl && <p className="text-sm text-ink-soft">Venues answer faster with a press kit link. <Link className="font-semibold text-brand underline" href="/app/epk">Publish your EPK</Link> and it&apos;s added to every email.</p>}

      <section className={CARD} aria-label="Find venues">
        <h2 className="font-display text-xl font-bold text-ink">1. Find venues</h2>
        <form onSubmit={find} className="mt-3 flex flex-wrap gap-2">
          <label className="flex-1 text-sm text-ink">City<input className={FIELD} value={city} onChange={(e) => setCity(e.target.value)} /></label>
          <label className="w-24 text-sm text-ink">State<input className={FIELD} value={state} onChange={(e) => setState(e.target.value.toUpperCase())} maxLength={2} required placeholder="IL" /></label>
          <button className={`${BUTTON} self-end`}>Find venues</button>
        </form>
        {searched && board && board.venues.length === 0 && <p className="mt-3 text-sm text-ink-soft">No venues with an email in that state yet. Check the two-letter state code.</p>}
        <ul className="mt-3 divide-y divide-line">
          {board?.venues.map((v) => (
            <li key={v.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0"><p className="truncate text-sm font-semibold text-ink">{v.name}</p><p className="truncate text-xs text-ink-soft">{v.city}, {v.state} · {v.email}</p></div>
              <button className={GHOST} disabled={busy || added.has(v.id)} onClick={() => post({ action: "add", listingId: v.id })}>{added.has(v.id) ? "On your list" : "Add"}</button>
            </li>
          ))}
        </ul>
      </section>

      <section className={CARD} aria-label="Target list">
        <h2 className="font-display text-xl font-bold text-ink">2. Your targets and follow-ups</h2>
        {board && !board.mailboxes.length && <p className="mt-2 text-sm text-ink-soft"><Link className="font-semibold text-brand underline" href="/app/settings/email">Connect your mailbox</Link> to send from here, or open each email in your own app and mark it sent.</p>}
        {board?.targets.length === 0 && <p className="mt-3 text-sm text-ink-soft">No targets yet. Add venues above.</p>}
        <ul className="mt-3 divide-y divide-line">
          {board?.targets.map((t) => (
            <li key={t.id} className="py-3">
              <p className="text-sm font-semibold text-ink">{t.name}</p>
              <p className="text-xs text-ink-soft">{STAGE_LABELS[t.stage]} · {t.sends.length} of {LAST_STEP} sent{t.progress.dueOn ? ` · next ${t.progress.due ? "is due now" : `due ${t.progress.dueOn}`}` : ""}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {t.progress.nextStep && t.progress.due && t.email && <button className={BUTTON} onClick={() => open(t)}>Review {SEQUENCE[t.progress.nextStep - 1].label.toLowerCase()}</button>}
                {t.stage === "pitched" && <button className={GHOST} disabled={busy} onClick={() => post({ action: "stage", contactId: t.id, stage: "replied" })}>They replied</button>}
                {(t.stage === "pitched" || t.stage === "replied") && <button className={GHOST} disabled={busy} onClick={() => post({ action: "stage", contactId: t.id, stage: "won" })}>Booked</button>}
                {t.stage !== "dead" && t.stage !== "won" && <button className={GHOST} disabled={busy} onClick={() => post({ action: "stage", contactId: t.id, stage: "dead" })}>Not a fit</button>}
              </div>
              {draft?.id === t.id && (
                <div className="mt-3 space-y-2">
                  <p className="text-xs text-ink-soft">To {t.email}</p>
                  <label className="block text-sm text-ink">Subject<input className={FIELD} value={draft.subject} maxLength={200} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} /></label>
                  <label className="block text-sm text-ink">Message<textarea className={`${FIELD} h-64 py-2`} value={draft.body} maxLength={5000} onChange={(e) => setDraft({ ...draft, body: e.target.value })} /></label>
                  <div className="flex flex-wrap gap-2">
                    {mailbox && <button className={BUTTON} disabled={busy} onClick={() => send("mailbox")}>Send from {mailbox.from}</button>}
                    <a className={GHOST} href={`mailto:${encodeURIComponent(t.email ?? "")}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`} onClick={() => setDraft({ ...draft, opened: true })}>Open in my email app</a>
                    {draft.opened && <button className={GHOST} disabled={busy} onClick={() => send("self")}>I sent it</button>}
                    <button className={GHOST} onClick={() => setDraft(null)}>Close</button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
