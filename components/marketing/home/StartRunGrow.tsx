"use client";

import Link from "next/link";
import { useRef, useState, type KeyboardEvent } from "react";
import { ArrowRight } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

const STAGES = [
  {
    id: "start",
    label: "Start",
    lead: "Set up the business side of your music.",
    items: [
      ["Press kit (EPK)", "Drop in a link and get a researched EPK you can share."],
      ["Business setup", "A copy-ready sheet for filing your LLC with your state."],
      ["Free EIN setup", "Use the checklist to apply directly with the IRS.", "/official?from=home-start"],
      ["Set up P.R.O. registration", "Get help preparing to join a performing rights organization.", "/services/register-with-pro"],
      ["Contracts and splits", "Split sheets and agreements drafted from your terms."],
    ],
    href: "/official?from=home-start",
    cta: "Register your business",
  },
  {
    id: "run",
    label: "Run",
    lead: "Keep the back office in one place.",
    items: [
      ["Your Vault", "Catalogue, tracks and metadata kept with your contracts."],
      ["Artie, your agent", "Reads a contract in plain English and flags missing metadata."],
      ["Royalties", "Tools for registering works and tracking what you are owed."],
    ],
    href: "/product",
    cta: "See the workspace",
  },
  {
    id: "grow",
    label: "Grow",
    lead: "Reach the people and places that move your career.",
    items: [
      ["Contact directory", "Find labels, curators, press and venues to pitch."],
      ["Courses and playbooks", "Step-by-step guides for releases, pitching and more."],
      ["Marketplace", "Skills and tools you can add as you scale."],
    ],
    href: "/agents",
    cta: "Meet Artie",
  },
];

export function StartRunGrow() {
  const [active, setActive] = useState(0);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const go = (i: number) => {
    const n = (i + STAGES.length) % STAGES.length;
    setActive(n);
    refs.current[n]?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); go(i + 1); }
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); go(i - 1); }
  };
  const s = STAGES[active];
  return (
    <section className="py-20 sm:py-24">
      <div className="mx-auto grid max-w-[1120px] gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_1.2fr] lg:gap-14 lg:px-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">One home for your music business</p>
          <div role="tablist" aria-label="Start, run, grow" aria-orientation="vertical" className="mt-6 flex flex-row gap-2 lg:flex-col lg:gap-1">
            {STAGES.map((t, i) => (
              <button
                key={t.id}
                ref={(el) => { refs.current[i] = el; }}
                type="button"
                role="tab"
                id={`srg-tab-${t.id}`}
                aria-selected={i === active}
                aria-controls={`srg-panel-${t.id}`}
                tabIndex={i === active ? 0 : -1}
                onClick={() => setActive(i)}
                onKeyDown={(e) => onKey(e, i)}
                className={cn(
                  "min-h-11 rounded-full border px-5 py-2 text-left font-display transition-colors lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:text-6xl",
                  i === active
                    ? "border-transparent bg-brand text-white lg:bg-transparent lg:text-[color:var(--hv-ink)]"
                    : "border-[color:var(--hv-line)] bg-white text-ink-soft lg:text-[color:var(--hv-ink-soft)]/50 lg:hover:text-[color:var(--hv-ink)]",
                  "text-base",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div role="tabpanel" id={`srg-panel-${s.id}`} aria-labelledby={`srg-tab-${s.id}`} className="ap-card p-6 sm:p-8">
          <p className="font-display text-2xl text-[color:var(--hv-ink)]">{s.lead}</p>
          <ul className="mt-5 divide-y divide-[color:var(--hv-line)]">
            {s.items.map(([t, d, href]) => (
              <li key={t} className="py-3">
                <p className="text-sm font-bold text-[color:var(--hv-ink)]">{href ? <Link href={href} className="text-brand hover:underline">{t}</Link> : t}</p>
                <p className="mt-0.5 text-sm text-[color:var(--hv-ink-soft)]">{d}</p>
              </li>
            ))}
          </ul>
          <Link href={s.href} className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-brand hover:underline">{s.cta} <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </div>
    </section>
  );
}
