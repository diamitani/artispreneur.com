"use client";

import { useState } from "react";
import { Check } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

/** A quick, local checklist. It makes no account or workspace changes. */
const ITEMS = [
  "Check whether your catalog is registered with your PRO, The MLC, and SoundExchange",
  "Confirm writer names, split percentages, and recording ISRCs",
  "Update your press kit and one-sheet",
  "Review deliverables, terms, and exit clauses before signing",
];

export function ArtistReadinessChecklist() {
  const [done, setDone] = useState<boolean[]>(ITEMS.map(() => false));
  const count = done.filter(Boolean).length;
  const toggle = (i: number) => setDone((d) => d.map((v, j) => (j === i ? !v : v)));

  return (
    <section aria-labelledby="artist-readiness-heading" className="border-t border-[color:var(--hv-line)] py-12 sm:py-16">
      <div className="mx-auto max-w-[700px] px-4 sm:px-6 lg:px-8">
        <div className="ap-card p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="artist-readiness-heading" className="font-display text-xl font-semibold text-[color:var(--hv-ink)]">Artist readiness checklist</h2>
              <p className="mt-1 text-sm text-[color:var(--hv-ink-soft)]">Mark what you have done. This checklist resets when you reload.</p>
            </div>
            <span className="shrink-0 rounded-full bg-gold-soft px-3 py-1 text-xs font-bold text-gold-ink" aria-live="polite">
              {count} / {ITEMS.length} Complete
            </span>
          </div>
          <div
            className="mt-5 h-2 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="Artist readiness checklist progress"
            aria-valuemin={0}
            aria-valuemax={ITEMS.length}
            aria-valuenow={count}
          >
            <div className="h-full rounded-full bg-brand-gradient transition-all duration-300" style={{ width: `${(count / ITEMS.length) * 100}%` }} />
          </div>
          <ul className="mt-5 space-y-2.5">
            {ITEMS.map((label, i) => (
              <li key={label}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={done[i]}
                  onClick={() => toggle(i)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-colors",
                    done[i]
                      ? "border-emerald-300 bg-emerald-50 text-ink"
                      : "border-[color:var(--hv-line)] bg-white text-[color:var(--hv-ink-soft)] hover:border-emerald-300",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-6 w-6 shrink-0 place-items-center rounded-full border",
                      done[i] ? "border-transparent bg-brand-gradient text-on-brand" : "border-[color:var(--hv-line)] bg-white text-transparent",
                    )}
                    aria-hidden="true"
                  >
                    <Check className="h-3.5 w-3.5" weight="bold" />
                  </span>
                  <span className={done[i] ? "line-through decoration-emerald-600/40" : undefined}>{label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
