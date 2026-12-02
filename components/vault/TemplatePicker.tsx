"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, MagnifyingGlass, Warning } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import type { ContractCard, ContractCategory } from "@/lib/contracts/library";

/**
 * Searchable grid of the contract library. Used in Contracts ("New contract")
 * and on the public /contracts page (with a different link target).
 */
export default function TemplatePicker({
  cards,
  categories,
  hrefFor,
  ctaLabel = "Use this template",
}: {
  cards: ContractCard[];
  categories: { id: ContractCategory; label: string }[];
  /** Pattern for each card's link; `{id}` is replaced with the template id. */
  hrefFor: string;
  ctaLabel?: string;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ContractCategory | "all">("all");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cards.filter(
      (c) =>
        (category === "all" || c.category === category) &&
        (!q || `${c.title} ${c.summary} ${c.parties.join(" ")}`.toLowerCase().includes(q)),
    );
  }, [cards, category, query]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative block flex-1">
          <span className="sr-only">Search contracts</span>
          <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search: split sheet, beat lease, manager…"
            className="ap-input h-11 w-full pl-9"
          />
        </label>
        <p className="text-sm text-ink-faint" aria-live="polite">
          {shown.length} of {cards.length} templates
        </p>
      </div>

      <div className="ap-no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter by category">
        {[{ id: "all" as const, label: "All" }, ...categories].map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            aria-pressed={category === c.id}
            className={cn(
              "h-9 shrink-0 rounded-full border px-3.5 text-sm font-semibold transition-colors",
              category === c.id ? "border-ink bg-ink text-white" : "border-line bg-card text-ink-soft hover:border-ink hover:text-ink",
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="rounded-ap border border-dashed border-line p-8 text-center text-sm text-ink-soft">
          No template matches “{query}”. Try a simpler word like “split”, “beat” or “venue”.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((c) => (
            <li key={c.id}>
              <Link href={hrefFor.replace("{id}", c.id)} className="ap-card ap-card-interactive group flex h-full flex-col p-5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">{c.categoryLabel}</span>
                <span className="mt-1 font-display text-lg font-bold leading-snug text-ink">{c.title}</span>
                <span className="mt-2 flex-1 text-sm text-ink-soft">{c.summary}</span>
                <span className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-faint">
                  <span>{c.parties.join(" ↔ ")}</span>
                  {c.redFlags > 0 && (
                    <span className="inline-flex items-center gap-1 text-brand-deep">
                      <Warning className="h-3.5 w-3.5" weight="fill" /> {c.redFlags} red flag{c.redFlags === 1 ? "" : "s"} to watch
                    </span>
                  )}
                </span>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand group-hover:underline">
                  {ctaLabel} <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
