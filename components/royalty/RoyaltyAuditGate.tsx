"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle, Circle, Lock, WarningCircle } from "@phosphor-icons/react";
import {
  auditAccessForTier,
  buildAuditExport,
  buildAuditPreview,
  buildRecoveryPlan,
  canExportAudit,
  canViewRecoveryPlan,
  loadAuditAnswers,
  saveAuditAnswers,
  EMPTY_AUDIT_ANSWERS,
  ROUTE_STATUS_OPTIONS,
  type AuditAnswers,
} from "@/lib/activation/audit-gate";
import { emitActivationEvent } from "@/lib/activation/events";
import { PRO_OPTIONS, SPLITS_OPTIONS, YES_NO_UNSURE } from "@/lib/royalty-check/check";
import { ALL_ACCESS_PRICE_CENTS, ALL_ACCESS_SLUG, formatPriceCents } from "@/lib/products";
import { CheckoutButton } from "@/components/billing/CheckoutButton";
import type { Tier } from "@/lib/tiers";

/**
 * "Get paid" audit gate (WS3, Erin enhancement): the royalty coverage audit
 * in Erin Mitten's structure. Step 1 confirm artist identity, step 2 rebuild
 * the catalog from the artist's own entries, step 3 check seven collection
 * routes, step 4 self-reported cross-registry mismatch checks, step 5 the
 * report with deadline cases first. The free preview is the gap scan plus
 * an estimate only from numbers the artist entered. The recovery plan and
 * the export are the paid gate. These are self-reported checks from the
 * artist's answers: no live registry lookups are run or claimed, because
 * registry connectors do not exist in this surface yet.
 */

const STARTED_KEY = "ap-audit-started-sent";
const COMPLETED_KEY = "ap-audit-completed-sent";

const STATUS_STYLE: Record<string, { label: string; className: string }> = {
  ok: { label: "Looks set up", className: "text-emerald-600" },
  at_risk: { label: "Needs attention", className: "text-brand" },
  unknown: { label: "Needs checking", className: "text-gold-ink" },
  unchecked: { label: "Not answered yet", className: "text-ink-faint" },
};

const ROUTE_STYLE: Record<string, { label: string; className: string }> = {
  registered: { label: "Registered", className: "text-emerald-600" },
  not_registered: { label: "Not registered", className: "text-brand" },
  unsure: { label: "Not sure", className: "text-gold-ink" },
  unchecked: { label: "Not answered yet", className: "text-ink-faint" },
};

const MISMATCH_STYLE: Record<string, { label: string; className: string }> = {
  flagged: { label: "Flagged", className: "text-brand" },
  clear: { label: "Clear on your answers", className: "text-emerald-600" },
  unchecked: { label: "Not checked yet", className: "text-ink-faint" },
};

const inputClass = "mt-1 w-full rounded-ap border border-line bg-bg px-3 py-2 text-sm font-normal text-ink";

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly { id: string; label: string }[];
}) {
  return (
    <label className="block text-sm font-semibold text-ink">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
        <option value="">Pick one</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function StepHeading({ n, title, detail }: { n: number; title: string; detail: string }) {
  return (
    <div className="mt-5 first:mt-4">
      <h3 className="text-sm font-bold text-ink">
        Step {n}: {title}
      </h3>
      <p className="text-xs leading-relaxed text-ink-soft">{detail}</p>
    </div>
  );
}

export function RoyaltyAuditGate({
  tier,
  artistName = "",
  onAnswersChange,
}: {
  tier: Tier;
  artistName?: string;
  onAnswersChange?: (a: AuditAnswers) => void;
}) {
  const [answers, setAnswers] = useState<AuditAnswers>({ ...EMPTY_AUDIT_ANSWERS });
  const [loaded, setLoaded] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    const stored = loadAuditAnswers(typeof window !== "undefined" ? window.localStorage : null);
    setAnswers(stored);
    setLoaded(true);
    onAnswersChange?.(stored);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const preview = useMemo(() => buildAuditPreview(answers), [answers]);
  const access = auditAccessForTier(tier);
  const exportText = useMemo(
    () => (access === "full" ? buildAuditExport(answers, artistName) : null),
    [access, answers, artistName],
  );
  const plan = useMemo(() => (canViewRecoveryPlan(tier, answers) ? buildRecoveryPlan(answers) : []), [tier, answers]);

  function update(patch: Partial<AuditAnswers>) {
    const next = { ...answers, ...patch };
    setAnswers(next);
    saveAuditAnswers(window.localStorage, next);
    onAnswersChange?.(next);
    try {
      if (!startedRef.current && !sessionStorage.getItem(STARTED_KEY)) {
        startedRef.current = true;
        sessionStorage.setItem(STARTED_KEY, "1");
        emitActivationEvent("audit_started", { source: "home" });
      }
      if (buildAuditPreview(next).complete && !sessionStorage.getItem(COMPLETED_KEY)) {
        sessionStorage.setItem(COMPLETED_KEY, "1");
        const p = buildAuditPreview(next);
        emitActivationEvent("audit_completed", { at_risk: p.atRisk, unknown: p.unknown });
      }
    } catch {
      /* event flags are best effort */
    }
  }

  function downloadExport() {
    if (!exportText) return;
    const blob = new Blob([exportText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "royalty-health-check.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!loaded) return null;

  return (
    <section className="rounded-ap border border-line bg-card p-5 shadow-ap" aria-label="Royalty Health Check">
      <h2 className="font-display text-lg font-bold text-ink">Royalty coverage audit: get paid</h2>
      <p className="mt-1 text-sm leading-relaxed text-ink-soft">
        Five steps, built only from your answers and the songs you enter: confirm your identity, rebuild your
        catalog, check seven collection routes, run the mismatch checks, then read the report with deadline cases
        first. These are self-reported checks. No live registry lookups are run, because registry connectors do
        not exist here yet, and nothing is filed for you.
      </p>

      <StepHeading n={1} title="Confirm artist identity" detail="The legal and writer names your registrations sit under. Registries pay the name on file." />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-ink">
          Legal name on your registrations
          <input
            value={answers.legalName ?? ""}
            onChange={(e) => update({ legalName: e.target.value })}
            className={inputClass}
            placeholder="Your legal name"
          />
        </label>
        <Select
          label="Is that the exact name on every registry account?"
          value={answers.identityConfirmed ?? ""}
          onChange={(v) => update({ identityConfirmed: v as AuditAnswers["identityConfirmed"] })}
          options={YES_NO_UNSURE}
        />
      </div>

      <StepHeading n={2} title="Rebuild your catalog" detail="Your works list comes from your own entries only. One song per line: title, then co-writers and ISRC if you have them, separated by a vertical bar." />
      <div className="mt-3 grid gap-3">
        <label className="block text-sm font-semibold text-ink">
          Your songs
          <textarea
            value={answers.catalogText ?? ""}
            onChange={(e) => update({ catalogText: e.target.value })}
            className={inputClass}
            rows={3}
            placeholder={"Song title | Co-writer names | ISRC"}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select label="Songs registered as works with your PRO?" value={answers.worksRegistered} onChange={(v) => update({ worksRegistered: v as AuditAnswers["worksRegistered"] })} options={YES_NO_UNSURE} />
          <Select label="Signed split sheets for co-writes?" value={answers.splits} onChange={(v) => update({ splits: v as AuditAnswers["splits"] })} options={SPLITS_OPTIONS} />
          <label className="block text-sm font-semibold text-ink">
            Your plays (from your distributor)
            <input
              type="number"
              min="0"
              value={answers.estimatePlays ?? ""}
              onChange={(e) => update({ estimatePlays: e.target.value === "" ? null : Number(e.target.value) })}
              className={inputClass}
              placeholder="For the estimate only"
            />
          </label>
          <label className="block text-sm font-semibold text-ink">
            Your per play rate (from your own statement)
            <input
              type="number"
              min="0"
              step="any"
              value={answers.estimateRatePerPlayUsd ?? ""}
              onChange={(e) => update({ estimateRatePerPlayUsd: e.target.value === "" ? null : Number(e.target.value) })}
              className={inputClass}
              placeholder="For the estimate only"
            />
          </label>
        </div>
        <p className="text-xs leading-relaxed text-ink-soft">
          {preview.catalog.workCount > 0
            ? `${preview.catalog.workCount} work${preview.catalog.workCount === 1 ? "" : "s"} in your catalog from your entries.`
            : "No songs entered yet, so the catalog and ID code checks have nothing to work from."}
        </p>
      </div>

      <StepHeading n={3} title="Check each collection route" detail="Seven routes, each a checklist item with the status you report: registered, not registered, or not sure. SoundExchange and the PRO routes are time sensitive, because their retroactivity windows are limited." />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Select label="Your PRO (covers ASCAP and BMI below)" value={answers.pro} onChange={(v) => update({ pro: v as AuditAnswers["pro"] })} options={PRO_OPTIONS} />
        <Select label="Registered with The MLC?" value={answers.mlc} onChange={(v) => update({ mlc: v as AuditAnswers["mlc"] })} options={YES_NO_UNSURE} />
        <Select label="Registered with SoundExchange?" value={answers.soundexchange} onChange={(v) => update({ soundexchange: v as AuditAnswers["soundexchange"] })} options={YES_NO_UNSURE} />
        <Select label="Registered with the AFM & SAG-AFTRA Fund?" value={answers.afmSagAftra ?? ""} onChange={(v) => update({ afmSagAftra: v as AuditAnswers["afmSagAftra"] })} options={ROUTE_STATUS_OPTIONS} />
        <Select label="Registered with PPL?" value={answers.ppl ?? ""} onChange={(v) => update({ ppl: v as AuditAnswers["ppl"] })} options={ROUTE_STATUS_OPTIONS} />
        <Select label="Registered with PRS?" value={answers.prs ?? ""} onChange={(v) => update({ prs: v as AuditAnswers["prs"] })} options={ROUTE_STATUS_OPTIONS} />
      </div>

      <StepHeading n={4} title="Cross-registry mismatch checks" detail="Self-reported checks for the mismatches that strand royalties: writer name spellings, split shares, and missing ID codes." />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Select label="Does your writer name appear differently across registries?" value={answers.writerNamesDiffer ?? ""} onChange={(v) => update({ writerNamesDiffer: v as AuditAnswers["writerNamesDiffer"] })} options={YES_NO_UNSURE} />
        <label className="block text-sm font-semibold text-ink">
          Writer name spellings you have used, separated by commas
          <input
            value={answers.writerNamesText ?? ""}
            onChange={(e) => update({ writerNamesText: e.target.value })}
            className={inputClass}
            placeholder="Optional"
          />
        </label>
        <label className="block text-sm font-semibold text-ink">
          Shares for one co-write, separated by commas
          <input
            value={answers.splitSharesText ?? ""}
            onChange={(e) => update({ splitSharesText: e.target.value })}
            className={inputClass}
            placeholder="Example: 50, 50"
          />
        </label>
        <Select label="Are any songs missing ISWC or ISRC codes?" value={answers.idCodesMissing ?? ""} onChange={(v) => update({ idCodesMissing: v as AuditAnswers["idCodesMissing"] })} options={YES_NO_UNSURE} />
      </div>

      <StepHeading n={5} title="Report, deadline cases first" detail="The free preview below is the gap scan. The recovery plan and the downloadable export are the full audit." />
      <div className="mt-3 rounded-ap border border-line bg-bg p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">
          Free preview, gap scan · {preview.answered} of {preview.total} core answers in
        </p>
        <p className="mt-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">Collection routes</p>
        <ul className="mt-2 space-y-2">
          {preview.routes.map((r) => {
            const style = ROUTE_STYLE[r.status];
            return (
              <li key={r.id} className="flex items-start justify-between gap-3 text-sm">
                <span>
                  <span className="font-semibold text-ink">{r.name}</span>
                  {r.timeSensitive && <span className="ml-2 rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-bold text-gold-ink">Time sensitive</span>}
                  <span className="block text-xs text-ink-soft">{r.pays}</span>
                  {r.timeSensitive && r.status !== "registered" && <span className="block text-xs text-ink-soft">{r.timeNote}</span>}
                </span>
                <span className={`flex shrink-0 items-center gap-1 text-xs font-semibold ${style.className}`}>
                  {r.status === "registered" ? (
                    <CheckCircle className="h-4 w-4" weight="fill" aria-hidden />
                  ) : r.status === "not_registered" ? (
                    <WarningCircle className="h-4 w-4" weight="fill" aria-hidden />
                  ) : (
                    <Circle className="h-4 w-4" aria-hidden />
                  )}
                  {style.label}
                </span>
              </li>
            );
          })}
          <li className="flex items-start justify-between gap-3 text-sm">
            <span>
              <span className="font-semibold text-ink">Works registered with your PRO</span>
              <span className="block text-xs text-ink-soft">Every song registered as a work, with co-writers and shares.</span>
            </span>
            <span className={`shrink-0 text-xs font-semibold ${STATUS_STYLE[preview.works.status].className}`}>
              {STATUS_STYLE[preview.works.status].label}
            </span>
          </li>
        </ul>
        <p className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">Mismatch checks</p>
        <ul className="mt-2 space-y-2">
          {preview.mismatches.map((m) => (
            <li key={m.id} className="flex items-start justify-between gap-3 text-sm">
              <span>
                <span className="font-semibold text-ink">{m.title}</span>
                <span className="block text-xs text-ink-soft">{m.finding}</span>
              </span>
              <span className={`shrink-0 text-xs font-semibold ${MISMATCH_STYLE[m.status].className}`}>{MISMATCH_STYLE[m.status].label}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">Estimate</p>
        <p className="mt-1 text-sm leading-relaxed text-ink-soft">{preview.estimate.text}</p>
      </div>

      {preview.complete && access === "preview" && (
        <div className="mt-4 rounded-ap border border-gold/50 bg-gold-soft/40 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Lock className="h-4 w-4 text-brand" aria-hidden /> Your gap scan is done. The recovery plan is a member moment.
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">
            All-Access unlocks the filings and recovery plan for every gap above, ordered deadline cases first so
            the time sensitive SoundExchange and PRO cases come before the rest, plus a downloadable audit you can
            hand to a collaborator or admin. {formatPriceCents(ALL_ACCESS_PRICE_CENTS)}/yr, billed annually, cancel
            anytime. The gap scan stays free forever, and the standalone Royalty Health Check at{" "}
            <Link href="/royalty-check" className="font-semibold text-brand hover:underline">
              /royalty-check
            </Link>{" "}
            stays free too.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <CheckoutButton
              slug={ALL_ACCESS_SLUG}
              label="Unlock the full audit"
              className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
            />
            <Link href="/pricing" className="text-sm font-semibold text-brand hover:underline">
              See what All-Access includes
            </Link>
          </div>
        </div>
      )}

      {preview.complete && access === "full" && (
        <div className="mt-4 rounded-ap border border-line bg-bg p-4">
          <p className="text-sm font-semibold text-ink">Your recovery plan, deadline cases first</p>
          {plan.length === 0 ? (
            <p className="mt-2 text-sm text-ink-soft">No actions on your answers. Every route you reported is registered and no mismatches were flagged.</p>
          ) : (
            <ol className="mt-2 list-decimal space-y-2.5 pl-5">
              {plan.map((item) => (
                <li key={item.id} className="text-sm">
                  <span className="font-semibold text-ink">{item.title}</span>
                  {item.timeSensitive && <span className="ml-2 rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-bold text-gold-ink">Time sensitive, deadline case</span>}
                  <span className="block text-xs leading-relaxed text-ink-soft">{item.action}</span>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-4 text-sm font-semibold text-ink">Your full audit</p>
          <ul className="mt-2 space-y-2.5">
            {preview.streams.map((s) => (
              <li key={s.id} className="text-sm">
                <span className="font-semibold text-ink">{s.title}:</span>{" "}
                <span className="text-ink-soft">{s.finding}</span>
                {s.fix && <span className="block text-xs leading-relaxed text-ink-soft">Next step: {s.fix}</span>}
              </li>
            ))}
            <li className="text-sm">
              <span className="font-semibold text-ink">Works registered:</span>{" "}
              <span className="text-ink-soft">{preview.works.finding}</span>
              {preview.works.fix && (
                <span className="block text-xs leading-relaxed text-ink-soft">Next step: {preview.works.fix}</span>
              )}
            </li>
          </ul>
          {canExportAudit(tier, answers) && exportText && (
            <button
              type="button"
              onClick={downloadExport}
              className="mt-3 rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
            >
              Download audit (.txt)
            </button>
          )}
        </div>
      )}
    </section>
  );
}
