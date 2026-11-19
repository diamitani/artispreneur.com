"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export interface SolutionItem {
  title: string;
  body: string;
  href: string;
  cta: string;
  /** A real, sourced figure for this audience (count, price, or rule). */
  stat: string;
  statLabel: string;
  points: string[];
}

/** Numbered audience list; the selected row drives the big panel. */
export function HomeSolutions({ items }: { items: SolutionItem[] }) {
  const [active, setActive] = useState(0);
  const current = items[active];

  return (
    <div className="mt-12 grid gap-4 rounded-[28px] border border-[color:var(--hv-line)] bg-[color:var(--hv-card)] p-3 shadow-[0_1px_2px_rgb(42_26_16/0.05)] lg:grid-cols-[1fr_1.05fr]">
      <ul className="space-y-1" role="tablist" aria-label="Who Artispreneur is for">
        {items.map((item, i) => {
          const on = i === active;
          return (
            <li key={item.title}>
              <button
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "flex w-full items-start gap-4 rounded-[20px] px-4 py-4 text-left transition-colors sm:px-5",
                  on ? "bg-[color:var(--hv-espresso)] text-white" : "hover:bg-[color:var(--hv-cream-2)]",
                )}
              >
                <span
                  className={cn(
                    "grid h-10 w-10 shrink-0 place-items-center rounded-xl border text-sm font-semibold",
                    on ? "border-white/25 text-white" : "border-[color:var(--hv-line)] text-[color:var(--hv-ink-soft)]",
                  )}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>
                  <span className="block font-display text-xl sm:text-2xl">{item.title}</span>
                  <span className={cn("mt-1 block text-sm", on ? "text-white/75" : "text-[color:var(--hv-ink-soft)]")}>
                    {item.body}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="hv-glow relative flex min-h-[340px] flex-col justify-end overflow-hidden rounded-[22px] p-5 sm:p-7" role="tabpanel">
        <div className="hv-glass rounded-2xl p-5 sm:p-6">
          <p className="font-display text-5xl leading-none text-[color:var(--hv-ink)] sm:text-6xl">{current.stat}</p>
          <p className="mt-2 text-sm text-[color:var(--hv-ink-soft)]">{current.statLabel}</p>
          <ul className="mt-5 grid gap-2 text-sm text-[color:var(--hv-ink)] sm:grid-cols-2">
            {current.points.map((p) => (
              <li key={p} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                {p}
              </li>
            ))}
          </ul>
          <Link
            href={current.href}
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[color:var(--hv-espresso)] px-5 text-sm font-semibold text-white transition-colors hover:bg-black"
          >
            {current.cta} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
