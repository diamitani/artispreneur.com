"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowSquareOut, CheckCircle, Question, Warning } from "@phosphor-icons/react";
import {
  LISTENER_OPTIONS,
  MAX_SONGS,
  PRO_OPTIONS,
  SPLITS_OPTIONS,
  YES_NO_UNSURE,
  parseSongs,
  type StreamResult,
} from "@/lib/royalty-check/check";

interface LiveIsrc {
  source: string;
  skipped: number;
  songs: { title: string; isrc: string; verdict: string; summary: string; musicbrainz_url: string | null }[];
  manual: readonly { name: string; url: string; reason: string }[];
}

const LIVE_LABEL: Record<string, string> = {
  verified_live: "Verified live",
  mismatch: "ISRC mismatch",
  not_found_live: "Not found yet",
  store_listing_only: "Store listing only",
  invalid_isrc: "Invalid ISRC",
  lookup_error: "Lookup failed",
};

const inputClass =
  "h-11 w-full rounded-[10px] border border-line bg-elevated px-3 text-sm text-ink focus:border-brand focus:outline-none";
const labelClass = "block text-sm font-semibold text-ink";
const hintClass = "mt-0.5 text-xs text-ink-soft";

const STATUS_STYLE: Record<StreamResult["status"], { label: string; className: string }> = {
  at_risk: { label: "Likely gap", className: "border-amber-300 bg-amber-50 text-amber-900" },
  unknown: { label: "We'll check", className: "border-line bg-bg text-ink-soft" },
  ok: { label: "Looks set up", className: "border-emerald-200 bg-emerald-50 text-emerald-900" },
};

function StatusIcon({ status }: { status: StreamResult["status"] }) {
  if (status === "ok") return <CheckCircle className="h-5 w-5 shrink-0 text-emerald-600" weight="fill" aria-hidden />;
  if (status === "at_risk") return <Warning className="h-5 w-5 shrink-0 text-amber-600" weight="fill" aria-hidden />;
  return <Question className="h-5 w-5 shrink-0 text-ink-faint" weight="fill" aria-hidden />;
}

function Choice<T extends string>({
  name,
  label,
  hint,
  options,
  value,
  onChange,
}: {
  name: string;
  label: string;
  hint?: string;
  options: ReadonlyArray<{ id: T; label: string }>;
  value: T | "";
  onChange: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className={labelClass}>{label}</legend>
      {hint ? <p className={hintClass}>{hint}</p> : null}
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.id}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
              value === o.id ? "border-brand bg-brand/10 font-semibold text-ink" : "border-line bg-card text-ink-soft hover:border-brand/50"
            }`}
          >
            <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** /royalty-check — the free Health Check form and the instant self-check result. */
export function RoyaltyHealthCheck() {
  const [form, setForm] = useState({
    email: "",
    artistName: "",
    legalName: "",
    country: "",
    pro: "" as (typeof PRO_OPTIONS)[number]["id"] | "",
    publisher: "",
    distributor: "",
    mlc: "" as (typeof YES_NO_UNSURE)[number]["id"] | "",
    soundexchange: "" as (typeof YES_NO_UNSURE)[number]["id"] | "",
    splits: "" as (typeof SPLITS_OPTIONS)[number]["id"] | "",
    listeners: "" as (typeof LISTENER_OPTIONS)[number]["id"] | "",
    songs: "",
    website: "",
  });
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [results, setResults] = useState<StreamResult[] | null>(null);
  const [stored, setStored] = useState(false);
  const [liveIsrc, setLiveIsrc] = useState<LiveIsrc | null>(null);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));
  const songCount = parseSongs(form.songs).length;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      const source = new URLSearchParams(window.location.search).get("from") ?? "direct";
      const res = await fetch("/api/royalty-check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...form, source }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
      setResults(data.selfCheck ?? []);
      setStored(Boolean(data.stored));
      setLiveIsrc(data.liveIsrc && Array.isArray(data.liveIsrc.songs) ? (data.liveIsrc as LiveIsrc) : null);
      setState("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
      setState("error");
    }
  };

  if (state === "done" && results) {
    const gaps = results.filter((r) => r.status === "at_risk").length;
    return (
      <div className="space-y-6">
        <section className="rounded-ap border border-line bg-card p-5 shadow-ap sm:p-7" role="status">
          <h2 className="font-display text-2xl font-bold text-ink">
            {gaps === 0 ? "Your setup looks solid." : `${gaps} likely gap${gaps === 1 ? "" : "s"} from your answers.`}
          </h2>
          <p className="mt-2 text-sm text-ink-soft">
            {stored
              ? `This is based on your answers. Next we'll look up all ${songCount} song${songCount === 1 ? "" : "s"} in the public databases and email ${form.email} a song-by-song report within 3 business days.`
              : "This is based on your answers. We couldn't save your songs just now, so email support@artispreneur.com with your list and we'll run the song-by-song check."}
          </p>
        </section>

        <ul className="space-y-3">
          {results.map((r) => (
            <li key={r.id} className="rounded-ap border border-line bg-card p-5">
              <div className="flex items-start gap-3">
                <StatusIcon status={r.status} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-ink">{r.title}</h3>
                    <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[r.status].className}`}>{STATUS_STYLE[r.status].label}</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-faint">{r.pays}</p>
                  <p className="mt-2 text-sm text-ink">{r.finding}</p>
                  {r.fix ? <p className="mt-1 text-sm text-ink-soft">{r.fix}</p> : null}
                  {r.url && r.status === "at_risk" ? (
                    <a href={r.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                      Go to the official site <ArrowSquareOut className="h-4 w-4" aria-hidden />
                    </a>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>

        {liveIsrc && liveIsrc.songs.length > 0 ? (
          <section className="rounded-ap border border-line bg-card p-5 sm:p-7" aria-label="Live ISRC check">
            <h2 className="font-display text-xl font-bold text-ink">Live ISRC check</h2>
            <p className="mt-1 text-sm text-ink-soft">
              Checked just now against {liveIsrc.source}. A match means the ISRC is publicly linked to that recording; it does not confirm royalty registrations.
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              {liveIsrc.songs.map((s) => (
                <li key={`${s.title}-${s.isrc}`} className="rounded-[10px] border border-line p-3">
                  <p className="font-semibold text-ink">
                    {s.title} <span className="font-mono text-xs text-ink-soft">{s.isrc}</span>{" "}
                    <span className="ml-1 rounded-full border border-line px-2 py-0.5 text-xs">{LIVE_LABEL[s.verdict] ?? s.verdict}</span>
                  </p>
                  <p className="mt-1 text-ink-soft">{s.summary}</p>
                  {s.musicbrainz_url ? (
                    <a href={s.musicbrainz_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 font-semibold text-brand hover:underline">
                      View on MusicBrainz <ArrowSquareOut className="h-4 w-4" aria-hidden />
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
            {liveIsrc.skipped > 0 ? <p className="mt-2 text-xs text-ink-faint">{liveIsrc.skipped} more ISRC{liveIsrc.skipped === 1 ? "" : "s"} will be checked in your emailed report.</p> : null}
            <p className="mt-3 text-xs text-ink-faint">
              Not checked live (no public API yet):{" "}
              {liveIsrc.manual.map((m, i) => (
                <span key={m.url}>
                  {i > 0 ? ", " : ""}
                  <a href={m.url} target="_blank" rel="noopener noreferrer" className="underline">{m.name}</a>
                </span>
              ))}
              .
            </p>
          </section>
        ) : null}

        <section className="rounded-ap border border-line bg-card p-5 sm:p-7">
          <h2 className="font-display text-xl font-bold text-ink">While you wait</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-soft">
            <li>
              Not set up as a business yet?{" "}
              <Link href="/official" className="font-semibold text-brand hover:underline">Get Official</Link> walks you through your EIN, PRO and claiming your tracks.
            </li>
            <li>
              Missing split sheets? Make one in the{" "}
              <Link href="/contracts" className="font-semibold text-brand hover:underline">contract library</Link>.
            </li>
            <li>
              Want every release checked automatically?{" "}
              <Link href="/pricing" className="font-semibold text-brand hover:underline">See All-Access</Link>.
            </li>
          </ul>
        </section>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <section className="space-y-5 rounded-ap border border-line bg-card p-5 shadow-ap sm:p-7">
        <h2 className="font-display text-xl font-bold text-ink">1. About you</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="rc-artist" className={labelClass}>Artist name</label>
            <input id="rc-artist" required maxLength={120} value={form.artistName} onChange={(e) => set("artistName", e.target.value)} className={`mt-1.5 ${inputClass}`} />
          </div>
          <div>
            <label htmlFor="rc-email" className={labelClass}>Email for your report</label>
            <input id="rc-email" type="email" inputMode="email" autoComplete="email" required value={form.email} onChange={(e) => set("email", e.target.value)} className={`mt-1.5 ${inputClass}`} />
          </div>
          <div>
            <label htmlFor="rc-legal" className={labelClass}>Legal name <span className="font-normal text-ink-faint">(optional)</span></label>
            <input id="rc-legal" maxLength={120} value={form.legalName} onChange={(e) => set("legalName", e.target.value)} className={`mt-1.5 ${inputClass}`} />
            <p className={hintClass}>PROs list songwriters by legal name, so this helps us find you.</p>
          </div>
          <div>
            <label htmlFor="rc-country" className={labelClass}>Country <span className="font-normal text-ink-faint">(optional)</span></label>
            <input id="rc-country" maxLength={60} value={form.country} onChange={(e) => set("country", e.target.value)} className={`mt-1.5 ${inputClass}`} placeholder="United States" />
          </div>
        </div>
        <Choice name="listeners" label="Monthly listeners on Spotify" options={LISTENER_OPTIONS} value={form.listeners} onChange={(v) => set("listeners", v)} />
      </section>

      <section className="space-y-5 rounded-ap border border-line bg-card p-5 shadow-ap sm:p-7">
        <h2 className="font-display text-xl font-bold text-ink">2. What you&apos;re registered with</h2>
        <Choice name="pro" label="Which PRO are you with as a songwriter?" hint="PROs collect when your songs are played on radio, TV, at venues and on streaming." options={PRO_OPTIONS} value={form.pro} onChange={(v) => set("pro", v)} />
        <Choice name="mlc" label="Are you registered with The MLC?" hint="The MLC pays US streaming mechanicals on your songwriting." options={YES_NO_UNSURE} value={form.mlc} onChange={(v) => set("mlc", v)} />
        <Choice name="soundexchange" label="Are you registered with SoundExchange?" hint="SoundExchange pays for your recordings on SiriusXM, Pandora radio and internet radio. Your distributor doesn't collect this." options={YES_NO_UNSURE} value={form.soundexchange} onChange={(v) => set("soundexchange", v)} />
        <Choice name="splits" label="Do you have signed split sheets for co-written songs?" options={SPLITS_OPTIONS} value={form.splits} onChange={(v) => set("splits", v)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="rc-publisher" className={labelClass}>Publisher or admin <span className="font-normal text-ink-faint">(optional)</span></label>
            <input id="rc-publisher" maxLength={80} value={form.publisher} onChange={(e) => set("publisher", e.target.value)} className={`mt-1.5 ${inputClass}`} placeholder="None, Songtrust, Sentric…" />
          </div>
          <div>
            <label htmlFor="rc-distributor" className={labelClass}>Distributor <span className="font-normal text-ink-faint">(optional)</span></label>
            <input id="rc-distributor" maxLength={80} value={form.distributor} onChange={(e) => set("distributor", e.target.value)} className={`mt-1.5 ${inputClass}`} placeholder="DistroKid, TuneCore, CD Baby…" />
          </div>
        </div>
      </section>

      <section className="space-y-3 rounded-ap border border-line bg-card p-5 shadow-ap sm:p-7">
        <h2 className="font-display text-xl font-bold text-ink">3. Your songs</h2>
        <label htmlFor="rc-songs" className={labelClass}>One song per line</label>
        <p className={hintClass}>
          Just the title is fine. Add co-writers and the ISRC after a <code>|</code> if you have them, like: <code>Midnight Drive | Jay Cole | USRC12600017</code>
        </p>
        <textarea
          id="rc-songs"
          required
          rows={8}
          value={form.songs}
          onChange={(e) => set("songs", e.target.value)}
          className="w-full resize-y rounded-[10px] border border-line bg-elevated px-3 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
        />
        <p className="text-xs text-ink-soft" aria-live="polite">
          {songCount} song{songCount === 1 ? "" : "s"}{songCount >= MAX_SONGS ? ` (we check up to ${MAX_SONGS} per request)` : ""}
        </p>
        {/* Honeypot: hidden from people, filled by bots. */}
        <div className="hidden" aria-hidden>
          <label htmlFor="rc-website">Website</label>
          <input id="rc-website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set("website", e.target.value)} />
        </div>
      </section>

      {state === "error" ? (
        <p className="rounded-ap border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>
      ) : null}

      <div className="space-y-3">
        <button
          type="submit"
          disabled={state === "sending"}
          className="h-12 w-full rounded-[10px] bg-brand px-6 text-base font-semibold text-white shadow-ap hover:bg-brand-deep disabled:opacity-60 sm:w-auto"
        >
          {state === "sending" ? "Checking…" : "Run my free Health Check"}
        </button>
        <p className="text-xs text-ink-soft">
          Free. We never ask for your passwords, sign in to your accounts, or file anything for you. We look your songs up in public databases and email you the results.
          General information, not legal or financial advice. See our <Link href="/legal/privacy" className="underline">privacy policy</Link>.
        </p>
      </div>
    </form>
  );
}
