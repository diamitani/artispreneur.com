"use client";

/**
 * /intake: four basics, one per screen → create an account on the same page
 * → a skippable finish-setup checklist.
 *
 * - Basics (name, sound, career stage, #1 goal) are the fields
 *   isIntakeComplete() requires, so Artie has a real profile after one minute.
 * - The account step posts to /api/auth/password (the same route /signup
 *   uses). Answers wait on this device until the account exists, then save to
 *   profiles.intake through /api/intake. An existing account profile is never
 *   overwritten by anonymous answers.
 * - The checklist holds the rest: quick answers that save to the profile, and
 *   first tasks that link to real pages. Nothing is marked done for the
 *   artist; tasks are ticked by the artist, on this device.
 */

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { intakeReturnHrefs } from "@/lib/auth/epk-signup-intent";
import { loginHrefFor } from "@/lib/auth/safe-next";
import {
  ArrowLeft,
  ArrowRight,
  ChartLineUp,
  Check,
  CurrencyDollar,
  Newspaper,
  Ticket,
} from "@phosphor-icons/react";
import { DarkSignupOnboarding } from "@/components/auth/DarkSignupOnboarding";
import { trackFunnel } from "@/lib/analytics/funnel";
import {
  INTAKE_FIELDS,
  INTAKE_PENDING_SAVE_KEY,
  INTAKE_WIZARD_STORAGE_KEY,
  allIntakeAskedAnswered,
} from "@/lib/intake";
import {
  WIZARD_FIELDS,
  answersFromOrdered,
  buildChecklist,
  type ChecklistQuestion,
  type ChecklistTask,
  type WizardField,
} from "@/lib/intake-checklist";
import {
  clearSignupExtras,
  intakeFieldsFromExtras,
  readSignupExtras,
  saveSignupIdentity,
} from "@/lib/onboarding/signup-extras";
import { cn } from "@/lib/utils";

const STORAGE_KEY = INTAKE_WIZARD_STORAGE_KEY;
const PENDING_KEY = INTAKE_PENDING_SAVE_KEY;
const TICKS_KEY = "artispreneur.intake.checklist.v1";

type Stage = "loading" | "onboarding" | "basics" | "account" | "checklist";
type AuthMode = "signup" | "signin" | "magic";
type SaveState = "idle" | "saving" | "saved" | "error";

interface BasicStep {
  /** Slot in the ordered answers array (WIZARD_FIELDS index). */
  slot: number;
  prompt: string;
  hint: string;
  placeholder: string;
  chips?: string[];
  cards?: { label: string; blurb: string; icon: typeof Ticket }[];
}

const BASIC_STEPS: BasicStep[] = [
  {
    slot: 0,
    prompt: "What's your artist or stage name?",
    hint: "Artie uses it on your EPK, pitches and contracts.",
    placeholder: "Your artist or stage name",
  },
  {
    slot: 1,
    prompt: "What kind of music do you make?",
    hint: "Pick the closest, or describe your sound.",
    placeholder: "Describe your sound",
    chips: ["Hip-hop", "R&B", "Pop", "Afrobeat", "Electronic", "Rock", "Country", "Latin"],
  },
  {
    slot: 3,
    prompt: "Where are you in your career?",
    hint: "This sets which steps come first.",
    placeholder: "Describe where you are",
    chips: [
      "Just getting started",
      "Releasing independently",
      "Playing shows regionally",
      "Signed or established",
    ],
  },
  {
    slot: 6,
    prompt: "What's your #1 goal right now?",
    hint: "Your checklist starts here.",
    placeholder: "Your #1 goal",
    cards: [
      { label: "Get booked", blurb: "More shows, with venues and promoters near you.", icon: Ticket },
      { label: "Press & playlist coverage", blurb: "Get written about and playlisted.", icon: Newspaper },
      { label: "Collect my royalties", blurb: "Register right and claim what you're owed.", icon: CurrencyDollar },
      { label: "Grow my audience", blurb: "Release strategy and fan growth.", icon: ChartLineUp },
    ],
  },
];

/** Basics + the account screen. */
const TOTAL_STEPS = BASIC_STEPS.length + 1;

function emptyOrdered(): string[] {
  return new Array<string>(WIZARD_FIELDS.length).fill("");
}

function readLocal(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (!Array.isArray(parsed)) return emptyOrdered();
    return emptyOrdered().map((_, i) => (typeof parsed[i] === "string" ? (parsed[i] as string) : ""));
  } catch {
    return emptyOrdered();
  }
}

function writeLocal(ordered: string[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ordered));
  } catch {
    /* private mode: the flow still works in this tab */
  }
}

function setPending(on: boolean): void {
  try {
    if (on) window.localStorage.setItem(PENDING_KEY, "1");
    else window.localStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}

function isPending(): boolean {
  try {
    return window.localStorage.getItem(PENDING_KEY) === "1";
  } catch {
    return false;
  }
}

function readTicks(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(TICKS_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function firstOpenStep(ordered: string[]): number {
  const i = BASIC_STEPS.findIndex((s) => !ordered[s.slot]);
  return i === -1 ? BASIC_STEPS.length : i;
}

type AccountRead =
  | { kind: "signed-out" }
  | { kind: "unavailable" }
  | { kind: "signed-in"; intake: Record<string, unknown> | null };

async function readAccount(): Promise<AccountRead> {
  try {
    const res = await fetch("/api/intake", { cache: "no-store" });
    if (res.status === 401) return { kind: "signed-out" };
    if (!res.ok) return { kind: "unavailable" };
    const body = (await res.json()) as { configured?: boolean; intake?: unknown };
    // Without Supabase there are no accounts: say so rather than pretend.
    if (body.configured === false) return { kind: "unavailable" };
    const intake = body.intake && typeof body.intake === "object" ? (body.intake as Record<string, unknown>) : null;
    return { kind: "signed-in", intake };
  } catch {
    return { kind: "unavailable" };
  }
}

function orderedFromProfile(p: Record<string, unknown>): string[] {
  return WIZARD_FIELDS.map((f) => (typeof p[f] === "string" ? (p[f] as string) : ""));
}

/**
 * Save answers to the signed-in profile. Merges into what the account already
 * holds so fields set elsewhere (priority areas, tools) are kept.
 * keepExisting: when the account already has an intake, leave it untouched.
 */
async function saveToAccount(
  ordered: string[],
  keepExisting: boolean,
): Promise<{ ok: boolean; kept?: Record<string, unknown> }> {
  const account = await readAccount();
  if (account.kind !== "signed-in") return { ok: false };
  const existing = account.intake;
  if (existing && keepExisting) return { ok: true, kept: existing };
  const merged: Record<string, string> = {};
  for (const k of INTAKE_FIELDS) {
    const v = existing?.[k];
    if (typeof v === "string" && v.trim()) merged[k] = v.trim();
  }
  const fresh = answersFromOrdered(ordered);
  for (const [k, v] of Object.entries(fresh)) if (v) merged[k] = v;
  // Extras from the /signup onboarding (role, top goals) that wait on this
  // device until the account exists. Never overwrite what the account holds.
  const extras = isPending() ? readSignupExtras() : null;
  for (const [k, v] of Object.entries(intakeFieldsFromExtras(extras))) if (!merged[k]) merged[k] = v;
  try {
    const res = await fetch("/api/intake", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(merged),
    });
    const body = (await res.json().catch(() => ({}))) as { stored?: boolean };
    const ok = res.ok && body.stored === true;
    // Name and city from signup fill empty contract business details.
    if (ok && extras && (await saveSignupIdentity(extras.identity))) clearSignupExtras();
    return { ok };
  } catch {
    return { ok: false };
  }
}

function ProgressBar({ step }: { step: number }) {
  const pct = Math.round(((step + 1) / TOTAL_STEPS) * 100);
  return (
    <div className="mb-10">
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.16em] text-ink-faint">
        <span aria-live="polite">
          Step {step + 1} of {TOTAL_STEPS}
        </span>
        <span>Free · about 1 minute</span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className="h-full rounded-full bg-brand transition-all duration-300" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function IntakeWizard({ intent }: { intent?: string | string[] }) {
  const returns = intakeReturnHrefs(intent);
  const [stage, setStage] = useState<Stage>("loading");
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<string[]>(emptyOrdered);
  const [draft, setDraft] = useState("");
  const [otherOpen, setOtherOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [accountsOff, setAccountsOff] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [keptExisting, setKeptExisting] = useState(false);
  const [editingBasics, setEditingBasics] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const goChecklist = useCallback(() => {
    trackFunnel("intake_checklist_view");
    setStage("checklist");
  }, []);

  /** Save basics after sign-in, without overwriting an existing profile. */
  const saveBasics = useCallback(
    async (ordered: string[], keepExisting: boolean) => {
      setSaveState("saving");
      const result = await saveToAccount(ordered, keepExisting);
      if (!result.ok) {
        setSaveState("error");
        return;
      }
      if (result.kept) {
        const fromAccount = orderedFromProfile(result.kept);
        setAnswers(fromAccount);
        writeLocal(fromAccount);
        setKeptExisting(true);
      }
      setPending(false);
      setSaveState("saved");
      trackFunnel("intake_saved");
    },
    [],
  );

  // Decide where this visitor starts.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const local = readLocal();
      let startingAnswers = local;
      const account = await readAccount();
      if (cancelled) return;
      if (account.kind === "unavailable") setAccountsOff(true);
      if (account.kind === "signed-in") {
        setSignedIn(true);
        const fromAccount = account.intake ? orderedFromProfile(account.intake) : null;
        if (fromAccount && allIntakeAskedAnswered(fromAccount)) {
          // The account is the source of truth on any device.
          setAnswers(fromAccount);
          writeLocal(fromAccount);
          setPending(false);
          setSaveState("saved");
          setStage("checklist");
          return;
        }
        // Answers kept in this browser belong to whoever typed them. Only adopt
        // them when this visitor started signing up from the intake (pending
        // flag); otherwise a different person's leftovers would be saved into
        // this account.
        const mine = isPending() ? local : emptyOrdered();
        startingAnswers = mine;
        if (mine !== local) writeLocal(mine);
        setAnswers(mine);
        if (allIntakeAskedAnswered(mine)) {
          setStage("checklist");
          void saveBasics(mine, true);
          return;
        }
      } else {
        setAnswers(local);
        if (account.kind === "signed-out") {
          // New visitors get the dark three-step onboarding (account, artist
          // profile, goals). It saves to the same storage and profile fields,
          // prefilled with anything typed here before.
          setStage("onboarding");
          trackFunnel("intake_start", { flow: "onboarding" });
          return;
        }
        if (allIntakeAskedAnswered(local)) {
          setStep(BASIC_STEPS.length);
          setStage("account");
          return;
        }
      }
      setStep(firstOpenStep(startingAnswers));
      setStage("basics");
      trackFunnel("intake_start");
    })();
    return () => {
      cancelled = true;
    };
  }, [saveBasics]);

  // Prefill the text box with the saved answer when moving between steps.
  useEffect(() => {
    if (stage !== "basics") return;
    const s = BASIC_STEPS[step];
    if (!s) return;
    const current = answers[s.slot] ?? "";
    const isPreset =
      (s.chips?.includes(current) ?? false) || (s.cards?.some((c) => c.label === current) ?? false);
    const showText = !s.chips && !s.cards;
    setOtherOpen(Boolean(current) && !isPreset && !showText);
    setDraft(isPreset ? "" : current);
    // answers intentionally omitted: only re-run when the screen changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, step]);

  useEffect(() => {
    if (stage === "basics" && (otherOpen || (!BASIC_STEPS[step]?.chips && !BASIC_STEPS[step]?.cards))) {
      inputRef.current?.focus();
    }
  }, [stage, step, otherOpen]);

  const answerBasic = useCallback(
    (raw: string) => {
      const value = raw.trim().slice(0, 240);
      if (!value) return;
      const s = BASIC_STEPS[step];
      const next = [...answers];
      next[s.slot] = value;
      setAnswers(next);
      writeLocal(next);
      trackFunnel("intake_question_answered", { position: step + 1, total: BASIC_STEPS.length });
      if (step < BASIC_STEPS.length - 1) {
        setStep(step + 1);
        return;
      }
      trackFunnel("intake_complete", { total: BASIC_STEPS.length });
      if (signedIn) {
        // Signed-in artist editing or finishing basics: save their own edit.
        void saveBasics(next, !editingBasics);
        setEditingBasics(false);
        goChecklist();
      } else {
        setStep(BASIC_STEPS.length);
        setStage("account");
      }
    },
    [answers, step, signedIn, editingBasics, saveBasics, goChecklist],
  );

  const back = () => {
    if (stage === "account") {
      setStep(BASIC_STEPS.length - 1);
      setStage("basics");
      return;
    }
    if (step > 0) setStep(step - 1);
  };

  /* ------------------------------ LOADING ------------------------------ */
  if (stage === "loading") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center text-sm text-ink-faint" role="status">
        Loading your setup…
      </div>
    );
  }

  /* ---------------------------- ONBOARDING ----------------------------- */
  if (stage === "onboarding") {
    return (
      <Suspense fallback={null}>
        <DarkSignupOnboarding initialOrdered={answers} />
      </Suspense>
    );
  }

  /* ------------------------------ BASICS ------------------------------- */
  if (stage === "basics") {
    const s = BASIC_STEPS[step];
    const current = answers[s.slot];
    const textOnly = !s.chips && !s.cards;
    return (
      <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
        <ProgressBar step={step} />
        {step === 0 && !editingBasics && (
          <p className="mb-3 text-sm font-semibold text-brand">
            Answer four questions, create your free account, and Artie sets up your workspace.
          </p>
        )}
        <h1 className="font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">{s.prompt}</h1>
        <p className="mt-2 text-base text-ink-soft">{s.hint}</p>

        {s.cards && (
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {s.cards.map((c) => {
              const selected = current === c.label;
              return (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => answerBasic(c.label)}
                  aria-pressed={selected}
                  className={cn(
                    "flex items-start gap-3 rounded-ap border bg-card p-5 text-left shadow-ap transition-all hover:-translate-y-0.5 hover:border-brand",
                    selected ? "border-brand bg-brand/5" : "border-line",
                  )}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
                    <c.icon className="h-5 w-5" weight="duotone" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block font-semibold text-ink">{c.label}</span>
                    <span className="mt-0.5 block text-sm text-ink-soft">{c.blurb}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {s.chips && (
          <div className="mt-8 grid grid-cols-2 gap-3">
            {s.chips.map((chip) => {
              const selected = current === chip;
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => answerBasic(chip)}
                  aria-pressed={selected}
                  className={cn(
                    "rounded-ap border bg-card px-4 py-4 text-left text-base font-semibold text-ink shadow-ap transition-all hover:border-brand",
                    selected ? "border-brand bg-brand/5" : "border-line",
                  )}
                >
                  {chip}
                </button>
              );
            })}
          </div>
        )}

        {!textOnly && !otherOpen && (
          <button
            type="button"
            onClick={() => setOtherOpen(true)}
            className="mt-4 text-sm font-semibold text-brand hover:underline"
          >
            Something else? Type it
          </button>
        )}

        {(textOnly || otherOpen) && (
          <form
            className="mt-6 flex flex-col gap-3 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              answerBasic(draft);
            }}
          >
            <label htmlFor="intake-answer" className="sr-only">
              {s.placeholder}
            </label>
            <input
              id="intake-answer"
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={s.placeholder}
              maxLength={240}
              autoComplete={s.slot === 0 ? "nickname" : "off"}
              className="min-w-0 flex-1 rounded-ap border border-line bg-card px-4 py-3.5 text-lg text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-ap bg-brand px-6 py-3.5 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep disabled:opacity-40"
            >
              Continue <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        )}

        <div className="mt-10 flex items-center justify-between text-sm">
          {step > 0 ? (
            <button type="button" onClick={back} className="inline-flex items-center gap-1.5 font-semibold text-ink-soft hover:text-ink">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
            </button>
          ) : (
            <span />
          )}
          {!signedIn && (
            <Link href={loginHrefFor(returns.intake)} className="text-ink-faint hover:text-ink">
              Already have an account? Sign in
            </Link>
          )}
          {signedIn && editingBasics && (
            <button
              type="button"
              onClick={() => {
                setEditingBasics(false);
                setAnswers(readLocal());
                setStage("checklist");
              }}
              className="text-ink-faint hover:text-ink"
            >
              Cancel
            </button>
          )}
        </div>
      </section>
    );
  }

  /* ------------------------------ ACCOUNT ------------------------------ */
  if (stage === "account") {
    return (
      <AccountStep
        answers={answers}
        accountsOff={accountsOff}
        intakeHref={returns.intake}
        onBack={back}
        onSignedIn={async () => {
          setSignedIn(true);
          goChecklist();
          await saveBasics(answers, true);
        }}
      />
    );
  }

  /* ----------------------------- CHECKLIST ----------------------------- */
  return (
    <ChecklistView
      answers={answers}
      saveState={saveState}
      keptExisting={keptExisting}
      returns={returns}
      onRetry={() => void saveBasics(answers, true)}
      onAnswer={async (field, value) => {
        const idx = WIZARD_FIELDS.indexOf(field);
        const next = [...answers];
        next[idx] = value;
        setAnswers(next);
        writeLocal(next);
        trackFunnel("intake_checklist_answer", { field });
        const result = await saveToAccount(next, false);
        return result.ok;
      }}
      onEditBasics={() => {
        setEditingBasics(true);
        setStep(0);
        setStage("basics");
      }}
    />
  );
}

/* -------------------------------------------------------------------------- */

function AccountStep({
  answers,
  accountsOff,
  intakeHref,
  onBack,
  onSignedIn,
}: {
  answers: string[];
  accountsOff: boolean;
  intakeHref: string;
  onBack: () => void;
  onSignedIn: () => Promise<void>;
}) {
  const [mode, setMode] = useState<AuthMode>("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [inbox, setInbox] = useState<"" | "confirm" | "magic">("");
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const name = answers[0];
  const summary = BASIC_STEPS.map((s) => answers[s.slot]).filter(Boolean);

  useEffect(() => {
    fetch("/api/auth/google", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { enabled?: boolean }) => setGoogleEnabled(d.enabled === true))
      .catch(() => setGoogleEnabled(false));
  }, []);

  async function startGoogle() {
    setPending(true);
    setWorking(true);
    setError("");
    trackFunnel("google_oauth_clicked", { mode: "signup", from: "intake" });
    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ next: intakeHref }),
      });
      const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !body.url) throw new Error(body.error ?? "Google sign-in is not available right now. Use email below.");
      window.location.href = body.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Google sign-in could not start.");
      setWorking(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setWorking(true);
    setError("");
    // Answers are on this device; if the artist confirms by email, /intake
    // picks them up and saves them once they are signed in.
    setPending(true);
    trackFunnel(mode === "signin" ? "signin_submitted" : "signup_submitted", { method: mode, from: "intake" });
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password: mode === "magic" ? undefined : password, mode, next: intakeHref }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        magicSent?: boolean;
        needsConfirmation?: boolean;
      };
      if (!res.ok) {
        setError(body.error ?? "Couldn't create your account. Try again.");
        setWorking(false);
        return;
      }
      if (body.magicSent) {
        setInbox("magic");
        return;
      }
      if (body.needsConfirmation) {
        setInbox("confirm");
        return;
      }
      trackFunnel(mode === "signin" ? "signin_succeeded" : "signup_succeeded", { method: mode, from: "intake" });
      await onSignedIn();
    } catch {
      setError("Network error. Check your connection and try again.");
      setWorking(false);
    }
  }

  if (inbox) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
        <ProgressBar step={BASIC_STEPS.length} />
        <h1 className="font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">Check your inbox.</h1>
        <p className="mt-3 text-base leading-relaxed text-ink-soft">
          We sent a {inbox === "magic" ? "sign-in link" : "confirmation link"} to{" "}
          <span className="font-semibold text-ink">{email}</span>. Open it on this device and your answers save to
          your new account automatically.
        </p>
        <p className="mt-3 text-sm text-ink-faint">Your answers are kept on this device until then.</p>
        <button
          type="button"
          onClick={() => {
            setInbox("");
            setWorking(false);
          }}
          className="mt-6 text-sm font-semibold text-brand hover:underline"
        >
          Use a different email
        </button>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <ProgressBar step={BASIC_STEPS.length} />
      <h1 className="font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
        {mode === "signin" ? `Welcome back${name ? `, ${name}` : ""}.` : `Save your setup${name ? `, ${name}` : ""}.`}
      </h1>
      <p className="mt-2 text-base text-ink-soft">
        {mode === "signin"
          ? "Sign in and we'll attach these answers to your account. Answers already on your account are kept."
          : "Create your free account. No card needed. Then finish setting up whenever you like."}
      </p>

      {summary.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-2" aria-label="Your answers">
          {summary.map((v) => (
            <li key={v} className="rounded-full border border-line bg-muted/60 px-3 py-1 text-sm text-ink">
              {v}
            </li>
          ))}
          <li>
            <button type="button" onClick={onBack} className="px-2 py-1 text-sm font-semibold text-brand hover:underline">
              Edit
            </button>
          </li>
        </ul>
      )}

      {accountsOff ? (
        <p className="mt-8 rounded-ap border border-line bg-card p-5 text-sm text-ink-soft" role="status">
          Accounts aren&apos;t available on this server right now, so your answers stay on this device. Try again later
          or email support.
        </p>
      ) : (
        <div className="mt-8">
          {googleEnabled && mode !== "magic" && (
            <>
              <button
                type="button"
                onClick={() => void startGoogle()}
                disabled={working}
                className="w-full rounded-ap border border-line bg-card px-4 py-3.5 font-semibold text-ink shadow-ap transition-colors hover:bg-elevated disabled:opacity-50"
              >
                Continue with Google
              </button>
              <p className="my-4 flex items-center gap-3 text-xs text-ink-faint">
                <span className="h-px flex-1 bg-line" />
                or with email
                <span className="h-px flex-1 bg-line" />
              </p>
            </>
          )}
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label htmlFor="intake-email" className="mb-2 block text-sm font-semibold text-ink">
                Email address
              </label>
              <input
                id="intake-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-ap border border-line bg-card px-4 py-3.5 text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
              />
            </div>
            {mode !== "magic" && (
              <div>
                <label htmlFor="intake-password" className="mb-2 block text-sm font-semibold text-ink">
                  Password
                </label>
                <input
                  id="intake-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === "signin" ? "Your password" : "6+ characters"}
                  className="w-full rounded-ap border border-line bg-card px-4 py-3.5 text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
                />
              </div>
            )}
            {error && (
              <p className="text-sm text-brand" role="alert">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={working}
              className="flex w-full items-center justify-center gap-2 rounded-ap bg-brand px-6 py-4 text-lg font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep disabled:opacity-60"
            >
              {working
                ? mode === "magic"
                  ? "Sending link…"
                  : mode === "signin"
                    ? "Signing in…"
                    : "Creating your account…"
                : mode === "magic"
                  ? "Email me a sign-in link"
                  : mode === "signin"
                    ? "Sign in and save"
                    : "Create free account"}
              {!working && <ArrowRight className="h-5 w-5" aria-hidden="true" />}
            </button>
          </form>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
            <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 font-semibold text-ink-soft hover:text-ink">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
            </button>
            <div className="flex flex-wrap gap-4">
              {mode !== "magic" && (
                <button type="button" onClick={() => { setMode("magic"); setError(""); }} className="text-ink-faint hover:text-ink">
                  Email me a link instead
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMode(mode === "signin" ? "signup" : "signin");
                  setError("");
                }}
                className="font-semibold text-brand hover:underline"
              >
                {mode === "signin" ? "New here? Create an account" : "Have an account? Sign in"}
              </button>
            </div>
          </div>
          <p className="mt-6 text-xs text-ink-faint">
            By creating an account you agree to the <Link href="/legal/terms" className="underline">Terms</Link> and{" "}
            <Link href="/legal/privacy" className="underline">Privacy Policy</Link>.
          </p>
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */

function ChecklistView({
  answers,
  saveState,
  keptExisting,
  returns,
  onRetry,
  onAnswer,
  onEditBasics,
}: {
  answers: string[];
  saveState: SaveState;
  keptExisting: boolean;
  returns: ReturnType<typeof intakeReturnHrefs>;
  onRetry: () => void;
  onAnswer: (field: WizardField, value: string) => Promise<boolean>;
  onEditBasics: () => void;
}) {
  const [ticks, setTicks] = useState<string[]>([]);
  useEffect(() => setTicks(readTicks()), []);

  const fields = answersFromOrdered(answers);
  const { questions, tasks } = buildChecklist(fields);
  const answeredCount = questions.filter((q) => Boolean(fields[q.field])).length;
  const tickedCount = tasks.filter((t) => ticks.includes(t.id)).length;
  const total = questions.length + tasks.length;
  const done = answeredCount + tickedCount;
  const name = answers[0];

  const toggleTick = (id: string) => {
    const next = ticks.includes(id) ? ticks.filter((t) => t !== id) : [...ticks, id];
    setTicks(next);
    try {
      window.localStorage.setItem(TICKS_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    if (!ticks.includes(id)) trackFunnel("intake_checklist_task_ticked", { id });
  };

  const skip = (
    <Link
      href={returns.workspace}
      onClick={() => trackFunnel("intake_checklist_skip", { done, total })}
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink"
    >
      {returns.epk ? "Skip to EPK Builder" : "Skip to my workspace"} <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );

  return (
    <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">You&apos;re in</p>
          <h1 className="mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
            {name ? `Welcome, ${name}.` : "Welcome."} Finish setting up.
          </h1>
          <p className="mt-2 max-w-xl text-base text-ink-soft">
            Do these now or skip them. They stay here, and Artie works from whatever you&apos;ve answered.
          </p>
        </div>
        <div className="pt-1">{skip}</div>
      </div>

      <div className="mt-8 rounded-ap border border-line bg-card p-5 shadow-ap">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-ink" aria-live="polite">
            {done} of {total} done
          </span>
          <button type="button" onClick={onEditBasics} className="text-ink-faint hover:text-ink">
            Edit your basics
          </button>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div className="h-full rounded-full bg-brand transition-all duration-300" style={{ width: `${Math.round((done / total) * 100)}%` }} />
        </div>
        <p className="mt-3 text-sm text-ink-soft" role="status">
          {saveState === "saving" && "Saving your answers to your account…"}
          {saveState === "saved" &&
            (keptExisting
              ? "Your account already had answers saved, so we kept those."
              : "Your answers are saved to your account.")}
          {saveState === "error" && (
            <>
              Your answers aren&apos;t saved to your account yet. They&apos;re still on this device.{" "}
              <button type="button" onClick={onRetry} className="font-semibold text-brand hover:underline">
                Retry
              </button>
            </>
          )}
          {saveState === "idle" && "Your answers are on this device."}
        </p>
      </div>

      <h2 className="mt-10 font-display text-2xl font-bold text-ink">Tell Artie a bit more</h2>
      <p className="mt-1 text-sm text-ink-soft">About a minute. Each answer saves as you go and updates your tasks below.</p>
      <div className="mt-5 space-y-3">
        {questions.map((q) => (
          <QuickQuestion key={q.id} q={q} value={fields[q.field] ?? ""} onAnswer={onAnswer} />
        ))}
      </div>

      <h2 className="mt-12 font-display text-2xl font-bold text-ink">Your first moves</h2>
      <p className="mt-1 text-sm text-ink-soft">Ordered around your #1 goal. Tick a task when you&apos;ve done it. Ticks are saved on this device.</p>
      <ol className="mt-5 space-y-3">
        {tasks.map((t, i) => (
          <TaskRow key={t.id} t={t} highlight={i === 0} ticked={ticks.includes(t.id)} onToggle={() => toggleTick(t.id)} />
        ))}
      </ol>

      <div className="mt-12 flex flex-col items-start gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href={returns.epk ? returns.workspace : "/register-business"}
            className="inline-flex items-center gap-2 rounded-ap bg-brand px-7 py-3.5 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
          >
            {returns.epk ? "Open EPK Builder" : "Get my EIN first"} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          {!returns.epk && (
            <Link href={returns.workspace} className="text-sm font-semibold text-ink-soft hover:text-ink">
              Go to my workspace
            </Link>
          )}
        </div>
        <p className="text-sm text-ink-faint">You can come back to this checklist anytime at /intake.</p>
      </div>
    </section>
  );
}

function QuickQuestion({
  q,
  value,
  onAnswer,
}: {
  q: ChecklistQuestion;
  value: string;
  onAnswer: (field: WizardField, value: string) => Promise<boolean>;
}) {
  const [state, setState] = useState<SaveState>("idle");
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);

  async function save(v: string) {
    const clean = v.trim().slice(0, 240);
    if (!clean) return;
    setState("saving");
    setState((await onAnswer(q.field, clean)) ? "saved" : "error");
  }

  const answered = Boolean(value);
  return (
    <div className="rounded-ap border border-line bg-card p-5">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border",
            answered ? "border-brand bg-brand text-white" : "border-line text-transparent",
          )}
          aria-hidden="true"
        >
          <Check className="h-3.5 w-3.5" weight="bold" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-ink">{q.title}</h3>
          <p className="mt-0.5 text-sm text-ink-soft">{q.why}</p>
          {q.chips ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {q.chips.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => void save(c)}
                  aria-pressed={value === c}
                  disabled={state === "saving"}
                  className={cn(
                    "rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                    value === c ? "border-brand bg-brand text-white" : "border-line bg-bg text-ink hover:border-brand",
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          ) : (
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void save(text);
              }}
            >
              <label htmlFor={`quick-${q.id}`} className="sr-only">
                {q.title}
              </label>
              <input
                id={`quick-${q.id}`}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={q.placeholder}
                maxLength={240}
                className="min-w-0 flex-1 rounded-ap border border-line bg-bg px-3 py-2 text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
              />
              <button
                type="submit"
                disabled={!text.trim() || text.trim() === value || state === "saving"}
                className="rounded-ap border border-brand px-4 py-2 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white disabled:opacity-40"
              >
                Save
              </button>
            </form>
          )}
          {state === "saving" && <p className="mt-2 text-xs text-ink-faint">Saving…</p>}
          {state === "saved" && <p className="mt-2 text-xs text-ink-faint">Saved to your account.</p>}
          {state === "error" && (
            <p className="mt-2 text-xs text-brand" role="alert">
              Saved on this device only. We couldn&apos;t reach your account.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function TaskRow({
  t,
  highlight,
  ticked,
  onToggle,
}: {
  t: ChecklistTask;
  highlight: boolean;
  ticked: boolean;
  onToggle: () => void;
}) {
  return (
    <li
      className={cn(
        "flex items-start gap-3 rounded-ap border bg-card p-5",
        highlight ? "border-brand bg-brand/5" : "border-line",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={ticked}
        aria-label={ticked ? `Mark "${t.title}" as not done` : `Mark "${t.title}" as done`}
        className={cn(
          "mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border transition-colors",
          ticked ? "border-brand bg-brand text-white" : "border-line text-transparent hover:border-brand",
        )}
      >
        <Check className="h-3.5 w-3.5" weight="bold" />
      </button>
      <div className="min-w-0 flex-1">
        {highlight && <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">Your #1 goal</p>}
        <h3 className={cn("font-semibold text-ink", ticked && "text-ink-faint line-through")}>{t.title}</h3>
        <p className="mt-0.5 text-sm text-ink-soft">{t.why}</p>
      </div>
      <Link
        href={t.href}
        onClick={() => trackFunnel("intake_checklist_task_open", { id: t.id })}
        className="shrink-0 self-center rounded-ap border border-brand px-4 py-2 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
      >
        <span className="hidden sm:inline">{t.cta}</span>
        <span className="sm:hidden">Start</span>
      </Link>
    </li>
  );
}

