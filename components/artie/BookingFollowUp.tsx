"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { MAX_PASTE, readPastedBookingHeaders, selectedBookingDetail } from "@/lib/artie/booking-follow-up";

type Kit = { id: string; slug: string };
type Receipt = { id: string; at: string };
type Draft = { to: string; subject: string; body: string; epkUrl: string; status: "draft_pending_review" };
type Data = { kits: Kit[]; runs: Receipt[] };
const endpoint = "/api/artie/booking-follow-up";
const field = "mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink";
const primary = "rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50";

export function BookingFollowUp() {
  const [data, setData] = useState<Data | null>(null);
  const [paste, setPaste] = useState("");
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [detail, setDetail] = useState("");
  const [kit, setKit] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const abort = new AbortController();
    void (async () => {
      try {
        const res = await fetch(endpoint, { cache: "no-store", signal: abort.signal });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Could not open the job.");
        setData(json);
        if (json.kits.length === 1) setKit(json.kits[0].id);
      } catch (e) {
        if (!abort.signal.aborted) setError(e instanceof Error ? e.message : "Could not open the job.");
      }
    })();
    return () => abort.abort();
  }, []);

  function enterThread(value: string) {
    setPaste(value);
    const info = readPastedBookingHeaders(value);
    setTo(info.suggestedTo);
    setSubject(info.subject);
    setDetail(info.detail);
    setConfirmed(false);
  }
  async function run(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !confirmed) return;
    setError("");
    setNotice("");
    const selected = selectedBookingDetail(paste, detail);
    if (!selected) {
      setError("Choose a short event or booking phrase that appears in the pasted thread. Leave out links and private identifiers.");
      return;
    }
    setBusy(true);
    setDraft(null);
    setReceipt(null);
    try {
      const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, subject, detail: selected, epkId: kit }) });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? "Could not draft the follow-up.");
      setDraft(result.draft);
      setReceipt(result.receipt);
      setData((prior) => prior ? { ...prior, runs: [result.receipt, ...prior.runs].slice(0, 10) } : prior);
      setPaste("");
      setTo("");
      setSubject("");
      setDetail("");
      setConfirmed(false);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not draft the follow-up. Nothing was sent."); }
    finally { setBusy(false); }
  }
  async function copy() {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(`To: ${draft.to}\nSubject: ${draft.subject}\n\n${draft.body}`);
      setNotice("Copied the draft and recipient. Nothing was sent.");
    } catch { setNotice("Copy is not available here. You can select and copy the draft below."); }
  }

  return (
    <section aria-label="Booking follow-up job" className="ph-no-capture rr-block mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6" data-ph-no-capture>
      <header>
        <Link href="/app" className="text-sm text-ink-soft underline">Back to Artie</Link>
        <h1 className="mt-3 font-display text-3xl text-ink sm:text-4xl">Follow up on a booking</h1>
        <p className="mt-2 text-sm text-ink-soft">Paste a booking thread. Artie prepares a follow-up with your published press kit. You review it and send it yourself if you want to.</p>
      </header>
      {error && <p role="alert" className="rounded-lg border border-line bg-card p-3 text-sm text-ink">{error}</p>}
      {!data && !error && <p role="status" className="text-sm text-ink-soft">Checking for your published press kits...</p>}
      {data && data.kits.length === 0 && (
        <div className="rounded-xl border border-line bg-card p-4 text-sm text-ink-soft">
          Publish a press kit first so your booking contact can open it. <Link href="/app/epk" className="font-semibold text-ink underline">Open the press kit builder</Link>
        </div>
      )}
      {draft && receipt && (
        <section aria-labelledby="booking-draft" className="space-y-4 rounded-xl border border-line bg-card p-4 sm:p-6">
          <div>
            <h2 id="booking-draft" className="font-display text-xl text-ink">Draft ready for review</h2>
            <p className="mt-1 text-sm text-ink-soft">Nothing was sent. Copy the draft before you leave; Artie keeps only the run receipt.</p>
          </div>
          <p className="text-sm text-ink"><strong>To:</strong> {draft.to}</p>
          <label className="block text-sm font-medium text-ink">Subject<input className={field} value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} maxLength={185} /></label>
          <label className="block text-sm font-medium text-ink">Editable draft<textarea className={field} rows={9} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} /></label>
          <p className="text-sm text-ink-soft">Source: the booking detail you selected and <a href={draft.epkUrl} className="underline" target="_blank" rel="noreferrer">your published press kit</a>.</p>
          <button type="button" className={primary} onClick={copy}>Copy draft</button>
          {notice && <p role="status" className="text-sm text-ink-soft">{notice}</p>}
        </section>
      )}
      {data && data.kits.length > 0 && (
        <form onSubmit={run} className="space-y-4 rounded-xl border border-line bg-card p-4 sm:p-6">
          <label className="block text-sm font-medium text-ink">Paste the booking thread<textarea className={field} rows={7} disabled={busy} required maxLength={MAX_PASTE} value={paste} onChange={(e) => enterThread(e.target.value)} /></label>
          <p className="text-xs text-ink-soft">The full thread stays in this browser. Only the recipient, subject, selected detail, and press kit choice go to this job. No model receives them.</p>
          <fieldset disabled={busy || !paste.trim()} className="space-y-3">
            <label className="block text-sm font-medium text-ink">Recipient<input className={field} type="email" required maxLength={254} value={to} onChange={(e) => { setTo(e.target.value); setConfirmed(false); }} /></label>
            <label className="block text-sm font-medium text-ink">Original subject<input className={field} required maxLength={180} value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
            <label className="block text-sm font-medium text-ink">Booking detail from the thread<input className={field} required maxLength={160} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Copy a short phrase, such as the event name" /></label>
            <label className="block text-sm font-medium text-ink">Published press kit<select required className={field} value={kit} onChange={(e) => setKit(e.target.value)}><option value="">Choose a press kit</option>{data.kits.map((item) => <option key={item.id} value={item.id}>{item.slug}</option>)}</select></label>
            <label className="flex items-start gap-2 text-sm text-ink"><input className="mt-1" type="checkbox" required checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />I checked the latest thread and confirmed the recipient. I still need to follow up.</label>
          </fieldset>
          <button type="submit" disabled={busy || !paste.trim()} className={primary}>{busy ? "Preparing your draft..." : "Prepare follow-up"}</button>
        </form>
      )}
      {data && data.runs.length > 0 && (
        <section aria-labelledby="booking-receipts" className="text-sm text-ink-soft">
          <h2 id="booking-receipts" className="mb-2 font-semibold text-ink">Recent run receipts</h2>
          <ul className="space-y-2">{data.runs.map((item) => <li key={item.id}><time dateTime={item.at}>{new Date(item.at).toLocaleString()}</time>: draft prepared, not sent</li>)}</ul>
        </section>
      )}
    </section>
  );
}
