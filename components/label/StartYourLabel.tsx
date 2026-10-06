"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle, Circle } from "@phosphor-icons/react";
import {
  LABEL_STEPS,
  UPGRADE_TRIGGERS,
  progressSummary,
  recommendStructure,
  skillHref,
  type QuizAnswers,
} from "@/lib/label/start-your-label";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "artispreneur:start-your-label:v1";

interface Saved {
  done: string[];
  quiz: QuizAnswers;
}

const EMPTY_QUIZ: QuizAnswers = { otherArtists: false, realLiability: false, steadyIncome: false };

const QUIZ_QUESTIONS: Array<{ key: keyof QuizAnswers; label: string }> = [
  { key: "otherArtists", label: "Will the label release music from artists other than you?" },
  { key: "realLiability", label: "Will you sign contracts or spend money that could put your personal savings at risk?" },
  { key: "steadyIncome", label: "Is the label already earning steady monthly income?" },
];

function load(): Saved {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { done: [], quiz: EMPTY_QUIZ };
    const parsed = JSON.parse(raw) as Partial<Saved>;
    return {
      done: Array.isArray(parsed.done) ? parsed.done.filter((x): x is string => typeof x === "string") : [],
      quiz: { ...EMPTY_QUIZ, ...(parsed.quiz ?? {}) },
    };
  } catch {
    return { done: [], quiz: EMPTY_QUIZ };
  }
}

export function StartYourLabel() {
  const [done, setDone] = useState<Set<string>>(new Set());
  const [quiz, setQuiz] = useState<QuizAnswers>(EMPTY_QUIZ);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = load();
    setDone(new Set(saved.done));
    setQuiz(saved.quiz);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ done: Array.from(done), quiz }));
    } catch {
      // Private window or blocked storage: the page still works, it just won't remember.
    }
  }, [done, quiz, ready]);

  const progress = useMemo(() => progressSummary(done), [done]);
  const rec = useMemo(() => recommendStructure(quiz), [quiz]);

  const toggle = (id: string) =>
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="space-y-8">
      <div className="rounded-ap border border-line bg-card p-5 shadow-ap">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold text-ink">Your label setup</p>
          <p className="text-sm text-ink-soft" aria-live="polite">
            {progress.done} of {progress.total} done
          </p>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-elevated"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percent}
          aria-label="Label setup progress"
        >
          <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${progress.percent}%` }} />
        </div>
        <p className="mt-2 text-xs text-ink-faint">Saved on this device. No account needed.</p>
      </div>

      <section className="rounded-ap border border-line bg-card p-5 shadow-ap sm:p-6" aria-labelledby="quiz-h">
        <h2 id="quiz-h" className="font-display text-xl font-bold text-ink">
          Which structure fits right now?
        </h2>
        <p className="mt-1 text-sm text-ink-soft">Three yes/no questions.</p>
        <div className="mt-4 space-y-3">
          {QUIZ_QUESTIONS.map((q) => (
            <fieldset key={q.key} className="flex flex-wrap items-center justify-between gap-3">
              <legend className="sr-only">{q.label}</legend>
              <span className="max-w-md text-sm text-ink" aria-hidden>
                {q.label}
              </span>
              <div className="flex gap-2">
                {[true, false].map((val) => (
                  <button
                    key={String(val)}
                    type="button"
                    aria-label={`${q.label} ${val ? "Yes" : "No"}`}
                    aria-pressed={quiz[q.key] === val}
                    onClick={() => setQuiz((prev) => ({ ...prev, [q.key]: val }))}
                    className={cn(
                      "rounded-ap border px-4 py-1.5 text-sm font-semibold transition-colors",
                      quiz[q.key] === val
                        ? "border-brand bg-brand text-white"
                        : "border-line bg-elevated text-ink-soft hover:text-ink"
                    )}
                  >
                    {val ? "Yes" : "No"}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <div className="mt-5 rounded-ap border border-brand/30 bg-brand/5 p-4">
          <p className="font-display text-lg font-bold text-ink">{rec.headline}</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">{rec.why}</p>
          <p className="mt-2 text-sm font-semibold text-ink">Next: {rec.nextMove}</p>
        </div>
      </section>

      <ol className="space-y-4">
        {LABEL_STEPS.map((step, idx) => {
          const stepDone = step.tasks.every((_, i) => done.has(`${step.id}:${i}`));
          return (
            <li key={step.id} className="rounded-ap border border-line bg-card p-5 shadow-ap sm:p-6">
              <div className="flex items-start gap-4">
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                    stepDone ? "bg-brand text-white" : "bg-brand/10 text-brand"
                  )}
                  aria-hidden
                >
                  {stepDone ? <CheckCircle className="h-5 w-5" weight="fill" /> : idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-xl font-bold text-ink">{step.title}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-ink-soft">{step.summary}</p>
                  <p className="mt-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink-faint">
                    {step.cost} · {step.time}
                  </p>
                  <ul className="mt-4 space-y-2">
                    {step.tasks.map((task, i) => {
                      const key = `${step.id}:${i}`;
                      const checked = done.has(key);
                      return (
                        <li key={key}>
                          <button
                            type="button"
                            onClick={() => toggle(key)}
                            aria-pressed={checked}
                            className="flex w-full items-start gap-2.5 text-left text-sm text-ink"
                          >
                            {checked ? (
                              <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand" weight="fill" aria-hidden />
                            ) : (
                              <Circle className="mt-0.5 h-5 w-5 shrink-0 text-ink-faint" aria-hidden />
                            )}
                            <span className={cn(checked && "text-ink-faint line-through")}>{task}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {step.pageHref && (
                      <Link
                        href={step.pageHref}
                        className="inline-flex items-center gap-2 rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
                      >
                        {step.pageLabel}
                        <ArrowRight className="h-4 w-4" aria-hidden />
                      </Link>
                    )}
                    {step.skillSlug && (
                      <Link
                        href={skillHref(step.skillSlug)}
                        className={cn(
                          "inline-flex items-center gap-2 rounded-ap px-4 py-2 text-sm font-semibold transition-colors",
                          step.pageHref
                            ? "border border-line text-ink-soft hover:text-ink"
                            : "bg-brand text-white shadow-ap hover:bg-brand-deep",
                        )}
                      >
                        {step.skillLabel}
                        <ArrowRight className="h-4 w-4" aria-hidden />
                      </Link>
                    )}
                    {step.lessonSlug && (
                      <Link
                        href={`/academy/${step.lessonSlug}`}
                        className="inline-flex items-center gap-2 rounded-ap border border-line px-4 py-2 text-sm font-semibold text-ink-soft transition-colors hover:text-ink"
                      >
                        <BookOpen className="h-4 w-4" aria-hidden />
                        {step.lessonLabel}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <section className="rounded-ap border border-line bg-elevated p-5 sm:p-6" aria-labelledby="upgrade-h">
        <h2 id="upgrade-h" className="font-display text-xl font-bold text-ink">
          When to upgrade to an LLC
        </h2>
        <p className="mt-1 text-sm text-ink-soft">
          Starting as a sole proprietor is fine. Move to an LLC the moment any of these is true:
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink">
          {UPGRADE_TRIGGERS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p className="mt-4 text-xs leading-relaxed text-ink-faint">
          Educational guidance, not legal or tax advice. Fees and rules vary by state, so confirm with your state
          website and a CPA or attorney before you file.
        </p>
      </section>
    </div>
  );
}
