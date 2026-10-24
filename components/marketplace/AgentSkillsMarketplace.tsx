"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle,
  MagnifyingGlass,
  Sparkle,
  Star,
  Tag,
  Funnel,
} from "@phosphor-icons/react";
import { PRODUCTS, type Product } from "@/lib/products";
import { isFlagshipSkill } from "@/lib/skills/flagship";
import { getSkill } from "@/lib/skills/catalog";
import { cn } from "@/lib/utils";
import { InstallToolButton } from "@/components/tools/InstallToolButton";

interface AgentSkillsMarketplaceProps {
  initialFilter?: "all" | "free" | "paid";
  title?: string;
  subtitle?: string;
}

export default function AgentSkillsMarketplace({
  initialFilter = "all",
  title = "Agent Skills",
  subtitle = "Hire AI agents to get real music business work done.",
}: AgentSkillsMarketplaceProps) {
  const [activeFilter, setActiveFilter] = useState<"all" | "free" | "paid">(initialFilter);
  const [selectedGroup, setSelectedGroup] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  // Installed tool slugs, when the member is signed in and the workspace
  // table is live. null = unknown (signed out or setup pending): no buttons.
  const [installedSlugs, setInstalledSlugs] = useState<Set<string> | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/tools/installations")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.installs) return;
        setInstalledSlugs(new Set(data.installs.map((i: { slug: string }) => i.slug)));
      })
      .catch(() => null);
    return () => {
      cancelled = true;
    };
  }, []);

  const groups = useMemo(() => {
    const set = new Set<string>();
    PRODUCTS.forEach((p) => {
      if (p.billingModel === "one-time") set.add(p.group);
    });
    return ["All", ...Array.from(set)];
  }, []);

  const filteredSkills = useMemo(() => {
    return PRODUCTS.filter((p) => {
      if (p.billingModel !== "one-time") return false;

      // Group filter
      if (selectedGroup !== "All" && p.group !== selectedGroup) return false;

      // Pricing filter
      const isFree = p.amountCents === 0 || p.blurb.toLowerCase().includes("free") || p.slug.includes("ein");
      if (activeFilter === "free" && !isFree) return false;
      if (activeFilter === "paid" && isFree) return false;

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(query) ||
          p.blurb.toLowerCase().includes(query) ||
          p.group.toLowerCase().includes(query)
        );
      }

      return true;
    });
  }, [activeFilter, selectedGroup, searchQuery]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      {/* Header & Search */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-line pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand">
            <Sparkle className="h-3.5 w-3.5" />
            <span>The Artist Shop</span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-ink-soft max-w-xl">
            {subtitle}
          </p>
        </div>

        {/* Filter Pills & Search (Screen 5 pattern) */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Segmented Filter: All | Free | Paid */}
          <div className="inline-flex rounded-ap border border-line bg-muted/60 p-1">
            {(["all", "free", "paid"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setActiveFilter(mode)}
                className={cn(
                  "rounded-md px-3.5 py-1.5 text-xs font-semibold capitalize transition",
                  activeFilter === mode
                    ? "bg-card text-ink shadow-sm border border-line/60"
                    : "text-ink-soft hover:text-ink"
                )}
              >
                {mode}
              </button>
            ))}
          </div>

          {/* Search Bar */}
          <div className="relative min-w-[240px]">
            <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-faint" />
            <input
              type="text"
              placeholder="Search agents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-ap border border-line bg-card py-1.5 pl-9 pr-3 text-xs text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs">
        <Funnel className="h-3.5 w-3.5 text-ink-faint shrink-0" />
        {groups.map((group) => (
          <button
            key={group}
            type="button"
            onClick={() => setSelectedGroup(group)}
            className={cn(
              "rounded-full px-3 py-1 font-medium whitespace-nowrap transition",
              selectedGroup === group
                ? "bg-brand text-white"
                : "bg-muted text-ink-soft hover:bg-muted/80 hover:text-ink"
            )}
          >
            {group}
          </button>
        ))}
      </div>

      {/* Grid of Agent Skills Cards (Screen 5 format) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {filteredSkills.map((skill) => {
          const isFlagship = isFlagshipSkill(skill.slug);
          const isRunnable = Boolean(getSkill(skill.slug));
          const isFree = skill.amountCents === 0 || skill.blurb.toLowerCase().includes("free") || skill.slug.includes("ein");
          const priceLabel = isFree ? "Free" : `$${(skill.amountCents / 100).toFixed(0)}`;

          return (
            <div
              key={skill.slug}
              className="group relative flex flex-col justify-between rounded-ap border border-line bg-card p-5 shadow-ap transition hover:border-brand/60 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-brand group-hover:bg-brand/10 transition-colors">
                    <Sparkle className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isFlagship && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200">
                        <Star className="h-2.5 w-2.5 text-amber-500" weight="fill" />
                        Flagship
                      </span>
                    )}
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                        isFree
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-purple-50 text-purple-700 border border-purple-200"
                      )}
                    >
                      {isFree ? "Free" : "Paid"}
                    </span>
                  </div>
                </div>

                <h3 className="mt-3 font-display text-base font-bold text-ink group-hover:text-brand transition-colors">
                  {skill.name}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-soft line-clamp-3">
                  {skill.blurb}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-line/60 flex items-center justify-between">
                <div>
                  <span className="font-display text-lg font-bold text-ink">
                    {priceLabel}
                  </span>
                  {!isFree && (
                    <span className="text-[10px] text-ink-faint ml-1">one-time / or All-Access</span>
                  )}
                </div>
                <span className="flex items-center gap-2">
                  {installedSlugs !== null && isRunnable && (
                    <InstallToolButton
                      slug={skill.slug}
                      initialInstalled={installedSlugs.has(skill.slug)}
                      onChange={(on) =>
                        setInstalledSlugs((prev) => {
                          const next = new Set(prev ?? []);
                          if (on) next.add(skill.slug);
                          else next.delete(skill.slug);
                          return next;
                        })
                      }
                    />
                  )}
                  <Link
                    href={`/services/${skill.slug}`}
                    className="inline-flex items-center gap-1 rounded-ap bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand hover:text-white"
                  >
                    <span>{isRunnable ? "View options" : "Coming soon"}</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {filteredSkills.length === 0 && (
        <div className="rounded-ap border border-line bg-muted/40 p-12 text-center">
          <p className="text-sm font-semibold text-ink">No agent skills match your query.</p>
          <p className="mt-1 text-xs text-ink-soft">Try changing your search keywords or active filters.</p>
          <button
            type="button"
            onClick={() => {
              setActiveFilter("all");
              setSelectedGroup("All");
              setSearchQuery("");
            }}
            className="mt-4 rounded-ap bg-brand px-4 py-2 text-xs font-semibold text-white shadow-ap hover:bg-brand-deep transition"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}
