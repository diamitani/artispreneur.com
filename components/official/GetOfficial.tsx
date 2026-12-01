"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowSquareOut,
  CaretDown,
  CheckCircle,
  Circle,
  Clock,
  Confetti,
  EnvelopeSimple,
  LockSimple,
  Warning,
} from "@phosphor-icons/react";
import {
  EIN_PREP,
  IRS_HOURS_TEXT,
  OFFICIAL_DISCLAIMER,
  goHref,
  irsEinStatus,
  isValidEmail,
  isValidJourneyId,
  journeyProgress,
  orderedSteps,
  partnersFor,
  type JourneyStep,
  type Partner,
  type Path,
  type StepId,
} from "@/lib/official/journey";
import { STATE_OFFICES } from "@/lib/label/state-offices";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "artispreneur:official:v1";

interface Saved {
  journeyId: string;
  path: Path;
  done: StepId[];
  email: string;
  stateCode: string;
  /** Last partner clicked per step, so "I did it" credits the right service. */
  partners: Partial<Record<StepId, string>>;
  started: boolean;
}

function newId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `j-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function load(): Saved {
  const empty: Saved = { journeyId: newId(), path: "sole-prop", done: [], email: "", stateCode: "", partners: {}, started: false };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const p = JSON.parse(raw) as Partial<Saved>;
    return {
      journeyId: isValidJourneyId(p.journeyId) ? p.journeyId : empty.journeyId,
      path: p.path === "company" ? "company" : "sole-prop",
      done: Array.isArray(p.done) ? (p.done.filter((s) => typeof s === "string") as StepId[]) : [],
      email: typeof p.email === "string" ? p.email : "",
      stateCode: typeof p.stateCode === "string" ? p.stateCode : "",
      partners: p.partners && typeof p.partners === "object" ? p.partners : {},
      started: Boolean(p.started),
    };
  } catch {
    return empty;
  }
}

function post(body: Record<string, unknown>) {
  return fetch("/api/official", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  });
}

export function GetOfficial() {
  const [s, setS] = useState<Saved | null>(null);
  const [open, setOpen] = useState<StepId | "none" | null>(null);
  const [einCount, setEinCount] = useState(0);
  const [irs, setIrs] = useState(() => irsEinStatus());
  const [emailInput, setEmailInput] = useState("");
  const [emailState, setEmailState] = useState<"idle" | "saving" | "error">("idle");
  const [emailError, setEmailError] = useState("");
  const [justDone, setJustDone] = useState<StepId | null>(null);

  // Load from the device, adopt a ?j= resume link, and register the journey once.
  useEffect(() => {
    const saved = load();
    const params = new URLSearchParams(window.location.search);
    const fromLink = params.get("j");
    if (isValidJourneyId(fromLink) && fromLink !== saved.journeyId) {
      saved.journeyId = fromLink;
      saved.done = [];
      saved.started = true;
    }
    const pathParam = params.get("path");
    if (pathParam === "company" || pathParam === "sole-prop") saved.path = pathParam;
    const needsStart = !saved.started;
    saved.started = true;
    setS(saved);

    fetch(`/api/official?j=${encodeURIComponent(saved.journeyId)}`)
      .then((r) => r.json())
      .then((d: { steps?: StepId[]; path?: Path | null; einCount?: number }) => {
        setEinCount(d.einCount ?? 0);
        if (d.steps?.length || d.path) {
          setS((prev) =>
            prev
              ? {
                  ...prev,
                  done: Array.from(new Set([...prev.done, ...(d.steps ?? [])])),
                  path: fromLink && d.path ? d.path : prev.path,
                }
              : prev,
          );
        }
      })
      .catch(() => undefined);

    if (needsStart) {
      let source = params.get("from") || "direct";
      try {
        if (!params.get("from") && document.referrer) source = new URL(document.referrer).pathname.slice(0, 40);
      } catch {
        /* bad referrer: keep "direct" */
      }
      post({ journeyId: saved.journeyId, action: "start", path: saved.path, source: source.slice(0, 40) }).catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    if (!s) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    } catch {
      /* private window: still works, just won't remember */
    }
  }, [s]);

  useEffect(() => {
    const t = window.setInterval(() => setIrs(irsEinStatus()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  const done = useMemo(() => new Set(s?.done ?? []), [s?.done]);
  const path: Path = s?.path ?? "sole-prop";
  const steps = useMemo(() => orderedSteps(path), [path]);
  const progress = useMemo(() => journeyProgress(path, done), [path, done]);
  const activeStep = open === null ? progress.next : open;

  const setPath = (p: Path) => {
    setS((prev) => (prev ? { ...prev, path: p } : prev));
    setOpen(null);
    if (s) post({ journeyId: s.journeyId, action: "profile", path: p }).catch(() => undefined);
  };

  const notePartner = useCallback((step: StepId, partnerId: string) => {
    setS((prev) => (prev ? { ...prev, partners: { ...prev.partners, [step]: partnerId } } : prev));
  }, []);

  const toggleDone = (step: StepId) => {
    if (!s) return;
    const isDone = done.has(step);
    const next = isDone ? s.done.filter((x) => x !== step) : [...s.done, step];
    setS({ ...s, done: next });
    setJustDone(isDone ? null : step);
    if (!isDone) setOpen(null);
    post({ journeyId: s.journeyId, action: isDone ? "undo" : "complete", step, partner: s.partners[step] }).catch(() => undefined);
  };

  const saveEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!s) return;
    const email = emailInput.trim();
    if (!isValidEmail(email)) {
      setEmailState("error");
      setEmailError("That email doesn't look right.");
      return;
    }
    setEmailState("saving");
    try {
      const res = await post({ journeyId: s.journeyId, action: "email", email, steps: s.done, path });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        setEmailState("error");
        setEmailError(d.error ?? "Couldn't save right now. Try again.");
        return;
      }
      setS({ ...s, email });
      setEmailState("idle");
    } catch {
      setEmailState("error");
      setEmailError("Couldn't save right now. Try again.");
    }
  };

  if (!s) {
    return <div className="h-96 animate-pulse rounded-ap border border-line bg-card" aria-busy="true" aria-label="Loading your checklist" />;
  }

  const allDone = progress.done === progress.total;
  const showEmailAfterStep = justDone && !s.email;

  return (
    <div className="space-y-6">
      {/* Progress */}
      <div className="rounded-ap border border-line bg-card p-5 shadow-ap">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold text-ink">Your progress</p>
          <p className="text-sm text-ink-soft" aria-live="polite">
            {progress.done} of {progress.total} steps done
          </p>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-elevated"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percent}
          aria-label="Get Official progress"
        >
          <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${progress.percent}%` }} />
        </div>
        <p className="mt-2 text-xs text-ink-faint">
          No account needed. {s.email ? `Saved to ${s.email}.` : "Saved on this device. Add your email below to keep it."}
          {einCount >= 25 && ` ${einCount.toLocaleString()} artists have gotten their EIN with Artispreneur.`}
        </p>
      </div>

      {/* Path */}
      <section aria-labelledby="path-h" className="rounded-ap border border-line bg-card p-5 shadow-ap sm:p-6">
        <h2 id="path-h" className="font-display text-xl font-bold text-ink">
          How are you starting?
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(
            [
              { p: "sole-prop", title: "Just me, keep it simple", body: "Sole proprietor. Get your EIN today. You can form an LLC later." },
              { p: "company", title: "Form an LLC or corporation", body: "Compare liability protection and its limits. Form with your state first if choosing this route, then check EIN requirements." },
            ] as const
          ).map((o) => (
            <button
              key={o.p}
              type="button"
              aria-pressed={path === o.p}
              onClick={() => setPath(o.p)}
              className={cn(
                "rounded-ap border p-4 text-left transition-colors",
                path === o.p ? "border-brand bg-brand/5 ring-1 ring-brand" : "border-line bg-elevated hover:border-ink-soft",
              )}
            >
              <span className="block font-semibold text-ink">{o.title}</span>
              <span className="mt-1 block text-sm text-ink-soft">{o.body}</span>
            </button>
          ))}
        </div>
      </section>

      {allDone && (
        <section className="ap-stage rounded-ap p-6 text-white" aria-live="polite">
          <Confetti className="h-8 w-8 text-gold" aria-hidden />
          <h2 className="mt-3 font-display text-2xl font-bold">You&apos;re officially in business.</h2>
          <p className="mt-2 text-[#e9e4da]">
            EIN, bank account, PRO and your tracks are all set. Keep your EIN letter, PRO membership and registrations in one place so you can
            find them when a label, venue or brand asks.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/signup?next=/app/vault" className="rounded-xl bg-gold px-5 py-3 font-semibold text-ink hover:brightness-95">
              Save my documents in the Artist Vault (free)
            </Link>
            <Link href="/intake" className="rounded-xl border border-white/30 px-5 py-3 font-semibold text-white hover:bg-white/10">
              Get my career plan
            </Link>
          </div>
        </section>
      )}

      <ol className="space-y-4">
        {steps.map((step, idx) => (
          <StepCard
            key={step.id}
            n={idx + 1}
            step={step}
            done={done.has(step.id)}
            expanded={activeStep === step.id}
            onToggleOpen={() => setOpen(activeStep === step.id ? "none" : step.id)}
            onDone={() => toggleDone(step.id)}
          >
            <StepBody
              step={step.id}
              path={path}
              journeyId={s.journeyId}
              entityDone={done.has("entity")}
              irs={irs}
              stateCode={s.stateCode}
              onState={(code) => {
                setS({ ...s, stateCode: code });
                post({ journeyId: s.journeyId, action: "profile", stateCode: code }).catch(() => undefined);
              }}
              onPartner={(id) => notePartner(step.id, id)}
            />
          </StepCard>
        ))}
      </ol>

      {/* Email capture: right after a step, or any time at the bottom */}
      {!s.email ? (
        <section
          id="save"
          className={cn("rounded-ap border p-5 sm:p-6", showEmailAfterStep ? "border-brand bg-brand/5" : "border-line bg-card")}
          aria-labelledby="save-h"
        >
          <EnvelopeSimple className="h-6 w-6 text-brand" aria-hidden />
          <h2 id="save-h" className="mt-2 font-display text-xl font-bold text-ink">
            {showEmailAfterStep ? "Nice work. Save your progress?" : "Save your progress (no account needed)"}
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            We&apos;ll email you a link to pick up where you left off on any device, plus your next step. No spam.
          </p>
          <form onSubmit={saveEmail} className="mt-4 flex flex-col gap-2 sm:flex-row">
            <label htmlFor="official-email" className="sr-only">
              Email
            </label>
            <input
              id="official-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
              value={emailInput}
              onChange={(e) => {
                setEmailInput(e.target.value);
                if (emailState === "error") setEmailState("idle");
              }}
              className="h-11 flex-1 rounded-[10px] border border-line bg-elevated px-3 text-sm text-ink focus:border-brand focus:outline-none"
            />
            <button
              type="submit"
              disabled={emailState === "saving"}
              className="h-11 rounded-[10px] bg-brand px-5 text-sm font-semibold text-white shadow-ap hover:bg-brand-deep disabled:opacity-60"
            >
              {emailState === "saving" ? "Saving…" : "Email me my progress"}
            </button>
          </form>
          {emailState === "error" && (
            <p className="mt-2 text-sm text-brand" role="alert">
              {emailError}
            </p>
          )}
        </section>
      ) : (
        <p className="rounded-ap border border-line bg-card p-4 text-sm text-ink-soft" role="status">
          <CheckCircle className="mr-1 inline h-4 w-4 text-emerald-600" weight="fill" aria-hidden />
          Progress saved to <span className="font-semibold text-ink">{s.email}</span>. Want everything in one place?{" "}
          <Link href="/signup?next=/official" className="font-semibold text-brand hover:underline">
            Create a free account
          </Link>
          .
        </p>
      )}

      <p className="text-xs leading-relaxed text-ink-faint">{OFFICIAL_DISCLAIMER}</p>
    </div>
  );
}

// ───────────────────────── pieces ─────────────────────────

function StepCard({
  n,
  step,
  done,
  expanded,
  onToggleOpen,
  onDone,
  children,
}: {
  n: number;
  step: JourneyStep;
  done: boolean;
  expanded: boolean;
  onToggleOpen: () => void;
  onDone: () => void;
  children: React.ReactNode;
}) {
  const bodyId = `step-${step.id}-body`;
  return (
    <li className={cn("rounded-ap border bg-card shadow-ap", expanded ? "border-brand/40" : "border-line")}>
      <button type="button" onClick={onToggleOpen} aria-expanded={expanded} aria-controls={bodyId} className="flex w-full items-start gap-4 p-5 text-left sm:p-6">
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold",
            done ? "bg-brand text-white" : "bg-brand/10 text-brand",
          )}
          aria-hidden
        >
          {done ? <CheckCircle className="h-5 w-5" weight="fill" /> : n}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-display text-xl font-bold text-ink">{step.title}</span>
            {step.optional && <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-soft">Optional</span>}
            {done && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Done</span>}
          </span>
          <span className="mt-1 block text-sm leading-relaxed text-ink-soft">{step.summary}</span>
          <span className="mt-2 block text-xs font-semibold uppercase tracking-[0.12em] text-ink-faint">
            {step.cost} · {step.time}
          </span>
        </span>
        <CaretDown className={cn("mt-2 h-5 w-5 shrink-0 text-ink-faint transition-transform", expanded && "rotate-180")} aria-hidden />
      </button>
      {expanded && (
        <div id={bodyId} className="border-t border-line px-5 pb-6 pt-5 sm:px-6">
          {children}
          <button
            type="button"
            onClick={onDone}
            aria-pressed={done}
            className={cn(
              "mt-6 inline-flex h-11 items-center gap-2 rounded-[10px] px-5 text-sm font-semibold transition-colors",
              done ? "border border-line text-ink-soft hover:text-ink" : "bg-ink text-white hover:bg-black",
            )}
          >
            {done ? <Circle className="h-4 w-4" aria-hidden /> : <CheckCircle className="h-4 w-4" weight="fill" aria-hidden />}
            {done ? "Mark as not done" : step.doneLabel}
          </button>
        </div>
      )}
    </li>
  );
}

function PartnerGrid({ partners, journeyId, onClick }: { partners: Partner[]; journeyId: string; onClick: (id: string) => void }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {partners.map((p) => (
        <li key={p.id}>
          <a
            href={goHref(p.id, journeyId)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onClick(p.id)}
            className="group flex h-full flex-col rounded-ap border border-line bg-elevated p-4 transition-colors hover:border-brand"
          >
            <span className="flex items-center justify-between gap-2">
              <span className="font-semibold text-ink">{p.name}</span>
              <ArrowSquareOut className="h-4 w-4 shrink-0 text-ink-faint group-hover:text-brand" aria-hidden />
            </span>
            <span className="mt-1 text-sm text-ink-soft">{p.blurb}</span>
            {p.kind === "free" && <span className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Official site · check terms</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}

function StepBody({
  step,
  path,
  journeyId,
  entityDone,
  irs,
  stateCode,
  onState,
  onPartner,
}: {
  step: StepId;
  path: Path;
  journeyId: string;
  entityDone: boolean;
  irs: { open: boolean; message: string };
  stateCode: string;
  onState: (code: string) => void;
  onPartner: (id: string) => void;
}) {
  if (step === "ein") {
    return (
      <div className="space-y-5">
        {path === "company" && !entityDone && (
          <p className="flex gap-2 rounded-ap border border-gold/50 bg-gold-soft p-3 text-sm text-ink">
            <Warning className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            Form your LLC or corporation with the state first (the step above). The IRS says applying before the state approves you can delay
            your EIN.
          </p>
        )}
        <p className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold", irs.open ? "bg-emerald-50 text-emerald-700" : "bg-muted text-ink-soft")}>
          <Clock className="h-4 w-4" aria-hidden />
          IRS online application: {irs.message}
        </p>
        <div>
          <p className="text-sm font-semibold text-ink">Have the non-sensitive answers you can confirm ready. Enter tax IDs only on the applicable official IRS form:</p>
          <ol className="mt-3 space-y-2.5">
            {EIN_PREP.map((item, i) => (
              <li key={item.q} className="flex gap-3 text-sm">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-ink-soft">{i + 1}</span>
                <span>
                  <span className="font-semibold text-ink">{item.q}</span>
                  <span className="block text-ink-soft">{item.tip}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <p className="flex gap-2 rounded-ap bg-elevated p-3 text-sm text-ink-soft">
          <LockSimple className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden />
          You&apos;ll type your Social Security number only on IRS.gov. Artispreneur never asks for it and never sees it. One EIN per person per day.
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href={goHref("irs-ein", journeyId)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onPartner("irs-ein")}
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand px-6 font-semibold text-white shadow-ap hover:bg-brand-deep"
          >
            Apply free on IRS.gov
            <ArrowSquareOut className="h-4 w-4" aria-hidden />
          </a>
          <a
            href={goHref("irs-ein-info", journeyId)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 items-center gap-2 rounded-xl border border-line px-5 text-sm font-semibold text-ink-soft hover:text-ink"
          >
            IRS rules and other ways to apply
          </a>
        </div>
        <p className="text-xs text-ink-faint">
          Hours: {IRS_HOURS_TEXT}. Check the IRS site for current availability. If issued an EIN, save your confirmation letter securely. Your bank may request it.
        </p>
      </div>
    );
  }

  if (step === "entity") {
    const office = STATE_OFFICES.find((o) => o.code === stateCode);
    return (
      <div className="space-y-5">
        <div>
          <p className="text-sm font-semibold text-ink">Do it yourself with your state (cheapest)</p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
            <label htmlFor="official-state" className="sr-only">
              Your state
            </label>
            <select
              id="official-state"
              value={stateCode}
              onChange={(e) => onState(e.target.value)}
              className="h-11 rounded-[10px] border border-line bg-elevated px-3 text-sm text-ink focus:border-brand focus:outline-none"
            >
              <option value="">Pick your state…</option>
              {STATE_OFFICES.map((o) => (
                <option key={o.code} value={o.code}>
                  {o.name}
                </option>
              ))}
            </select>
            {office && (
              <a
                href={goHref(`state-${office.code}`, journeyId)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onPartner(`state-${office.code}`)}
                className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-brand px-5 text-sm font-semibold text-white shadow-ap hover:bg-brand-deep"
              >
                Go to {office.name}&apos;s filing office
                <ArrowSquareOut className="h-4 w-4" aria-hidden />
              </a>
            )}
          </div>
          <p className="mt-2 text-xs text-ink-faint">Official state website. You pay only the state&apos;s filing fee.</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-ink">Or let a service file it for you</p>
          <div className="mt-2">
            <PartnerGrid partners={partnersFor("entity")} journeyId={journeyId} onClick={onPartner} />
          </div>
        </div>
        <p className="text-sm text-ink-soft">
          Check your bank&apos;s document list. It may request an operating agreement (LLC) or bylaws (corporation).{" "}
          <Link href="/label/entity" className="font-semibold text-brand hover:underline">
            Draft yours free in your browser
          </Link>
          .
        </p>
      </div>
    );
  }

  if (step === "bank") {
    return (
      <div className="space-y-5">
        <div>
          <p className="text-sm font-semibold text-ink">What to have ready</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-soft">
            <li>Your EIN confirmation letter (CP 575)</li>
            <li>A photo ID</li>
            <li>{path === "company" ? "Your state approval and operating agreement or bylaws" : "Your DBA filing, if you're banking under your artist or label name"}</li>
          </ul>
        </div>
        <PartnerGrid partners={partnersFor("bank")} journeyId={journeyId} onClick={onPartner} />
        <p className="text-xs text-ink-faint">Prefer a local bank or credit union? That works too: bring the same documents.</p>
      </div>
    );
  }

  if (step === "pro") {
    return (
      <div className="space-y-5">
        <p className="text-sm text-ink-soft">
          Join <span className="font-semibold text-ink">one</span> PRO as a songwriter. If you own your publishing, you can also register a
          publisher company there to collect the publisher share. Once you&apos;re in, register every song you&apos;ve written.
        </p>
        <PartnerGrid partners={partnersFor("pro")} journeyId={journeyId} onClick={onPartner} />
      </div>
    );
  }

  // claim
  const claim = partnersFor("claim");
  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-semibold text-ink">Register so every royalty finds you</p>
        <div className="mt-2">
          <PartnerGrid partners={claim.filter((p) => p.id === "mlc" || p.id === "soundexchange")} journeyId={journeyId} onClick={onPartner} />
        </div>
      </div>
      <div>
        <p className="text-sm font-semibold text-ink">Claim your artist profiles</p>
        <div className="mt-2">
          <PartnerGrid partners={claim.filter((p) => p.id !== "mlc" && p.id !== "soundexchange")} journeyId={journeyId} onClick={onPartner} />
        </div>
      </div>
      <p className="text-sm text-ink-soft">
        Keep one list of every song: title, ISRC, writers, splits and where it&apos;s registered.{" "}
        <Link href="/signup?next=/app/catalog" className="font-semibold text-brand hover:underline">
          Track your catalog in the Artist Vault
        </Link>
        .
      </p>
    </div>
  );
}
