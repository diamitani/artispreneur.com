"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CheckCircle, Clock, MagnifyingGlass } from "@phosphor-icons/react";
import type { SkillIcon } from "@/lib/skills/catalog";
import { SkillIconTile } from "@/components/skills/SkillIcon";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface MarketSkill {
  slug: string;
  name: string;
  tagline: string;
  category: string;
  icon: SkillIcon;
  minutes: number;
  deliverables: string[];
  price: string;
  flagship: boolean;
  runHref: string;
  runLabel: string;
  detailHref: string;
}

export default function MarketplaceClient({ skills }: { skills: MarketSkill[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Start here");

  const categories = useMemo(() => ["Start here", "All", ...Array.from(new Set(skills.map((s) => s.category)))], [skills]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return skills.filter((s) => {
      if (q) return `${s.name} ${s.tagline} ${s.category} ${s.deliverables.join(" ")}`.toLowerCase().includes(q);
      if (category === "Start here") return s.flagship;
      if (category === "All") return true;
      return s.category === category;
    });
  }, [skills, query, category]);

  return (
    <div className="space-y-5">
      <label className="relative block">
        <span className="sr-only">Search skills</span>
        <MagnifyingGlass className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-faint" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="What do you need done? Try “EPK”, “split sheet”, “EIN”…"
          className="h-14 w-full rounded-2xl border border-line bg-card pl-12 pr-4 text-[15px] text-ink shadow-ap outline-none transition-colors placeholder:text-ink-faint focus:border-ink"
        />
      </label>

      {!query && (
        <div className="ap-no-scrollbar flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by category">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className={cn(
                "h-9 shrink-0 rounded-full border px-3.5 text-sm font-semibold transition-colors",
                category === c ? "border-ink bg-ink text-white" : "border-line bg-card text-ink-soft hover:border-ink hover:text-ink",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {shown.length === 0 ? (
        <EmptyState title="No skill matches that yet" description="Try another word, or ask Artie — the agent can usually help anyway." />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((s) => (
            <li key={s.slug} className="ap-card ap-card-interactive flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <SkillIconTile icon={s.icon} category={s.category} />
                <div className="flex flex-wrap justify-end gap-1.5">
                  {s.flagship && <Badge tone="gold">Start here</Badge>}
                  <Badge tone={s.price === "Free" ? "green" : "neutral"}>{s.price}</Badge>
                </div>
              </div>
              <Link href={s.detailHref} className="mt-4 font-display text-lg font-bold leading-snug text-ink hover:text-brand">
                {s.name}
              </Link>
              <p className="mt-1 text-sm text-ink-soft">{s.tagline}</p>
              <ul className="mt-4 space-y-1.5 text-[13px] text-ink-soft">
                {s.deliverables.map((d) => (
                  <li key={d} className="flex gap-2">
                    <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-success" weight="fill" />
                    <span className="line-clamp-2">{d}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                <span className="inline-flex items-center gap-1 text-xs text-ink-faint">
                  <Clock className="h-3.5 w-3.5" /> ~{s.minutes} min · {s.category}
                </span>
                <Link href={s.runHref} className={buttonStyles(s.flagship ? "primary" : "secondary", "sm")}>
                  {s.runLabel}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
