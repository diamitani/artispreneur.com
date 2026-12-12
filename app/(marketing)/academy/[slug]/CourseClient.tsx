"use client";

import { useEffect, useState } from "react";
import type { Course } from "@/lib/content";
import { LessonGuide } from "./LessonGuide";

interface CourseClientProps {
  course: Course;
  guide: string | null;
  ebookHref: string | null;
}

const storageKey = (slug: string) => `ap-course-progress:${slug}`;

/**
 * Anonymous-first progress: stored in localStorage now, synced to the
 * workspace account on signup (v1 scaffold).
 */
export function CourseClient({ course, guide, ebookHref }: CourseClientProps) {
  const [checked, setChecked] = useState<string[]>([]);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey(course.slug));
      if (raw) setChecked(JSON.parse(raw));
    } catch {
      /* ignore malformed storage */
    }
    setLoaded(true);
  }, [course.slug]);

  const toggle = (n: string) => {
    setChecked((prev) =>
      prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n]
    );
    setSavedAt(null);
  };

  const save = () => {
    try {
      localStorage.setItem(storageKey(course.slug), JSON.stringify(checked));
      setSavedAt(new Date().toLocaleTimeString());
    } catch {
      /* storage unavailable */
    }
  };

  const pct =
    course.modules.length === 0
      ? 0
      : Math.round((checked.length / course.modules.length) * 100);

  return (
    <>
      {/* Sticky progress bar */}
      <div className="sticky top-16 z-30 border-b border-line bg-bg/95 py-3 backdrop-blur">
        <div className="flex items-center gap-4">
          <div className="flex-1" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Course progress">
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-brand transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
          <span className="text-sm font-semibold text-ink-soft">
            {pct}% · {checked.length}/{course.modules.length} done
          </span>
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
        <div>
          {/* Written lesson guide from the Academy archive */}
          <LessonGuide
            markdown={guide}
            ebookHref={ebookHref}
            courseTitle={course.title}
          />
          <p className="mt-8 text-sm text-ink-faint">
            Work the checklist in the rail to the right as you finish each
            module. Your progress saves automatically to this browser — sign in
            to sync it to your workspace.
          </p>
        </div>

        {/* Checklist rail */}
        <aside aria-label="Course checklist">
          <div className="rounded-ap border border-line bg-card p-6 shadow-ap lg:sticky lg:top-32">
            <h3 className="font-display text-lg font-bold text-ink">
              Mark what you&apos;ve done
            </h3>
            <ul className="mt-4 space-y-2">
              {course.modules.map((m) => (
                <li key={m.n} className="flex items-start gap-1">
                  <label className="flex flex-1 cursor-pointer items-start gap-3 rounded-ap px-2 py-2 transition-colors hover:bg-muted">
                    <input data-clarity-mask="true"
                      type="checkbox"
                      className="mt-1 size-4 accent-[var(--ap-brand)]"
                      checked={checked.includes(m.n)}
                      onChange={() => toggle(m.n)}
                      disabled={!loaded}
                    />
                    <span
                      className={
                        checked.includes(m.n)
                          ? "text-sm text-ink-faint line-through"
                          : "text-sm text-ink"
                      }
                    >
                      {m.n}. {m.title}
                      {typeof m.duration_sec === "number" && (
                        <span className="ml-1 whitespace-nowrap text-xs text-ink-faint">
                          ({Math.floor(m.duration_sec / 60)}:
                          {String(Math.round(m.duration_sec % 60)).padStart(2, "0")})
                        </span>
                      )}
                    </span>
                  </label>
                  {m.video_url && (
                    <a
                      href={m.video_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2.5 shrink-0 text-xs font-semibold text-brand hover:text-brand-deep hover:underline"
                    >
                      Watch ↗
                    </a>
                  )}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={save}
              className="mt-4 w-full rounded-ap bg-brand px-4 py-2.5 font-semibold text-white transition-colors hover:bg-brand-deep"
            >
              Save progress
            </button>
            {savedAt && (
              <p className="mt-2 text-center text-xs text-ink-faint" aria-live="polite">
                Saved at {savedAt} — syncs to your workspace when you sign in.
              </p>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
