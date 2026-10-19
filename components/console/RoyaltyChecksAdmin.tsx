"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  GATE,
  LISTENER_OPTIONS,
  LOOKUP_PLACES,
  LOOKUP_STATUSES,
  PRO_OPTIONS,
  buildReport,
  findingsHaveGap,
  formatUsd,
  initFindings,
  lookupLinks,
  type GateMetrics,
  type LookupPlace,
  type LookupStatus,
  type SongFinding,
} from "@/lib/royalty-check/check";
import type { CheckStatus, StoredCheck } from "@/lib/royalty-check/server";

const STATUS_LABELS: Record<CheckStatus, string> = {
  new: "New",
  in_review: "Checking",
  report_sent: "Report sent",
  closed: "Closed",
};

const PLACE_LABELS: Record<LookupPlace, string> = { pro: "PRO", mlc: "MLC", soundexchange: "SoundEx" };
const LOOKUP_LABELS: Record<LookupStatus, string> = { unchecked: "—", found: "Found", missing: "Missing", wrong: "Wrong" };

const label = (options: ReadonlyArray<{ id: string; label: string }>, id: string) => options.find((o) => o.id === id)?.label ?? id;

function Tile({ title, value, sub }: { title: string; value: string; sub?: string }) {
  return (
    <div className="rounded-ap border border-line bg-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{title}</p>
      <p className="mt-1 font-display text-2xl font-bold text-ink">{value}</p>
      {sub ? <p className="mt-0.5 text-xs text-ink-soft">{sub}</p> : null}
    </div>
  );
}

function GatePanel({ m }: { m: GateMetrics }) {
  const verdict =
    m.gatePassed === null
      ? { text: `Not enough data yet: ${m.targetReviewed} of ${GATE.minReviewed} target artists reviewed.`, className: "border-line bg-bg text-ink-soft" }
      : m.gatePassed
        ? { text: "Gate passed. Worth automating the Health Check (docs/29, 4.2).", className: "border-emerald-200 bg-emerald-50 text-emerald-900" }
        : { text: "Gate missed. Try offering it to managers and small labels instead (docs/29, 4.1).", className: "border-amber-300 bg-amber-50 text-amber-900" };
  return (
    <section className="mt-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile title="Requests" value={String(m.total)} sub={`${m.reviewed} reports sent`} />
        <Tile
          title="Target artists with a gap"
          value={m.targetGapPct === null ? "—" : `${m.targetGapPct}%`}
          sub={`${m.targetWithGap} of ${m.targetReviewed} with 5K+ listeners · goal ${GATE.minGapPct}%`}
        />
        <Tile title="Median gap" value={m.targetMedianGapUsd === null ? "—" : formatUsd(m.targetMedianGapUsd)} sub={`goal ${formatUsd(GATE.minMedianUsd)}`} />
        <Tile title="Became paying" value={String(m.paid)} sub={m.reviewed ? `${Math.round((m.paid / m.reviewed) * 100)}% of reports` : undefined} />
      </div>
      <p className={`mt-3 rounded-ap border px-4 py-3 text-sm ${verdict.className}`} role="status">{verdict.text}</p>
    </section>
  );
}

function CheckCard({ check, onSaved }: { check: StoredCheck; onSaved: () => void }) {
  const [open, setOpen] = useState(check.status === "new" || check.status === "in_review");
  const [findings, setFindings] = useState<SongFinding[]>(() => initFindings(check.songs, check.findings));
  const [gap, setGap] = useState(check.estimatedGapUsd === null ? "" : String(check.estimatedGapUsd));
  const [notes, setNotes] = useState(check.notes);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const gapNumber = gap.trim() === "" ? null : Number(gap);
  const report = buildReport({
    artistName: check.artistName,
    selfCheck: check.selfCheck,
    findings,
    estimatedGapUsd: gapNumber !== null && Number.isFinite(gapNumber) ? gapNumber : null,
  });

  const save = async (extra: Record<string, unknown> = {}) => {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/royalty-checks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: check.id, findings, estimatedGapUsd: gap.trim() === "" ? null : gap, notes, ...extra }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not save.");
      setMessage("Saved.");
      onSaved();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  };

  const setFinding = (i: number, place: LookupPlace, value: LookupStatus) =>
    setFindings((all) => all.map((f, j) => (j === i ? { ...f, [place]: value } : f)));

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(report);
      setMessage("Report copied. Paste it into an email, read it once, then send.");
    } catch {
      setMessage("Couldn't copy. Select the report text and copy it by hand.");
    }
  };

  const mailto = `mailto:${encodeURIComponent(check.email)}?subject=${encodeURIComponent("Your Royalty Health Check")}&body=${encodeURIComponent(report.slice(0, 1800))}`;
  const links = lookupLinks(check.pro);
  const hasGap = findingsHaveGap(findings);

  return (
    <li className="rounded-ap border border-line bg-card shadow-ap">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 p-4 text-left sm:p-5">
        <span className="font-semibold text-ink">{check.artistName}</span>
        <span className="text-sm text-ink-soft">{check.email}</span>
        <span className="rounded-full border border-line bg-bg px-2 py-0.5 text-xs font-semibold text-ink-soft">{STATUS_LABELS[check.status]}</span>
        {check.paid ? <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-900">Paying</span> : null}
        <span className="ml-auto text-xs text-ink-faint">
          {check.songs.length} songs · {label(LISTENER_OPTIONS, check.listeners)} · {new Date(check.createdAt).toLocaleDateString()}
        </span>
      </button>

      {open ? (
        <div className="space-y-5 border-t border-line p-4 sm:p-5">
          <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            <div><dt className="inline text-ink-soft">Legal name: </dt><dd className="inline text-ink">{check.legalName || "—"}</dd></div>
            <div><dt className="inline text-ink-soft">Country: </dt><dd className="inline text-ink">{check.country || "—"}</dd></div>
            <div><dt className="inline text-ink-soft">PRO: </dt><dd className="inline text-ink">{label(PRO_OPTIONS, check.pro)}</dd></div>
            <div><dt className="inline text-ink-soft">MLC / SoundExchange: </dt><dd className="inline text-ink">{check.mlc} / {check.soundexchange}</dd></div>
            <div><dt className="inline text-ink-soft">Publisher / admin: </dt><dd className="inline text-ink">{check.publisher || "—"}</dd></div>
            <div><dt className="inline text-ink-soft">Distributor: </dt><dd className="inline text-ink">{check.distributor || "—"}</dd></div>
            <div><dt className="inline text-ink-soft">Splits: </dt><dd className="inline text-ink">{check.splits}</dd></div>
            <div><dt className="inline text-ink-soft">Came from: </dt><dd className="inline text-ink">{check.source || "—"}</dd></div>
          </dl>

          <div>
            <h3 className="text-sm font-semibold text-ink">Look each song up here</h3>
            <p className="mt-0.5 text-xs text-ink-soft">
              Search by title and the artist&apos;s legal name. Check by hand only: these sites limit automated searches.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {links.map((l) => (
                <a key={l.place} href={l.url} target="_blank" rel="noopener noreferrer" className="rounded-ap border border-line bg-bg px-3 py-1.5 text-xs font-semibold text-brand hover:underline">
                  {l.label} ↗
                </a>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-soft">
                  <th className="py-1 pr-2 font-semibold">Song</th>
                  {LOOKUP_PLACES.map((p) => <th key={p} className="py-1 pr-2 font-semibold">{PLACE_LABELS[p]}</th>)}
                  <th className="py-1 font-semibold">Note</th>
                </tr>
              </thead>
              <tbody>
                {findings.map((f, i) => {
                  const song = check.songs[i];
                  return (
                    <tr key={f.title} className="border-t border-line align-top">
                      <td className="py-2 pr-2">
                        <span className="font-medium text-ink">{f.title}</span>
                        {song?.cowriters ? <span className="block text-xs text-ink-soft">w/ {song.cowriters}</span> : null}
                        {song?.isrc ? <span className="block font-mono text-xs text-ink-faint">{song.isrc}</span> : null}
                      </td>
                      {LOOKUP_PLACES.map((p) => (
                        <td key={p} className="py-2 pr-2">
                          <select
                            aria-label={`${f.title}: ${PLACE_LABELS[p]}`}
                            value={f[p]}
                            onChange={(e) => setFinding(i, p, e.target.value as LookupStatus)}
                            className={`rounded-md border border-line bg-bg px-1.5 py-1 text-xs ${f[p] === "missing" || f[p] === "wrong" ? "font-semibold text-amber-800" : "text-ink"}`}
                          >
                            {LOOKUP_STATUSES.map((s) => <option key={s} value={s}>{LOOKUP_LABELS[s]}</option>)}
                          </select>
                        </td>
                      ))}
                      <td className="py-2">
                        <input
                          aria-label={`${f.title}: note`}
                          value={f.note}
                          maxLength={300}
                          onChange={(e) => setFindings((all) => all.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))}
                          className="w-full rounded-md border border-line bg-bg px-2 py-1 text-xs text-ink"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`gap-${check.id}`} className="block text-sm font-semibold text-ink">Estimated money at stake (USD)</label>
              <input
                id={`gap-${check.id}`}
                inputMode="decimal"
                value={gap}
                onChange={(e) => setGap(e.target.value)}
                placeholder={hasGap ? "e.g. 400" : "0"}
                className="mt-1 h-10 w-full rounded-[10px] border border-line bg-bg px-3 text-sm text-ink"
              />
              <p className="mt-0.5 text-xs text-ink-soft">Your rough estimate. It drives the median-gap gate and appears in the report as an estimate.</p>
            </div>
            <div>
              <label htmlFor={`notes-${check.id}`} className="block text-sm font-semibold text-ink">Private notes</label>
              <textarea
                id={`notes-${check.id}`}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Time spent, what they said about price…"
                className="mt-1 w-full rounded-[10px] border border-line bg-bg px-3 py-2 text-sm text-ink"
              />
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-ink">Report preview</h3>
            <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-ap border border-line bg-bg p-3 text-xs text-ink">{report}</pre>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={busy} onClick={() => void save(check.status === "new" ? { status: "in_review" } : {})} className="rounded-ap border border-line bg-card px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50">
              Save
            </button>
            <button type="button" onClick={() => void copyReport()} className="rounded-ap border border-line bg-card px-4 py-2 text-sm font-semibold text-ink">
              Copy report
            </button>
            <a href={mailto} className="rounded-ap border border-line bg-card px-4 py-2 text-sm font-semibold text-ink">Open in email</a>
            <button type="button" disabled={busy} onClick={() => void save({ status: "report_sent" })} className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Mark report sent
            </button>
            <label className="ml-auto flex items-center gap-2 text-sm text-ink">
              <input type="checkbox" checked={check.paid} onChange={(e) => void save({ paid: e.target.checked })} />
              Became a paying customer
            </label>
          </div>
          {message ? <p className="text-sm text-ink-soft" role="status">{message}</p> : null}
        </div>
      ) : null}
    </li>
  );
}

/** Operator queue for the free Royalty Health Check, plus the go / no-go gate. */
export default function RoyaltyChecksAdmin() {
  const [checks, setChecks] = useState<StoredCheck[]>([]);
  const [metrics, setMetrics] = useState<GateMetrics | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await fetch("/api/admin/royalty-checks");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not load requests.");
      setChecks(data.checks ?? []);
      setMetrics(data.metrics ?? null);
      setNote(data.note ?? "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load requests.");
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link href="/admin" className="text-sm font-semibold text-brand hover:underline">← Operator console</Link>
      <h1 className="mt-3 font-display text-3xl font-bold text-ink">Royalty Health Checks</h1>
      <p className="mt-1 max-w-3xl text-sm text-ink-soft">
        Requests from <Link href="/royalty-check" className="font-semibold text-brand hover:underline">/royalty-check</Link>. For each one: look the songs up,
        mark what you found, add a rough dollar estimate, then copy the report into an email, read it once, and send it. You never file anything for the artist.
      </p>

      {metrics ? <GatePanel m={metrics} /> : null}
      {note ? <p className="mt-6 rounded-ap border border-line bg-bg px-4 py-3 text-sm text-ink-soft">{note}</p> : null}
      {error ? <p className="mt-6 text-sm text-red-800" role="alert">{error}</p> : null}

      {loaded && !error && checks.length === 0 && !note ? <p className="mt-8 text-sm text-ink-soft">No requests yet. Share /royalty-check with your first 15 artists.</p> : null}
      <ul className="mt-8 space-y-3">
        {checks.map((c) => <CheckCard key={c.id} check={c} onSaved={() => void load()} />)}
      </ul>
    </div>
  );
}
