"use client";

import { useState } from "react";
import Link from "next/link";
import {
  QUESTIONS,
  METHOD_STEPS,
  getProfile,
  optionLabel,
  type Answers,
} from "./quiz-content";
import { CheckoutButton } from "@/components/billing/CheckoutButton";
import {
  ALL_ACCESS_SLUG,
  ALL_ACCESS_PRICE_CENTS,
  formatPriceCents,
} from "@/lib/products";

type Stage = "hook" | "quiz" | "gate" | "result" | "method" | "pricing";

/** Set once the visitor has seen their personalized plan (quiz gate). */
const QUIZ_PLAN_SEEN_KEY = "ap-quiz-plan-seen";

function emitEvent(type: string) {
  void fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type, path: "/quiz" }),
  }).catch(() => {});
}

interface QuizFunnelProps {
  directoryLabel: string;
  courseCount: number;
}

export function QuizFunnel({ directoryLabel, courseCount }: QuizFunnelProps) {
  const [stage, setStage] = useState<Stage>("hook");
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});

  const price = formatPriceCents(ALL_ACCESS_PRICE_CENTS);
  const question = QUESTIONS[qIndex];
  const profile = getProfile(answers);

  function answer(optionId: string) {
    const next = { ...answers, [question.id]: optionId };
    setAnswers(next);
    if (qIndex === 2) {
      // The 3-question gate: show a real, personalized plan preview and
      // offer the save (signup) before asking for more answers.
      // The marker tells the nudge layer to stop inviting this visitor to
      // take the quiz they just finished.
      try { window.localStorage.setItem(QUIZ_PLAN_SEEN_KEY, "1"); } catch { /* private mode */ }
      setStage("gate");
    } else if (qIndex + 1 < QUESTIONS.length) {
      setQIndex(qIndex + 1);
    } else {
      emitEvent("quiz_completed");
      try { window.localStorage.setItem(QUIZ_PLAN_SEEN_KEY, "1"); } catch { /* private mode */ }
      setStage("result");
    }
  }

  function goBack() {
    if (qIndex > 0) setQIndex(qIndex - 1);
    else setStage("hook");
  }

  /* ---------------- Hook ---------------- */
  if (stage === "hook") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 sm:py-24">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
          The 2-minute artist business diagnostic
        </p>
        <h1 className="mt-6 font-display text-4xl font-bold leading-tight text-ink sm:text-6xl">
          The music&rsquo;s done.
          <br />
          The business isn&rsquo;t.
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
          Answer 3 quick questions to see your plan preview, then 4 more to
          sharpen it. We&rsquo;ll build your{" "}
          <strong className="text-ink">Artist Business Profile</strong> — the
          exact pattern blocking your music business, and the three moves that
          unlock it.
        </p>
        <button
          type="button"
          onClick={() => {
            emitEvent("quiz_started");
            setStage("quiz");
          }}
          className="mt-10 inline-block rounded-ap bg-brand px-10 py-4 text-lg font-semibold text-white shadow-ap transition-transform hover:-translate-y-0.5 hover:bg-brand-deep"
        >
          Find my block
        </button>
        <p className="mt-4 text-sm font-medium text-ink-soft">
          Free · 2 minutes · no card
        </p>
        <div className="mx-auto mt-12 flex max-w-xl flex-wrap items-center justify-center gap-2">
          {[
            `${directoryLabel}-contact industry directory`,
            "7-agent AI team",
            `${courseCount} Academy courses`,
            `${price}/mo · cancel anytime`,
          ].map((chip) => (
            <span
              key={chip}
              className="rounded-full border border-line bg-card px-4 py-1.5 text-xs font-semibold text-ink-soft shadow-ap"
            >
              {chip}
            </span>
          ))}
        </div>
      </div>
    );
  }

  /* ---------------- Quiz ---------------- */
  if (stage === "quiz") {
    const progress = Math.round(((qIndex + 1) / QUESTIONS.length) * 100);
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-3 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">
          <span>
            Question {qIndex + 1} of {QUESTIONS.length}
          </span>
          <span>{progress}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-line/60">
          <div
            className="h-full rounded-full bg-brand transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <h2 className="mt-10 font-display text-3xl font-bold text-ink sm:text-4xl">
          {question.question}
        </h2>
        <div className="mt-8 space-y-3">
          {question.options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => answer(opt.id)}
              className="w-full rounded-ap border border-line bg-card p-5 text-left shadow-ap transition-all hover:-translate-y-0.5 hover:border-brand hover:shadow-lg"
            >
              <span className="block font-display text-lg font-bold text-ink">
                {opt.label}
              </span>
              <span className="mt-1 block text-sm text-ink-soft">{opt.sub}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={goBack}
          className="mt-8 text-sm font-semibold text-ink-faint hover:text-brand"
        >
          ← Back
        </button>
      </div>
    );
  }

  /* ---------------- Gate (after question 3): plan preview + save ---------------- */
  if (stage === "gate") {
    const gateProfile = getProfile(answers);
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.24em] text-brand">
          Your plan preview, from 3 answers
        </p>
        <h2 className="mt-4 text-center font-display text-4xl font-bold text-ink sm:text-5xl">
          {gateProfile.name}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-center text-lg text-ink-soft">
          {gateProfile.headline}
        </p>
        <div className="mt-10 rounded-ap border border-line bg-card p-8 shadow-ap">
          <h3 className="font-display text-xl font-bold text-ink">What we see so far</h3>
          <ul className="mt-5 space-y-2 text-sm text-ink-soft">
            <li className="flex gap-3">
              <span className="font-bold text-brand">→</span>
              <span>You&apos;re {optionLabel("stage", answers.stage ?? "").toLowerCase()}.</span>
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-brand">→</span>
              <span>Your week gets eaten by {optionLabel("timeEater", answers.timeEater ?? "").toLowerCase()}.</span>
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-brand">→</span>
              <span>Your first move: {gateProfile.moves[0]?.move ?? "Set up your artist profile and roadmap."}</span>
            </li>
          </ul>
          <p className="mt-5 border-t border-line pt-5 text-sm text-ink-soft">
            Save this plan to a free account and it becomes your working roadmap, with 20 free
            assistant messages a day to act on it. Or keep going: 4 more questions sharpen the
            full profile.
          </p>
        </div>
        <div className="mt-8 flex flex-col items-center gap-4">
          <Link
            href="/signup?next=/intake"
            className="inline-block rounded-ap bg-brand px-10 py-4 text-lg font-semibold text-white shadow-ap transition-transform hover:-translate-y-0.5 hover:bg-brand-deep"
          >
            Save my plan — create free account
          </Link>
          <button
            type="button"
            onClick={() => {
              setQIndex(3);
              setStage("quiz");
            }}
            className="text-sm font-semibold text-ink-soft hover:text-brand"
          >
            Keep going, 4 more questions →
          </button>
        </div>
      </div>
    );
  }

  /* ---------------- Result (the mirror) ---------------- */
  if (stage === "result") {
    const sees = [
      `You're ${optionLabel("stage", answers.stage).toLowerCase()}.`,
      `Your week gets eaten by ${optionLabel("timeEater", answers.timeEater).toLowerCase()}.`,
      `You've already tried ${optionLabel("tried", answers.tried).toLowerCase()}.`,
      `Royalties: ${optionLabel("royalty", answers.royalty).toLowerCase()}.`,
      `Catalog: ${optionLabel("catalog", answers.catalog).toLowerCase()}.`,
    ];
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.24em] text-brand">
          Your Artist Business Profile
        </p>
        <h2 className="mt-4 text-center font-display text-4xl font-bold text-ink sm:text-5xl">
          {profile.name}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-center text-lg text-ink-soft">
          {profile.headline}
        </p>

        <div className="mt-10 rounded-ap border border-line bg-card p-8 shadow-ap">
          <h3 className="font-display text-xl font-bold text-ink">
            What we see
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            {profile.pattern}
          </p>
          <ul className="mt-5 space-y-2 text-sm text-ink-soft">
            {sees.map((line) => (
              <li key={line} className="flex gap-3">
                <span className="font-bold text-brand">→</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 border-t border-line pt-5 text-xs text-ink-faint">
            Built from your 7 answers — nothing else. No account, no tracking,
            no card.
          </p>
        </div>

        <div className="mt-8 rounded-ap border-2 border-brand bg-card p-8 shadow-ap">
          <h3 className="font-display text-xl font-bold text-ink">
            Your three moves
          </h3>
          <ul className="mt-5 space-y-4">
            {profile.moves.map((m) => (
              <li key={m.team} className="flex gap-4">
                <span className="inline-block h-fit shrink-0 rounded-full bg-brand px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
                  {m.team}
                </span>
                <span className="text-sm leading-relaxed text-ink-soft">
                  {m.move}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-6 rounded-ap bg-brand/10 p-4 text-sm font-semibold text-ink">
            You said one properly set-up release is worth{" "}
            {optionLabel("valueAnchor", answers.valueAnchor).toLowerCase()} to
            you. All-Access is {price}/mo.
          </p>
        </div>

        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={() => setStage("method")}
            className="inline-block rounded-ap bg-brand px-10 py-4 text-lg font-semibold text-white shadow-ap transition-transform hover:-translate-y-0.5 hover:bg-brand-deep"
          >
            See how All-Access works
          </button>
          <p className="mt-3 text-sm text-ink-faint">
            90 seconds. Then the price.
          </p>
        </div>
      </div>
    );
  }

  /* ---------------- Method (explainer) ---------------- */
  if (stage === "method") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.24em] text-brand">
          The method
        </p>
        <h2 className="mx-auto mt-4 max-w-2xl text-center font-display text-3xl font-bold text-ink sm:text-5xl">
          One workspace. Seven teams. You make the calls.
        </h2>

        <div className="mt-10 overflow-hidden rounded-ap border border-line bg-ink shadow-ap">
          <video
            className="aspect-video w-full"
            controls
            preload="metadata"
            poster="/videos/all-access-poster.jpg"
            src="/videos/all-access-explainer.mp4"
          >
            Your browser doesn&rsquo;t support video — the short version is
            below.
          </video>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {METHOD_STEPS.map((s) => (
            <div
              key={s.n}
              className="rounded-ap border border-line bg-card p-6 shadow-ap"
            >
              <p className="font-display text-3xl font-bold text-brand">{s.n}</p>
              <h3 className="mt-2 font-display text-xl font-bold text-ink">
                {s.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {s.body}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-ap bg-elevated p-8 text-center">
          <p className="text-sm leading-relaxed text-ink-soft">
            A music manager: <strong className="text-ink">$2,000+/mo</strong>. A
            consultant: <strong className="text-ink">$150/hr</strong>.
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-ink">
            All-Access: {price}/mo — the whole operating system.
          </p>
        </div>

        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={() => setStage("pricing")}
            className="inline-block rounded-ap bg-brand px-10 py-4 text-lg font-semibold text-white shadow-ap transition-transform hover:-translate-y-0.5 hover:bg-brand-deep"
          >
            Show me the price
          </button>
        </div>
      </div>
    );
  }

  /* ---------------- Pricing (the reveal) ---------------- */
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="text-center text-xs font-semibold uppercase tracking-[0.24em] text-brand">
        Your price
      </p>
      <h2 className="mt-4 text-center font-display text-4xl font-bold text-ink sm:text-5xl">
        {price}
        <span className="text-xl font-semibold text-ink-soft">/month</span>
      </h2>
      <p className="mx-auto mt-4 max-w-xl text-center text-lg text-ink-soft">
        The full music business operating system. Cancel anytime — keep access
        until the end of your billing period.
      </p>

      <div className="mt-10 rounded-ap border-2 border-brand bg-card p-8 shadow-ap">
        <p className="inline-block rounded-full bg-brand px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-white">
          All-Access Agent
        </p>
        <ul className="mt-6 space-y-3 text-sm text-ink-soft">
          {[
            "Your full 7-agent AI team: Manager, Business Manager, Publicist, Release Manager, Booking Agent, Content Director and Outreach Manager",
            `${directoryLabel}-contact industry directory with CSV export`,
            `The full Academy (${courseCount} courses) + unlimited contracts + PRO/royalty setup + EPK builder`,
            "Every new service we ship, included automatically",
            "Cancel anytime — your saved work stays in your workspace",
          ].map((item) => (
            <li key={item} className="flex gap-3">
              <span className="font-bold text-brand">✓</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <CheckoutButton
          slug={ALL_ACCESS_SLUG}
          label={`Go All-Access — ${price}/mo`}
          className="mt-8 w-full rounded-ap bg-brand px-6 py-4 text-lg font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
        />
        <p className="mt-4 text-center text-xs text-ink-faint">
          Secure checkout via Stripe · Cancel anytime · The free plan includes
          20 assistant messages a day, no card needed
        </p>
      </div>

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <div className="rounded-ap border border-line bg-card p-6 shadow-ap">
          <h3 className="font-display text-lg font-bold text-ink">
            Can I cancel?
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Yes — anytime, from your settings. You keep full access until the
            end of the month you&rsquo;ve paid for. No phone calls, no hoops.
          </p>
        </div>
        <div className="rounded-ap border border-line bg-card p-6 shadow-ap">
          <h3 className="font-display text-lg font-bold text-ink">
            What are token costs?
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            The free plan includes 20 assistant messages a day on free models,
            and adding your own free AI key makes chats unlimited. On paid
            plans, heavy assistant usage is itemized in your account, so you
            always see it before anything is charged.
          </p>
        </div>
      </div>

      <p className="mt-10 text-center text-sm text-ink-soft">
        Not ready?{" "}
        <Link
          href="/signup?next=/free"
          className="font-semibold text-brand hover:underline"
        >
          Start free
        </Link>{" "}
        — profile, business-registration wizard, and directory browsing cost
        nothing.
      </p>
    </div>
  );
}
