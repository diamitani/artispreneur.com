"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Sparkle } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

/** Checklist items and copy come from Patrick's reference page (patrick-reference.html). */
const ITEMS = [
  "Register catalog with PRO, The MLC & SoundExchange",
  "Verify legal writer names, 100% splits & ISRCs",
  "Publish an updated EPK & brand one-sheet",
  "Review deliverables, term & exit clauses before signing",
];

export function MeetArtie() {
  const [done, setDone] = useState<boolean[]>([true, false, false, false]);
  const count = done.filter(Boolean).length;
  const toggle = (i: number) => setDone((d) => d.map((v, j) => (j === i ? !v : v)));

  return (
    <section id="artie" className="scroll-mt-24 border-t border-[color:var(--hv-line)] py-20 sm:py-24">
      <div className="mx-auto grid max-w-[1120px] items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <div className="text-center lg:text-left">
          <span className="hv-chip">
            <span className="hv-chip-dot" aria-hidden="true">
              <Sparkle className="h-2.5 w-2.5" weight="fill" />
            </span>
            Your AI operating partner
          </span>
          <h2 className="mt-5 font-display text-4xl font-semibold leading-[1.08] text-[color:var(--hv-ink)] sm:text-5xl">
            Meet Artie. <em className="font-display">One next win, always.</em>
          </h2>
          <p className="mt-5 text-base leading-relaxed text-[color:var(--hv-ink-soft)] sm:text-lg">
            Artie is your day-to-day career operating manager. Instead of generic chat prompts or scattered to-do lists, Artie remembers your catalog, tracks what is missing, delegates to specialist label desks, and turns ambiguous goals into concrete, dated wins you can ship today.
          </p>
          <div className="mt-8 flex justify-center lg:justify-start">
            <Link
              href="/signup"
              className="inline-flex h-12 items-center justify-center rounded-full bg-brand px-7 text-sm font-semibold text-white"
            >
              Start Free at artispreneur.com
            </Link>
          </div>
        </div>

        <div className="ap-card p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-semibold text-[color:var(--hv-ink)]">Artist Readiness Checklist</h3>
              <p className="mt-1 text-sm text-[color:var(--hv-ink-soft)]">Click any item to track your foundation</p>
            </div>
            <span className="shrink-0 rounded-full bg-gold-soft px-3 py-1 text-xs font-bold text-gold-ink" aria-live="polite">
              {count} / {ITEMS.length} Complete
            </span>
          </div>
          <div
            className="mt-5 h-2 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="Artist Readiness Checklist progress"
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
