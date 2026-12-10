"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";

// ------------------------------------------------------------------ types

interface PublicQuestion {
  q: string;
  options: string[];
}
interface CurriculumSection {
  id: string;
  title: string;
  kind: string;
  eyebrow: string;
  body: string;
  takeaways: string[];
  questionCount: number;
  quiz: PublicQuestion[];
}
interface CurriculumData {
  slug: string;
  title: string;
  excerpt: string;
  youtubeId: string | null;
  sections: CurriculumSection[];
}
interface ProgressSection {
  sectionId: string;
  status: string;
  score: number | null;
  passed: boolean;
  attempts: number;
  xpEarned: number;
  completedAt: string | null;
  locked: boolean;
}
interface QuizFeedback {
  correct: boolean;
  explanation: string;
}
interface QuizResult {
  correct: number;
  total: number;
  passed: boolean;
  perfect: boolean;
  score: number;
  xpEarned: number;
  courseBonusXp: number;
  totalXp: number;
  level: number;
  currentStreak: number;
  badges: string[];
  certificateCode: string | null;
  feedback: QuizFeedback[];
}

// ------------------------------------------------------------- checklist

function parseChecklist(body: string): { items: string[]; rest: string } {
  const items: string[] = [];
  const restLines: string[] = [];
  for (const line of body.split("\n")) {
    const m = /^- \[ \] (.+)$/.exec(line.trim());
    if (m) items.push(m[1]);
    else restLines.push(line);
  }
  return { items, rest: restLines.join("\n").trim() };
}

// ----------------------------------------------------------------- client

export function LearnClient({ slug, hasOverview }: { slug: string; hasOverview: boolean }) {
  const [curriculum, setCurriculum] = useState<CurriculumData | null>(null);
  const [progress, setProgress] = useState<ProgressSection[] | null>(null);
  const [courseCompleted, setCourseCompleted] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("watch");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checklist, setChecklist] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadProgress = useCallback(async () => {
    const res = await fetch(`/api/academy/progress?slug=${encodeURIComponent(slug)}`);
    if (!res.ok) throw new Error("progress");
    const data = await res.json();
    const course = data.courses?.[0];
    if (course) {
      setProgress(course.sections);
      setCourseCompleted(course.completed);
      // Auto-advance to first incomplete section
      const firstOpen = course.sections.find(
        (s: ProgressSection) => !s.passed && !s.locked,
      );
      if (firstOpen) setActiveSection(firstOpen.sectionId);
    }
  }, [slug]);

  useEffect(() => {
    (async () => {
      try {
        const [curRes] = await Promise.all([
          fetch(`/api/academy/curriculum/${encodeURIComponent(slug)}`),
        ]);
        if (!curRes.ok) throw new Error("curriculum");
        setCurriculum(await curRes.json());
        await loadProgress();
        const saved = localStorage.getItem(`academy-checklist-${slug}`);
        if (saved) setChecklist(JSON.parse(saved));
      } catch {
        setError("Couldn't load this course. Please refresh and try again.");
      } finally {
        setLoading(false);
      }
    })();
  }, [slug, loadProgress]);

  useEffect(() => {
    localStorage.setItem(`academy-checklist-${slug}`, JSON.stringify(checklist));
  }, [checklist, slug]);

  const activeProgress = useMemo(
    () => progress?.find((p) => p.sectionId === activeSection),
    [progress, activeSection],
  );

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  async function handleQuizSubmit(sectionId: string, answers: number[]) {
    const res = await fetch("/api/academy/quiz", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseSlug: slug, sectionId, answers }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error ?? "Submission failed");
    }
    return (await res.json()) as QuizResult;
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <p className="text-ink-soft">Loading your course…</p>
      </div>
    );
  }
  if (error || !curriculum) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <p className="text-danger">{error ?? "Course not found."}</p>
        <Link href="/academy" className="mt-4 inline-block text-brand underline">
          Back to the Academy
        </Link>
      </div>
    );
  }

  const section = curriculum.sections.find((s) => s.id === activeSection)!;
  const { items: checklistItems, rest } = parseChecklist(section.body);
  const doneCount = checklistItems.filter((_, i) => checklist[`${section.id}:${i}`]).length;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-gold-soft shadow-ap">
          {toast}
        </div>
      )}

      {/* Header */}
      <Link href={hasOverview ? `/academy/${slug}` : "/academy/dashboard"} className="text-sm text-ink-faint hover:text-brand">
        {hasOverview ? "← Course overview" : "← My learning"}
      </Link>
      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-brand">
        Interactive course
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">
        {curriculum.title}
      </h1>

      {/* Section tabs */}
      <div className="mt-8 flex gap-2 overflow-x-auto">
        {curriculum.sections.map((s, i) => {
          const p = progress?.find((x) => x.sectionId === s.id);
          const locked = p?.locked ?? i > 0;
          const passed = p?.passed ?? false;
          const isActive = s.id === activeSection;
          return (
            <button
              key={s.id}
              disabled={locked}
              onClick={() => setActiveSection(s.id)}
              className={`flex shrink-0 items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? "border-brand bg-brand text-white"
                  : locked
                    ? "cursor-not-allowed border-line bg-elevated text-ink-faint opacity-60"
                    : passed
                      ? "border-green-600 bg-green-50 text-ink"
                      : "border-line bg-elevated text-ink-soft hover:border-ink-faint"
              }`}
            >
              {locked ? "🔒" : passed ? "✓" : `${i + 1}.`} {s.title}
            </button>
          );
        })}
      </div>

      {courseCompleted && (
        <div className="mt-6 rounded-ap border border-gold bg-gold-soft/40 p-6 text-center">
          <p className="font-display text-2xl font-bold text-ink">Course complete! 🏆</p>
          <p className="mt-1 text-sm text-ink-soft">
            You&apos;ve passed all three sections. Your certificate is ready.
          </p>
          <Link
            href="/academy/dashboard"
            className="mt-4 inline-flex items-center justify-center rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-gold-soft"
          >
            View dashboard & certificate →
          </Link>
        </div>
      )}

      {/* Section content */}
      <div className="mt-8" key={section.id}>
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
          {section.eyebrow}
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold text-ink">{section.title}</h2>

        {section.kind === "video" && curriculum.youtubeId && (
          <div className="mt-6 overflow-hidden rounded-ap border border-line shadow-ap">
            <div className="aspect-video w-full">
              <iframe
                className="h-full w-full"
                src={`https://www.youtube.com/embed/${curriculum.youtubeId}`}
                title={curriculum.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        )}

        {rest && (
          <div className="prose-academy mt-6 max-w-none text-ink-soft">
            <ReactMarkdown>{rest}</ReactMarkdown>
          </div>
        )}

        {section.takeaways.length > 0 && (
          <div className="mt-6 rounded-ap border border-line bg-elevated p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
              Lock it in
            </p>
            <ul className="mt-3 space-y-2">
              {section.takeaways.map((t, i) => (
                <li key={i} className="flex gap-3 text-sm text-ink">
                  <span className="font-bold text-gold">✦</span> {t}
                </li>
              ))}
            </ul>
          </div>
        )}

        {checklistItems.length > 0 && (
          <div className="mt-6 rounded-ap border border-line bg-gold-soft p-6">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
                Action checklist
              </p>
              <p className="text-xs text-ink-faint">
                {doneCount}/{checklistItems.length} done
              </p>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-brand transition-all"
                style={{
                  width: `${checklistItems.length ? (doneCount / checklistItems.length) * 100 : 0}%`,
                }}
              />
            </div>
            <ul className="mt-4 space-y-2">
              {checklistItems.map((item, i) => {
                const key = `${section.id}:${i}`;
                const done = !!checklist[key];
                return (
                  <li key={i}>
                    <label
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                        done
                          ? "border-green-600/50 bg-green-50/50 text-ink-faint"
                          : "border-line bg-elevated text-ink hover:border-ink-faint"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() =>
                          setChecklist((c) => ({ ...c, [key]: !c[key] }))
                        }
                        className="mt-0.5 h-4 w-4 accent-[var(--ap-brand)]"
                      />
                      <span className={done ? "line-through" : ""}>{item}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Quiz — wired to the server-side scoring endpoint */}
        <QuizSection
          section={section}
          slug={slug}
          onSubmitted={async (result) => {
            showToast(
              result.passed
                ? `+${result.xpEarned} XP${result.courseBonusXp ? ` · +${result.courseBonusXp} course bonus` : ""}`
                : "Quiz submitted — review and retry",
            );
            await loadProgress();
          }}
          submitQuiz={handleQuizSubmit}
        />

        {/* Prev / next */}
        <div className="mt-8 flex items-center justify-between">
          <SectionNavButton
            direction="prev"
            sections={curriculum.sections}
            activeSection={activeSection}
            progress={progress}
            onNav={setActiveSection}
          />
          <SectionNavButton
            direction="next"
            sections={curriculum.sections}
            activeSection={activeSection}
            progress={progress}
            onNav={setActiveSection}
          />
        </div>
      </div>

      <style jsx>{`
        .prose-academy :global(h2) {
          font-family: var(--ap-font-display);
          font-size: 1.4rem;
          font-weight: 700;
          color: var(--ap-ink);
          margin: 1.5rem 0 0.75rem;
        }
        .prose-academy :global(p) {
          margin: 0.75rem 0;
          line-height: 1.7;
        }
        .prose-academy :global(ul) {
          margin: 0.75rem 0;
          padding-left: 1.25rem;
          list-style: disc;
        }
        .prose-academy :global(li) {
          margin: 0.4rem 0;
          line-height: 1.6;
        }
        .prose-academy :global(strong) {
          color: var(--ap-ink);
          font-weight: 700;
        }
        .prose-academy :global(blockquote) {
          border-left: 3px solid var(--ap-gold);
          padding-left: 1rem;
          font-style: italic;
          margin: 1rem 0;
        }
      `}</style>
    </div>
  );
}

// ------------------------------------------------------- quiz wired to API

function QuizSection({
  section,
  slug,
  submitQuiz,
  onSubmitted,
}: {
  section: CurriculumSection;
  slug: string;
  submitQuiz: (sectionId: string, answers: number[]) => Promise<QuizResult>;
  onSubmitted: (result: QuizResult) => Promise<void>;
}) {
  const [answers, setAnswers] = useState<number[]>(() =>
    section.quiz.map(() => -1),
  );
  const [result, setResult] = useState<QuizResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAnswers(section.quiz.map(() => -1));
    setResult(null);
    setError(null);
  }, [section.id, section.quiz]);

  const allAnswered = answers.every((a) => a >= 0);

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const r = await submitQuiz(section.id, answers);
      setResult(r);
      await onSubmitted(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Submission failed. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-8 rounded-ap border border-line bg-elevated p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
        Knowledge check
      </p>
      <h3 className="mt-2 font-display text-2xl font-bold text-ink">
        Prove you know it
      </h3>
      <p className="mt-1 text-sm text-ink-soft">
        Get {Math.ceil(section.quiz.length * (2 / 3))} of {section.quiz.length}{" "}
        right to pass and unlock the next section.
      </p>

      <div className="mt-6 space-y-8">
        {section.quiz.map((question, qi) => {
          const fb = result?.feedback[qi];
          return (
            <fieldset key={`${section.id}-${qi}`} disabled={result !== null}>
              <legend className="font-semibold text-ink">
                <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-ink text-xs font-bold text-gold-soft">
                  {qi + 1}
                </span>
                {question.q}
              </legend>
              <div className="mt-3 space-y-2">
                {question.options.map((opt, oi) => {
                  const selected = answers[qi] === oi;
                  const isRight = !!fb?.correct && selected;
                  const isWrong = !!fb && !fb.correct && selected;
                  return (
                    <label
                      key={oi}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                        isRight
                          ? "border-green-600 bg-green-50 text-ink"
                          : isWrong
                            ? "border-brand bg-brand/10 text-ink"
                            : selected
                              ? "border-brand bg-brand/5 text-ink"
                              : "border-line bg-gold-soft text-ink-soft hover:border-ink-faint"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${section.id}-${qi}`}
                        checked={selected}
                        onChange={() => {
                          const next = [...answers];
                          next[qi] = oi;
                          setAnswers(next);
                        }}
                        className="mt-0.5 accent-[var(--ap-brand)]"
                      />
                      <span>{opt}</span>
                      {isRight && (
                        <span className="ml-auto font-bold text-green-700">✓</span>
                      )}
                      {isWrong && (
                        <span className="ml-auto font-bold text-brand">✗</span>
                      )}
                    </label>
                  );
                })}
              </div>
              {fb && (
                <p className="mt-2 rounded-lg bg-ink/5 px-4 py-2 text-sm text-ink-soft">
                  <span className="font-semibold text-ink">Why: </span>
                  {fb.explanation}
                </p>
              )}
            </fieldset>
          );
        })}
      </div>

      {error && <p className="mt-4 text-sm text-danger">{error}</p>}

      {!result ? (
        <button
          onClick={submit}
          disabled={!allAnswered || submitting}
          className="mt-6 inline-flex items-center justify-center rounded-full bg-brand px-8 py-3 font-semibold text-white shadow-ap transition hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-40"
        >
          {submitting ? "Checking…" : "Submit answers"}
        </button>
      ) : (
        <QuizResultCard
          result={result}
          slug={slug}
          onRetake={() => {
            setResult(null);
            setAnswers(section.quiz.map(() => -1));
          }}
        />
      )}
    </div>
  );
}

function QuizResultCard({
  result,
  slug,
  onRetake,
}: {
  result: QuizResult;
  slug: string;
  onRetake: () => void;
}) {
  return (
    <div
      className={`mt-6 rounded-ap border p-6 ${
        result.passed
          ? "border-gold bg-gold-soft/40"
          : "border-line bg-gold-soft"
      }`}
    >
      <p className="font-display text-2xl font-bold text-ink">
        {result.passed ? (
          <>Passed — {result.correct}/{result.total} correct 🎉</>
        ) : (
          <>Not yet — {result.correct}/{result.total} correct</>
        )}
      </p>
      <p className="mt-1 text-sm text-ink-soft">
        {result.passed ? (
          <>
            +{result.xpEarned} XP{result.perfect && " — perfect score bonus!"}
            {result.courseBonusXp > 0 &&
              ` · +${result.courseBonusXp} XP course bonus`}
            {" · "}Level {result.level} · {result.currentStreak}-day streak
          </>
        ) : (
          "Review the explanations above and try again — attempts are unlimited and your best score counts."
        )}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        {result.certificateCode && (
          <Link
            href={`/academy/certificate/${result.certificateCode}`}
            className="inline-flex items-center justify-center rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-gold-soft transition hover:opacity-90"
          >
            View your certificate →
          </Link>
        )}
        {!result.passed && (
          <button
            onClick={onRetake}
            className="inline-flex items-center justify-center rounded-full border border-ink px-6 py-2.5 text-sm font-semibold text-ink transition hover:bg-ink hover:text-gold-soft"
          >
            Retake the quiz
          </button>
        )}
        {result.passed && !result.certificateCode && (
          <Link
            href={`/learn/${slug}`}
            className="inline-flex items-center justify-center rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep"
          >
            Continue to the next section →
          </Link>
        )}
      </div>
    </div>
  );
}

function SectionNavButton({
  direction,
  sections,
  activeSection,
  progress,
  onNav,
}: {
  direction: "prev" | "next";
  sections: CurriculumSection[];
  activeSection: string;
  progress: ProgressSection[] | null;
  onNav: (id: string) => void;
}) {
  const idx = sections.findIndex((s) => s.id === activeSection);
  const target = direction === "prev" ? sections[idx - 1] : sections[idx + 1];
  if (!target) return <span />;
  const locked =
    progress?.find((p) => p.sectionId === target.id)?.locked ?? true;
  return (
    <button
      disabled={locked}
      onClick={() => onNav(target.id)}
      className="rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-ink-soft transition hover:border-ink-faint hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
    >
      {direction === "prev" ? `← ${target.title}` : `${target.title} →`}
    </button>
  );
}
