"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import type { EinAction, EinRecord } from "@/lib/ein/status";

const IRS = "https://www.irs.gov/businesses/small-businesses-self-employed/apply-for-an-employer-identification-number-ein-online";
const BUTTON = "inline-flex min-h-11 items-center justify-center rounded-ap bg-brand px-4 text-sm font-semibold text-white disabled:opacity-60";
const GHOST = "inline-flex min-h-11 items-center justify-center rounded-ap border border-line bg-card px-4 text-sm font-semibold text-ink";
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "");

export function EinSetup({ initial }: { initial: EinRecord }) {
  const [ein, setEin] = useState(initial);
  const [number, setNumber] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const [letter, setLetter] = useState<{ url: string } | null>(null);

  useEffect(() => {
    fetch("/api/ein/letter").then((r) => r.json()).then((d) => setLetter(d?.letter ?? null)).catch(() => {});
  }, []);

  async function uploadLetter(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true); setNote("");
    const form = new FormData();
    form.set("file", file);
    const res = await fetch("/api/ein/letter", { method: "POST", body: form }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (res?.ok && data?.letter) { setLetter(data.letter); setEin(data.ein); setNote("Letter saved to your Files."); }
    else setNote(data?.error ?? "Couldn't save the letter. Try again.");
    setBusy(false);
  }

  async function record(action: EinAction, token?: string) {
    const res = await fetch("/api/ein", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, token, source: "app-ein" }) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok || !data?.ein) { setNote(data?.error ?? "Couldn't save. Try again."); return false; }
    setEin(data.ein);
    return true;
  }

  async function saveNumber(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setNote("");
    const res = await fetch("/api/secure/tax-id", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "ein", value: number }) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (res?.ok && data?.token) { if (await record("done", data.token)) { setNumber(""); setNote("Saved. Only the last four digits are shown from now on."); } }
    else setNote(data?.error ?? "Couldn't save the number. Try again.");
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Step 1</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-ink">Get your EIN</h1>
        <p className="mt-2 text-sm text-ink-soft">Your EIN is your business tax number. It is free from the IRS. You apply on the IRS site and type your Social Security number there, never here.</p>
      </div>

      <section className="rounded-ap border border-line bg-card p-5" aria-label="Your EIN status">
        <h2 className="font-display text-xl font-bold text-ink">
          {ein.status === "done" ? "You have your EIN" : ein.status === "started" ? "In progress" : "Not started"}
        </h2>
        <p className="mt-1 text-sm text-ink-soft">
          {ein.startedAt ? `Started ${day(ein.startedAt)}. ` : ""}
          {ein.completedAt ? `Marked done ${day(ein.completedAt)}. ` : ""}
          {ein.last4 ? `Saved number ends in ${ein.last4}.` : ""}
        </p>
        {ein.status !== "done" ? (
          <div className="mt-4 flex flex-wrap gap-3">
            <a className={BUTTON} href={IRS} target="_blank" rel="noreferrer" onClick={() => void record("start")}>Start on the IRS site</a>
            <Link className={GHOST} href="/register-business">Read the step-by-step guide</Link>
            <button type="button" className={GHOST} onClick={() => void record("done")}>I got my EIN</button>
          </div>
        ) : (
          <button type="button" className="mt-4 min-h-11 text-sm font-semibold text-brand" onClick={() => void record("reset")}>I marked this by mistake</button>
        )}
      </section>

      <section className="rounded-ap border border-line bg-card p-5" aria-label="IRS confirmation letter">
        <h2 className="font-display text-xl font-bold text-ink">Save your IRS confirmation letter</h2>
        <p className="mt-1 text-sm text-ink-soft">When the IRS approves you, download the confirmation letter (CP 575) before you close that page, then add it here. It goes to your private Files, where you can download and print it.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className={`${GHOST} cursor-pointer`}>
            {letter ? "Replace the PDF" : "Upload the PDF"}
            <input type="file" accept="application/pdf" className="sr-only" disabled={busy} onChange={uploadLetter} />
          </label>
          {letter ? <a className={BUTTON} href={letter.url}>Download and print</a> : null}
        </div>
      </section>

      <form onSubmit={saveNumber} className="rounded-ap border border-line bg-card p-5">
        <h2 className="font-display text-xl font-bold text-ink">Keep your EIN with your records (optional)</h2>
        <p className="mt-1 text-sm text-ink-soft">It is stored encrypted and never sent to chat. Saving it marks this step done.</p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="text-sm font-semibold text-ink">
            EIN
            <input className="ap-input mt-1.5 block" inputMode="numeric" autoComplete="off" placeholder="12-3456789" maxLength={20} required value={number} onChange={(e) => setNumber(e.target.value)} />
          </label>
          <button type="submit" className={BUTTON} disabled={busy}>{busy ? "Saving…" : "Save EIN"}</button>
        </div>
      </form>

      <p role="status" className="text-sm font-semibold text-ink">{note}</p>
      {ein.status === "done" ? <Link className={GHOST} href="/app/catalog/registration">Next: PRO and song registration</Link> : null}
    </div>
  );
}
