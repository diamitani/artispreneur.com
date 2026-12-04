"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CheckCircle, MusicNotes, PencilSimple, ShieldCheck, Sparkle, Warning } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  CONTRACT_DISCLAIMER,
  IDENTITY_LABELS,
  SPLIT_CONTRACTS,
  type BusinessIdentity,
  type Counterparty,
  type DealTerms,
} from "@/lib/contracts/prefill";
import type { RiskSeverity } from "@/lib/contracts/library";
import { IdentityFields } from "./IdentityForm";

export interface BuilderTemplate {
  id: string;
  title: string;
  summary: string;
  parties: string[];
  rightsAffected: string[];
  moneyFields: string[];
  riskFlags: { severity: RiskSeverity; text: string }[];
  intakeQuestions: string[];
  trackLinked: boolean;
}

export interface BuilderTrack {
  id: string;
  title: string;
  isrc: string | null;
  splitCount: number;
}

const SEVERITY: Record<RiskSeverity, { label: string; dot: string }> = {
  red: { label: "Walk away or renegotiate", dot: "bg-brand" },
  yellow: { label: "Check carefully", dot: "bg-gold" },
  green: { label: "Good practice", dot: "bg-success" },
};

const field = "ap-input mt-1.5 w-full";

export default function ContractBuilder({
  template,
  identity,
  identityFromVault,
  folder = null,
  defaultCounterparty,
  defaultSide,
  terms: initialTerms,
  tracks,
  rightsLabels,
}: {
  template: BuilderTemplate;
  identity: BusinessIdentity;
  /** How many identity fields came from the Vault (shown as reassurance). */
  identityFromVault: number;
  /** The section the new contract is filed in (picked before starting), if any. */
  folder?: { id: string; name: string } | null;
  /** Carried over from a contact record, to pre-fill who the contract is with. */
  defaultCounterparty?: string;
  defaultSide: number;
  terms: DealTerms;
  tracks: BuilderTrack[];
  rightsLabels: Record<string, string>;
}) {
  const router = useRouter();
  const [side, setSide] = useState(defaultSide);
  const [you, setYou] = useState(identity);
  // Open the editor when the Vault is thin or the legal name (who signs) is missing.
  const [editingYou, setEditingYou] = useState(identityFromVault < 3 || !identity.legalName);
  const [saveIdentity, setSaveIdentity] = useState(true);
  const [cp, setCp] = useState<Counterparty>({ name: defaultCounterparty ?? "", company: "", email: "", address: "" });
  const [terms, setTerms] = useState(initialTerms);
  const [trackId, setTrackId] = useState("");
  const [answers, setAnswers] = useState<string[]>(template.intakeQuestions.map(() => ""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const other = side === 0 ? 1 : 0;
  const track = tracks.find((t) => t.id === trackId) ?? null;
  const showsSplits = SPLIT_CONTRACTS.has(template.id);
  const youSummary = useMemo(
    () =>
      (["legalName", "entityName", "email", "state", "proAffiliation"] as const)
        .filter((f) => you[f])
        .map((f) => ({ label: IDENTITY_LABELS[f], value: you[f] })),
    [you],
  );

  function pickTrack(id: string) {
    setTrackId(id);
    const t = tracks.find((x) => x.id === id);
    if (t) setTerms((prev) => ({ ...prev, workTitle: t.title, isrc: t.isrc ?? prev.isrc }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!you.legalName.trim() && !you.stageName.trim()) {
      setEditingYou(true);
      setError("Add your legal name so the contract names you correctly.");
      return;
    }
    setBusy(true);
    setError("");
    const res = await fetch("/api/vault/contracts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        templateId: template.id,
        yourSide: side,
        you,
        counterparty: cp,
        terms,
        answers,
        trackId: trackId || null,
        includeSplits: showsSplits,
        saveIdentity,
        folderId: folder?.id ?? null,
      }),
    }).catch(() => null);
    const body = (await res?.json().catch(() => null)) as { id?: string; error?: string } | null;
    if (!res?.ok || !body?.id) {
      setError(body?.error ?? "Couldn't create the contract. Check your connection and try again.");
      setBusy(false);
      return;
    }
    router.push(`/app/contracts/${body.id}?new=1`);
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-6">
        {/* 1. Side */}
        <section className="ap-card p-5 sm:p-6" aria-labelledby="step-side">
          <h2 id="step-side" className="font-display text-lg font-bold text-ink">
            <span className="mr-2 text-brand">1</span>Which side are you?
          </h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-labelledby="step-side">
            {template.parties.slice(0, 2).map((p, i) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={side === i}
                onClick={() => setSide(i)}
                className={cn(
                  "flex items-center gap-3 rounded-ap border px-4 py-3 text-left text-sm font-semibold transition-colors",
                  side === i ? "border-brand bg-emerald-50 text-ink" : "border-line bg-card text-ink-soft hover:border-ink",
                )}
              >
                <span className={cn("grid h-5 w-5 place-items-center rounded-full border", side === i ? "border-brand" : "border-line")}>
                  {side === i && <span className="h-2.5 w-2.5 rounded-full bg-brand" />}
                </span>
                I’m the {p}
              </button>
            ))}
          </div>
        </section>

        {/* 2. You */}
        <section className="ap-card p-5 sm:p-6" aria-labelledby="step-you">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="step-you" className="font-display text-lg font-bold text-ink">
                <span className="mr-2 text-brand">2</span>You, the {template.parties[side]}
              </h2>
              {identityFromVault > 0 && (
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-success">
                  <CheckCircle className="h-4 w-4" weight="fill" /> {identityFromVault} details filled from your saved business details
                </p>
              )}
            </div>
            {!editingYou && (
              <button type="button" onClick={() => setEditingYou(true)} className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                <PencilSimple className="h-4 w-4" /> Edit
              </button>
            )}
          </div>
          {editingYou ? (
            <div className="mt-5 space-y-4">
              <IdentityFields value={you} onChange={setYou} idPrefix="you" />
              <label className="flex items-center gap-2 text-sm text-ink">
                <input type="checkbox" checked={saveIdentity} onChange={(e) => setSaveIdentity(e.target.checked)} className="h-4 w-4 accent-[var(--ap-brand)]" />
                Save these business details for next time
              </label>
            </div>
          ) : (
            <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {youSummary.map((r) => (
                <div key={r.label} className="min-w-0">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">{r.label}</dt>
                  <dd className="mt-0.5 truncate text-sm text-ink">{r.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        {/* 3. Other party */}
        <section className="ap-card p-5 sm:p-6" aria-labelledby="step-them">
          <h2 id="step-them" className="font-display text-lg font-bold text-ink">
            <span className="mr-2 text-brand">3</span>The {template.parties[other]}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {(
              [
                ["name", "Full legal name", "name"],
                ["company", "Company (if any)", "organization"],
                ["email", "Email for notices", "email"],
                ["address", "Address", "street-address"],
              ] as const
            ).map(([k, label, ac]) => (
              <label key={k} className="block">
                <span className="text-sm font-semibold text-ink">{label}</span>
                <input
                  value={cp[k]}
                  onChange={(e) => setCp({ ...cp, [k]: e.target.value })}
                  maxLength={k === "address" ? 300 : 200}
                  autoComplete={`section-other ${ac}`}
                  type={k === "email" ? "email" : "text"}
                  className={field}
                />
              </label>
            ))}
          </div>
        </section>

        {/* 4. Deal */}
        <section className="ap-card p-5 sm:p-6" aria-labelledby="step-deal">
          <h2 id="step-deal" className="font-display text-lg font-bold text-ink">
            <span className="mr-2 text-brand">4</span>The deal
          </h2>
          {template.trackLinked && (
            <div className="mt-4 rounded-ap border border-line bg-muted p-4">
              <label className="block">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <MusicNotes className="h-4 w-4 text-brand" /> Pick a song from your catalog
                </span>
                {tracks.length ? (
                  <select value={trackId} onChange={(e) => pickTrack(e.target.value)} className={field}>
                    <option value="">Not from my catalog</option>
                    {tracks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                        {t.isrc ? ` · ${t.isrc}` : ""}
                        {t.splitCount ? ` · ${t.splitCount} collaborators` : ""}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="mt-1 block text-sm text-ink-soft">
                    No tracks yet. <a href="/app/catalog/upload" className="font-semibold text-brand hover:underline">Add one</a> and its title, ISRC and splits fill in here.
                  </span>
                )}
              </label>
              {track && showsSplits && (
                <p className="mt-2 text-sm text-ink-soft">
                  {track.splitCount
                    ? `${track.splitCount} collaborators and their splits will go into Schedule A.`
                    : "This track has no splits saved yet. Add them in your catalog, or fill the table in the contract."}
                </p>
              )}
            </div>
          )}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-semibold text-ink">Effective date</span>
              <input type="date" value={terms.effectiveDate} onChange={(e) => setTerms({ ...terms, effectiveDate: e.target.value })} className={field} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-ink">Governing law (state)</span>
              <input value={terms.governingState} onChange={(e) => setTerms({ ...terms, governingState: e.target.value })} placeholder="e.g. Georgia" maxLength={80} className={field} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-ink">Song / project title</span>
              <input value={terms.workTitle} onChange={(e) => setTerms({ ...terms, workTitle: e.target.value })} maxLength={200} className={field} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-ink">ISRC</span>
              <input value={terms.isrc} onChange={(e) => setTerms({ ...terms, isrc: e.target.value.toUpperCase() })} maxLength={20} placeholder="Optional" className={field} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-ink">Fee or payment</span>
              <input value={terms.fee} onChange={(e) => setTerms({ ...terms, fee: e.target.value })} maxLength={200} placeholder="e.g. $500 flat, or 3 points" className={field} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-ink">Term</span>
              <input value={terms.term} onChange={(e) => setTerms({ ...terms, term: e.target.value })} maxLength={200} placeholder="e.g. 2 years, or one show" className={field} />
            </label>
          </div>
        </section>

        {/* 5. Questions */}
        {template.intakeQuestions.length > 0 && (
          <section className="ap-card p-5 sm:p-6" aria-labelledby="step-q">
            <h2 id="step-q" className="font-display text-lg font-bold text-ink">
              <span className="mr-2 text-brand">5</span>A few deal questions
            </h2>
            <p className="mt-1 text-sm text-ink-soft">Answer what you know. Your answers go into a schedule attached to the contract. Skip any you’re unsure of.</p>
            <div className="mt-4 space-y-4">
              {template.intakeQuestions.map((q, i) => (
                <label key={q} className="block">
                  <span className="text-sm font-semibold text-ink">{q}</span>
                  <textarea
                    value={answers[i]}
                    onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))}
                    rows={2}
                    maxLength={1200}
                    className={field}
                  />
                </label>
              ))}
            </div>
          </section>
        )}

        {error && (
          <p role="alert" className="rounded-ap border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button type="submit" size="lg" disabled={busy}>
            <Sparkle className="h-5 w-5" weight="fill" /> {busy ? "Creating…" : "Create my contract"}
          </Button>
          <p className="text-xs text-ink-faint">Saved privately as a draft{folder ? ` in your “${folder.name}” section` : ""}. You can edit everything after.</p>
        </div>
      </div>

      {/* Sidebar: what this affects + risk flags */}
      <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        <div className="ap-card p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">What this affects</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {template.rightsAffected.map((r) => (
              <span key={r} className="rounded-full border border-line bg-muted px-2.5 py-0.5 text-xs font-semibold text-ink-soft">
                {rightsLabels[r] ?? r}
              </span>
            ))}
          </div>
          {template.moneyFields.length > 0 && (
            <>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">Money</p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-ink-soft">
                {template.moneyFields.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </>
          )}
        </div>
        {template.riskFlags.length > 0 && (
          <div className="ap-card p-5">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
              <Warning className="h-3.5 w-3.5" /> Watch for
            </p>
            <ul className="mt-3 space-y-3">
              {template.riskFlags.map((f) => (
                <li key={f.text} className="flex gap-2.5 text-sm">
                  <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", SEVERITY[f.severity].dot)} aria-hidden />
                  <span>
                    <span className="sr-only">{SEVERITY[f.severity].label}: </span>
                    <span className="text-ink">{f.text.charAt(0).toUpperCase() + f.text.slice(1)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="flex items-start gap-2 px-1 text-xs text-ink-faint">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /> {CONTRACT_DISCLAIMER}
        </p>
      </aside>
    </form>
  );
}
