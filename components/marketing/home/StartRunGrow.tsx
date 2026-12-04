"use client";

import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { ArrowRight } from "@phosphor-icons/react";
import { SkillIconTile } from "@/components/skills/SkillIcon";
import { cn } from "@/lib/utils";

export type SrgCard = {
  slug: string;
  name: string;
  tagline: string;
  href: string;
  icon: string;
  category: string;
  price: string;
};

export type SrgTab = {
  id: string;
  /** "01 · START" kicker from the reference page. */
  kicker: string;
  /** Short tab label: Start / Run / Grow. */
  label: string;
  /** Panel heading: Make It Official / Protect Your Catalog / Expand Your Reach. */
  title: string;
  /** One-line bullets from the reference page that match real playbooks. */
  points: string[];
  cards: SrgCard[];
};

/**
 * "Start it. Run it. Grow it." — three tabs, each a grid of real playbook cards.
 * WAI-ARIA tabs pattern: roving tabindex, Arrow/Home/End keys, automatic activation.
 * All panels stay in the DOM (inactive ones are `hidden`) so the content is crawlable
 * and the first panel shows without JavaScript.
 */
export function StartRunGrow({ tabs }: { tabs: SrgTab[] }) {
  const [active, setActive] = useState(0);
  const base = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const focusTab = (i: number) => {
    const next = (i + tabs.length) % tabs.length;
    setActive(next);
    refs.current[next]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      focusTab(i + 1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      focusTab(i - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      focusTab(0);
    } else if (e.key === "End") {
      e.preventDefault();
      focusTab(tabs.length - 1);
    }
  };

  return (
    <div className="mt-12">
      <div
        role="tablist"
        aria-label="Start it. Run it. Grow it."
        className="mx-auto grid max-w-xl grid-cols-3 gap-1 rounded-full border border-[color:var(--hv-line)] bg-white p-1 shadow-sm"
      >
        {tabs.map((t, i) => {
          const selected = i === active;
          return (
            <button
              key={t.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${t.id}`}
              aria-selected={selected}
              aria-controls={`${base}-panel-${t.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn(
                "min-h-11 rounded-full px-3 py-2 text-sm font-semibold transition-colors sm:text-base",
                selected
                  ? "bg-brand-gradient text-on-brand shadow-ap-brand"
                  : "text-ink-soft hover:bg-muted hover:text-ink",
              )}
            >
              <span className="mr-1.5 hidden text-xs tabular-nums opacity-70 sm:inline">{String(i + 1).padStart(2, "0")}</span>
              {t.label}
            </button>
          );
        })}
      </div>

      {tabs.map((t, i) => (
        <div
          key={t.id}
          role="tabpanel"
          id={`${base}-panel-${t.id}`}
          aria-labelledby={`${base}-tab-${t.id}`}
          hidden={i !== active}
          tabIndex={0}
          className="mt-10 focus-visible:outline-offset-8"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">{t.kicker}</p>
            <h3 className="mt-2 font-display text-3xl font-semibold text-[color:var(--hv-ink)] sm:text-4xl">{t.title}</h3>
            <span className="ap-rule mx-auto mt-4" aria-hidden="true" />
            <ul className="mt-5 flex flex-wrap justify-center gap-2">
              {t.points.map((p) => (
                <li
                  key={p}
                  className="rounded-full border border-[color:var(--hv-line)] bg-white px-3.5 py-1.5 text-sm text-[color:var(--hv-ink-soft)]"
                >
                  {p}
                </li>
              ))}
            </ul>
          </div>

          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {t.cards.map((c) => (
              <li key={c.slug}>
                <Link
                  href={c.href}
                  className="ap-card ap-card-interactive group flex h-full flex-col p-6"
                >
                  <div className="flex items-start justify-between gap-2">
                    <SkillIconTile icon={c.icon as never} category={c.category} />
                    <span className="rounded-full bg-muted px-2.5 py-1 text-sm font-bold tabular-nums text-ink">{c.price}</span>
                  </div>
                  <h4 className="mt-5 font-display text-xl font-semibold text-[color:var(--hv-ink)]">{c.name}</h4>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-[color:var(--hv-ink-soft)]">{c.tagline}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 border-t border-[color:var(--hv-line)] pt-4 text-xs font-bold text-brand">
                    Open playbook <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
