"use client";

/**
 * /signup: the dark, three-step onboarding (ported from the Contract Agent
 * app, diamitani/contract_agent app/auth/sign-up) wired to Artispreneur's real
 * account and profile APIs.
 *
 *   1. Account      name, email, password (or Google when configured)
 *   2. Artist       stage name, role, genre, career stage, city
 *   3. Goals        what they need help with (first pick = #1 goal), bottleneck
 *
 * On "Create my workspace":
 * - the account is created through /api/auth/password (server-side, no key in
 *   the browser), exactly like the old form;
 * - answers are written to this device first, in the intake wizard's own
 *   format, with its pending flag set. If the project requires email
 *   confirmation, /intake adopts and saves them once the artist is signed in;
 * - with a session, the answers save to profiles.intake (/api/intake) and the
 *   name, stage name, email and city fill any empty contract business details
 *   (/api/vault/identity) so contract drafts start pre-filled.
 *
 * Nothing is invented: no generated bio, no "setup complete" state unless the
 * save actually succeeded.
 */

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  CaretLeft,
  CaretRight,
  Check,
  MusicNotes,
  Sparkle,
  Target,
  User,
} from "@phosphor-icons/react";
import { AuthSwitchLink } from "@/components/auth/AuthSwitchLink";
import { trackFunnel } from "@/lib/analytics/funnel";
import { safeNext } from "@/lib/auth/safe-next";
import { INTAKE_PENDING_SAVE_KEY, INTAKE_WIZARD_STORAGE_KEY } from "@/lib/intake";
import { WIZARD_FIELDS } from "@/lib/intake-checklist";
import {
  clearSignupExtras,
  intakeFieldsFromExtras,
  saveSignupIdentity,
  writeSignupExtras,
  type SignupExtras,
} from "@/lib/onboarding/signup-extras";
import { cn } from "@/lib/utils";

const ARTIST_TYPES = ["Solo Artist", "Producer", "Band", "Songwriter", "DJ", "Beatmaker", "Composer", "Manager", "Other"];
const GENRES = [
  "Hip-Hop/Rap",
  "R&B/Soul",
  "Pop",
  "Electronic",
  "Rock",
  "Alternative",
  "Jazz",
  "Gospel",
  "Latin",
  "Afrobeats",
  "Country",
  "Other",
];
const STAGES = ["Just starting out", "Building momentum", "Established & growing", "Full-time professional"];
/** The first four match the checklist's goal tasks (lib/intake-checklist.ts goalTask). */
const GOALS = [
  "Get booked",
  "Press & playlist coverage",
  "Collect my royalties",
  "Grow my audience",
  "Get my contracts in order",
  "Set up an LLC or business entity",
  "License my music for sync/TV/film",
  "Handle music business taxes",
  "Build my brand & social presence",
];
const BOTTLENECKS = ["Time", "Money", "Knowledge", "Connections"];

const STEPS = [
  { title: "Create your account", sub: "Basic info to get started", icon: User, tone: "red" },
  { title: "Your artist profile", sub: "Tell us about your music", icon: MusicNotes, tone: "gold" },
  { title: "Your goals", sub: "What do you need help with first?", icon: Target, tone: "red" },
] as const;

const MIN_PASSWORD = 8;

type Phase = "form" | "working" | "inbox" | "ready";

interface Form {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  stageName: string;
  artistType: string;
  genre: string;
  genreOther: string;
  stage: string;
  city: string;
  goals: string[];
  bottleneck: string;
}

const EMPTY: Form = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  stageName: "",
  artistType: "",
  genre: "",
  genreOther: "",
  stage: "",
  city: "",
  goals: [],
  bottleneck: "",
};

const inputCls =
  "w-full rounded-lg border border-white/10 bg-white/[0.03] px-3.5 py-3 text-sm text-[#FAFAFA] placeholder:text-white/30 outline-none transition-colors focus:border-[#C9A227]/50";
const labelCls = "mb-1.5 block text-xs font-semibold tracking-wide text-white/50";

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all",
        active
          ? "border-[#C9A227] bg-[#C9A227]/10 text-[#C9A227]"
          : "border-white/10 text-white/55 hover:border-white/25 hover:text-white/80",
      )}
    >
      {children}
    </button>
  );
}

function StepBars({ current }: { current: number }) {
  return (
    <div className="mb-10 flex items-center gap-2" aria-hidden="true">
      {STEPS.map((_, i) => (
        <div
          key={i}
          className={cn(
            "h-[3px] flex-1 rounded-full transition-colors duration-300",
            i < current ? "bg-[#C9A227]" : i === current ? "bg-[#CC0000]" : "bg-white/10",
          )}
        />
      ))}
    </div>
  );
}

/** Prefill from answers already typed on this device (intake wizard order). */
function formFromOrdered(ordered: string[] | undefined): Form {
  if (!ordered) return EMPTY;
  const at = (f: (typeof WIZARD_FIELDS)[number]) => (ordered[WIZARD_FIELDS.indexOf(f)] ?? "").trim();
  const genre = at("genre");
  const goal = at("primaryGoal");
  const bottleneck = at("bottleneck");
  return {
    ...EMPTY,
    stageName: at("artistName"),
    city: at("city"),
    genre: !genre ? "" : GENRES.includes(genre) ? genre : "Other",
    genreOther: genre && !GENRES.includes(genre) ? genre : "",
    stage: STAGES.includes(at("careerStage")) ? at("careerStage") : "",
    goals: GOALS.includes(goal) ? [goal] : [],
    bottleneck: BOTTLENECKS.includes(bottleneck) ? bottleneck : "",
  };
}

export function DarkSignupOnboarding({ initialOrdered }: { initialOrdered?: string[] } = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"), "/intake");
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(() => formFromOrdered(initialOrdered));
  const [phase, setPhase] = useState<Phase>("form");
  const [error, setError] = useState("");
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [savedNote, setSavedNote] = useState("");

  useEffect(() => {
    trackFunnel("signup_onboarding_view");
    // Google appears only when this deployment has it configured: no dead buttons.
    fetch("/api/auth/google", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { enabled?: boolean }) => setGoogleEnabled(d.enabled === true))
      .catch(() => setGoogleEnabled(false));
  }, []);

  const update = <K extends keyof Form>(field: K, value: Form[K]) => setForm((f) => ({ ...f, [field]: value }));
  const toggleGoal = (goal: string) =>
    setForm((f) => ({
      ...f,
      goals: f.goals.includes(goal) ? f.goals.filter((g) => g !== goal) : [...f.goals, goal],
    }));

  const genre = form.genre === "Other" ? form.genreOther.trim() : form.genre;
  const emailOk = /^\S+@\S+\.\S+$/.test(form.email.trim());

  const canNext = useMemo(() => {
    if (step === 0) return Boolean(form.firstName.trim()) && emailOk && form.password.length >= MIN_PASSWORD;
    if (step === 1) return Boolean(form.stageName.trim() && form.artistType && genre && form.stage);
    return form.goals.length > 0;
  }, [step, form, emailOk, genre]);

  async function startGoogle() {
    trackFunnel("google_oauth_clicked", { mode: "signup" });
    setError("");
    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "content-type": "application/json" },
        // Google skips the questions here; /intake asks the basics after.
        body: JSON.stringify({ next: "/intake" }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.url) {
        setError(body.error ?? "Google sign-in is not available right now. Use email and password instead.");
        return;
      }
      window.location.href = body.url;
    } catch {
      setError("Network error. Check your connection and try again.");
    }
  }

  /** The wizard's ordered slots (WIZARD_FIELDS order) + the extras that don't fit them. */
  function snapshot(): { ordered: string[]; extras: SignupExtras } {
    const byField: Record<string, string> = {
      artistName: form.stageName.trim(),
      genre,
      city: form.city.trim(),
      careerStage: form.stage,
      primaryGoal: form.goals[0] ?? "",
      bottleneck: form.bottleneck,
    };
    const ordered = WIZARD_FIELDS.map((f) => (byField[f] ?? "").slice(0, 240));
    const legalName = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();
    return {
      ordered,
      extras: {
        priorityAreas: form.goals.slice(0, 3).join(", "),
        artistType: form.artistType,
        identity: {
          legalName,
          stageName: form.stageName.trim(),
          email: form.email.trim(),
          city: form.city.trim(),
        },
      },
    };
  }

  async function submit() {
    if (!canNext || phase === "working") return;
    setPhase("working");
    setError("");
    const { ordered, extras } = snapshot();

    // Keep the answers on this device first, in the wizard's own format, so
    // nothing is lost if email confirmation interrupts the flow.
    try {
      window.localStorage.setItem(INTAKE_WIZARD_STORAGE_KEY, JSON.stringify(ordered));
      window.localStorage.setItem(INTAKE_PENDING_SAVE_KEY, "1");
    } catch {
      /* private mode: the same-tab save below still runs */
    }
    writeSignupExtras(extras);

    trackFunnel("signup_submitted", { method: "password", flow: "onboarding" });
    let res: Response;
    let body: { error?: string; needsConfirmation?: boolean } = {};
    try {
      res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: form.email.trim(), password: form.password, mode: "signup", next }),
      });
      body = await res.json().catch(() => ({}));
    } catch {
      setError("Network error. Check your connection and try again.");
      setPhase("form");
      return;
    }
    if (!res.ok) {
      setError(body.error ?? "Couldn't create your account. Try again.");
      setPhase("form");
      return;
    }
    if (body.needsConfirmation) {
      setPhase("inbox");
      return;
    }
    trackFunnel("signup_succeeded", { method: "password", flow: "onboarding" });

    // Signed in: save the profile now.
    const fields: Record<string, string> = { ...intakeFieldsFromExtras(extras) };
    WIZARD_FIELDS.forEach((f, i) => {
      if (ordered[i]) fields[f] = ordered[i];
    });
    let intakeSaved = false;
    try {
      const r = await fetch("/api/intake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(fields),
      });
      const b = (await r.json().catch(() => ({}))) as { stored?: boolean };
      intakeSaved = r.ok && b.stored === true;
    } catch {
      intakeSaved = false;
    }
    const identitySaved = intakeSaved ? await saveSignupIdentity(extras.identity) : false;
    if (intakeSaved) {
      try {
        window.localStorage.removeItem(INTAKE_PENDING_SAVE_KEY);
      } catch {
        /* ignore */
      }
      if (identitySaved) clearSignupExtras();
      trackFunnel("intake_saved", { flow: "onboarding" });
    }
    // Say exactly what happened. If the save didn't land, /intake retries it
    // from this device (pending flag still set).
    setSavedNote(
      intakeSaved
        ? identitySaved
          ? "Your profile is saved and your name is ready to pre-fill contracts."
          : "Your profile is saved. Add your legal name under Contracts → Business details to pre-fill contracts."
        : "Your account is ready. Your answers are on this device and will save to your profile on the next screen.",
    );
    setPhase("ready");
    window.setTimeout(() => router.push(next), 2500);
  }

  const shell = (children: React.ReactNode) => (
    <section
      className="flex min-h-[calc(100vh-64px)] items-center justify-center px-5 py-10 text-[#FAFAFA]"
      style={{
        background:
          "radial-gradient(ellipse 60% 50% at 50% 40%, rgba(201,162,39,0.05), transparent 60%), #050505",
      }}
    >
      {children}
    </section>
  );

  if (phase === "ready" || phase === "inbox") {
    const ready = phase === "ready";
    return shell(
      <div className="w-full max-w-md text-center" role="status">
        <div className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full bg-[#C9A227]/15">
          <Check className="h-8 w-8 text-[#C9A227]" weight="bold" aria-hidden="true" />
        </div>
        <h1 className="mb-3 font-display text-3xl font-bold">
          {ready ? "Your workspace is ready!" : "Check your inbox."}
        </h1>
        <p className="mb-6 text-sm leading-relaxed text-white/50">
          {ready ? (
            <>{savedNote} Taking you to your setup checklist…</>
          ) : (
            <>
              We sent a confirmation link to <span className="font-semibold text-white">{form.email.trim()}</span>.
              Open it on this device and your answers save to your profile automatically.
            </>
          )}
        </p>
        {ready ? (
          <Link
            href={next}
            className="inline-flex items-center gap-2 rounded-lg bg-[#CC0000] px-5 py-2.5 text-sm font-bold text-white"
          >
            Continue <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : (
          <Link href="/login" className="text-sm font-semibold text-[#C9A227] hover:underline">
            Already confirmed? Sign in →
          </Link>
        )}
      </div>,
    );
  }

  const meta = STEPS[step];
  const Icon = meta.icon;

  return shell(
    <div className="w-full max-w-[540px] rounded-xl border border-white/[0.06] bg-white/[0.02] px-6 py-8 sm:px-9">
      <div className="mb-8 text-center">
        <p className="font-display text-lg font-bold">
          Artis<span className="text-[#C9A227]">preneur</span>
        </p>
        <h1 className="sr-only">Create your free Artispreneur workspace</h1>
        <p className="mt-1 text-xs text-white/40">Create your free workspace in 3 steps · No card needed</p>
      </div>

      <StepBars current={step} />

      <div key={step} className="animate-fade-in">
        <div className="mb-6 flex items-center gap-3">
          <div
            className={cn(
              "grid h-8 w-8 place-items-center rounded-lg",
              meta.tone === "red" ? "bg-[#CC0000]/15 text-[#FF4D4D]" : "bg-[#C9A227]/15 text-[#C9A227]",
            )}
          >
            <Icon className="h-4 w-4" weight="bold" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-[15px] font-bold" aria-live="polite">
              {meta.title}
            </h2>
            <p className="text-[11px] text-white/40">
              Step {step + 1} of {STEPS.length} · {meta.sub}
            </p>
          </div>
        </div>

        {step === 0 && (
          <div className="flex flex-col gap-3.5">
            {googleEnabled && (
              <>
                <button
                  type="button"
                  onClick={() => void startGoogle()}
                  className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/[0.08]"
                >
                  Continue with Google
                </button>
                <p className="flex items-center gap-3 text-xs text-white/30">
                  <span className="h-px flex-1 bg-white/10" />
                  or with email
                  <span className="h-px flex-1 bg-white/10" />
                </p>
              </>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="su-first" className={labelCls}>First name</label>
                <input id="su-first" data-clarity-mask="true" className={inputCls} placeholder="Your first name"
                  autoComplete="given-name" value={form.firstName} onChange={(e) => update("firstName", e.target.value)} />
              </div>
              <div>
                <label htmlFor="su-last" className={labelCls}>Last name</label>
                <input id="su-last" data-clarity-mask="true" className={inputCls} placeholder="Your last name"
                  autoComplete="family-name" value={form.lastName} onChange={(e) => update("lastName", e.target.value)} />
              </div>
            </div>
            <div>
              <label htmlFor="su-email" className={labelCls}>Email</label>
              <input id="su-email" data-clarity-mask="true" type="email" className={inputCls} placeholder="you@example.com"
                autoComplete="email" value={form.email} onChange={(e) => update("email", e.target.value)} />
            </div>
            <div>
              <label htmlFor="su-password" className={labelCls}>Password ({MIN_PASSWORD}+ characters)</label>
              <input id="su-password" data-clarity-mask="true" type="password" className={inputCls}
                placeholder={`Min ${MIN_PASSWORD} characters`} autoComplete="new-password"
                value={form.password} onChange={(e) => update("password", e.target.value)} />
            </div>
            <p className="text-[11px] leading-relaxed text-white/30">
              Your legal name is used only to pre-fill your own contracts. You can change it any time.
            </p>
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor="su-stage" className={labelCls}>Artist / stage name</label>
              <input id="su-stage" className={inputCls} placeholder="What the world calls you"
                value={form.stageName} onChange={(e) => update("stageName", e.target.value)} />
            </div>
            <fieldset>
              <legend className={labelCls}>I am a…</legend>
              <div className="flex flex-wrap gap-2">
                {ARTIST_TYPES.map((t) => (
                  <Chip key={t} active={form.artistType === t} onClick={() => update("artistType", t)}>{t}</Chip>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className={labelCls}>Primary genre</legend>
              <div className="flex flex-wrap gap-2">
                {GENRES.map((g) => (
                  <Chip key={g} active={form.genre === g} onClick={() => update("genre", g)}>{g}</Chip>
                ))}
              </div>
              {form.genre === "Other" && (
                <input aria-label="Describe your genre" className={cn(inputCls, "mt-2")} placeholder="Describe your sound"
                  value={form.genreOther} onChange={(e) => update("genreOther", e.target.value)} autoFocus />
              )}
            </fieldset>
            <fieldset>
              <legend className={labelCls}>Career stage</legend>
              <div className="flex flex-col gap-2">
                {STAGES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={form.stage === s}
                    onClick={() => update("stage", s)}
                    className={cn(
                      "rounded-lg border px-3.5 py-2.5 text-left text-[13px] font-medium transition-all",
                      form.stage === s
                        ? "border-[#C9A227]/30 bg-[#C9A227]/[0.06] text-[#C9A227]"
                        : "border-white/[0.08] bg-white/[0.02] text-white/55 hover:text-white/80",
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </fieldset>
            <div>
              <label htmlFor="su-city" className={labelCls}>City (optional)</label>
              <input id="su-city" className={inputCls} placeholder="Where you're based"
                value={form.city} onChange={(e) => update("city", e.target.value)} />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-4">
            <fieldset>
              <legend className={labelCls}>Select all that apply. Your first pick is your #1 goal.</legend>
              <div className="flex flex-col gap-2">
                {GOALS.map((goal) => {
                  const on = form.goals.includes(goal);
                  const first = form.goals[0] === goal;
                  return (
                    <button
                      key={goal}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleGoal(goal)}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-left text-[13px] font-medium transition-all",
                        on
                          ? "border-[#C9A227]/30 bg-[#C9A227]/[0.06] text-[#C9A227]"
                          : "border-white/[0.08] bg-white/[0.02] text-white/55 hover:text-white/80",
                      )}
                    >
                      <span
                        className={cn(
                          "grid h-[18px] w-[18px] shrink-0 place-items-center rounded border-[1.5px] transition-all",
                          on ? "border-[#C9A227] bg-[#C9A227]" : "border-white/20",
                        )}
                      >
                        {on && <Check className="h-3 w-3 text-[#050505]" weight="bold" aria-hidden="true" />}
                      </span>
                      <span className="flex-1">{goal}</span>
                      {first && (
                        <span className="rounded-full bg-[#CC0000]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FF6B6B]">
                          #1
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <fieldset>
              <legend className={labelCls}>What&apos;s holding you back most? (optional)</legend>
              <div className="flex flex-wrap gap-2">
                {BOTTLENECKS.map((b) => (
                  <Chip key={b} active={form.bottleneck === b} onClick={() => update("bottleneck", form.bottleneck === b ? "" : b)}>
                    {b}
                  </Chip>
                ))}
              </div>
            </fieldset>
          </div>
        )}
      </div>

      {error && (
        <p className="mt-5 rounded-lg border border-[#CC0000]/30 bg-[#CC0000]/10 px-3.5 py-2.5 text-sm text-[#FF8A8A]" role="alert">
          {error}
        </p>
      )}

      <div className="mt-8 flex items-center justify-between">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-[13px] font-semibold text-white/50 hover:text-white"
          >
            <CaretLeft className="h-4 w-4" aria-hidden="true" /> Back
          </button>
        ) : (
          <span />
        )}

        {step < STEPS.length - 1 ? (
          <button
            type="button"
            onClick={() => {
              trackFunnel("signup_onboarding_step", { step: step + 1 });
              setStep(step + 1);
            }}
            disabled={!canNext}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#CC0000] px-5 py-2.5 text-[13px] font-bold text-white transition-all disabled:cursor-not-allowed disabled:bg-white/5 disabled:text-white/25"
          >
            Next <CaretRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void submit()}
            disabled={!canNext || phase === "working"}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-br from-[#CC0000] to-[#C9A227] px-6 py-2.5 text-[13px] font-bold text-white shadow-[0_4px_20px_rgba(201,162,39,0.2)] transition-all disabled:cursor-not-allowed disabled:opacity-40"
          >
            {phase === "working" ? "Creating your workspace…" : "Create my workspace"}
            <Sparkle className="h-4 w-4" weight="fill" aria-hidden="true" />
          </button>
        )}
      </div>

      <p className="mt-6 text-center text-xs text-white/35">
        Already have an account?{" "}
        <AuthSwitchLink to="/login" className="font-semibold text-[#C9A227]">
          Sign in
        </AuthSwitchLink>
      </p>
    </div>,
  );
}
