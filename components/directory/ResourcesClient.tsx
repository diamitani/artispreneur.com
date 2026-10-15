"use client";

import { useEffect, useMemo, useState } from "react";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import {
  ARTIST_RESOURCES,
  RESOURCE_CATEGORIES,
  isFreeResource,
  type ResourceCategoryId,
} from "@/lib/artist-resources";
import { ResourceCard } from "./ResourceCard";

type AccessFilter = "free" | "fully-free" | "all" | "saved";

const SAVED_KEY = "ap-resources-saved";

const ACCESS_FILTERS: { id: AccessFilter; label: string }[] = [
  { id: "free", label: "Free & free to start" },
  { id: "fully-free", label: "Fully free" },
  { id: "all", label: "Everything" },
  { id: "saved", label: "Saved" },
];

function matches(access: AccessFilter, r: (typeof ARTIST_RESOURCES)[number], saved: Set<string>): boolean {
  if (access === "saved") return saved.has(r.id);
  if (access === "all") return true;
  if (access === "fully-free") return r.access === "free";
  return isFreeResource(r);
}

export function ResourcesClient() {
  const [query, setQuery] = useState("");
  const [access, setAccess] = useState<AccessFilter>("free");
  const [category, setCategory] = useState<ResourceCategoryId | "all">("all");
  const [saved, setSaved] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_KEY);
      if (raw) setSaved(new Set(JSON.parse(raw) as string[]));
    } catch {
      /* private mode etc. — saving just won't persist */
    }
  }, []);

  const toggleSaved = (id: string) =>
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(SAVED_KEY, JSON.stringify(Array.from(next)));
      } catch {
        /* ignore */
      }
      return next;
    });

  const q = query.trim().toLowerCase();

  // Category chip counts reflect the current search + access filter, never a stale total.
  const base = useMemo(
    () =>
      ARTIST_RESOURCES.filter(
        (r) =>
          matches(access, r, saved) &&
          (!q || `${r.name} ${r.blurb} ${r.note ?? ""}`.toLowerCase().includes(q)),
      ),
    [access, q, saved],
  );

  const counts = useMemo(() => {
    const m = new Map<ResourceCategoryId, number>();
    for (const r of base) m.set(r.category, (m.get(r.category) ?? 0) + 1);
    return m;
  }, [base]);

  const visible = category === "all" ? base : base.filter((r) => r.category === category);
  const sections = RESOURCE_CATEGORIES.map((c) => ({
    ...c,
    items: visible.filter((r) => r.category === c.id),
  })).filter((s) => s.items.length > 0);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-card p-3 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <label htmlFor="resource-search" className="sr-only">
              Search free resources
            </label>
            <MagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-faint" aria-hidden />
            <input
              id="resource-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tools — royalties, mastering, merch…"
              className="w-full rounded-xl border border-line bg-bg py-2.5 pl-11 pr-3 text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>
          <div className="flex rounded-lg border border-line bg-bg p-0.5" role="group" aria-label="Pricing filter">
            {ACCESS_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setAccess(f.id)}
                aria-pressed={access === f.id}
                className={cn(
                  "flex-1 whitespace-nowrap rounded-md px-3 py-2 text-xs font-semibold transition-colors sm:flex-none sm:text-sm",
                  access === f.id ? "bg-ink text-white" : "text-ink-soft hover:text-ink",
                )}
              >
                {f.label}
                {f.id === "saved" && saved.size > 0 ? ` · ${saved.size}` : ""}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3" role="group" aria-label="Category">
          <button
            type="button"
            onClick={() => setCategory("all")}
            aria-pressed={category === "all"}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
              category === "all" ? "border-ink bg-ink text-white" : "border-line bg-bg text-ink-soft hover:border-brand",
            )}
          >
            All · {base.length}
          </button>
          {RESOURCE_CATEGORIES.map((c) => {
            const n = counts.get(c.id) ?? 0;
            const on = category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                aria-pressed={on}
                disabled={n === 0 && !on}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                  on ? "border-ink bg-ink text-white" : "border-line bg-bg text-ink-soft hover:border-brand",
                )}
              >
                {c.label} · {n}
              </button>
            );
          })}
        </div>
      </div>

      <p className="px-1 text-sm text-ink-soft" aria-live="polite">
        <span className="font-semibold text-ink">{visible.length}</span> {visible.length === 1 ? "resource" : "resources"}
      </p>

      {sections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-card p-10 text-center">
          <p className="font-display text-lg font-bold text-ink">Nothing matches</p>
          <p className="mt-1 text-sm text-ink-soft">
            {access === "saved"
              ? "Star a resource to keep it here. Saved items stay in this browser."
              : "Try a different word, or switch the filter to “Everything”."}
          </p>
        </div>
      ) : (
        sections.map((s) => (
          <section key={s.id} aria-labelledby={`res-${s.id}`}>
            <div className="mb-3 flex items-baseline gap-3 px-1">
              <h2 id={`res-${s.id}`} className="font-display text-lg font-bold text-ink">
                {s.label}
              </h2>
              <p className="text-xs text-ink-faint">{s.blurb}</p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {s.items.map((r) => (
                <li key={r.id}>
                  <ResourceCard resource={r} saved={saved.has(r.id)} onToggleSaved={() => toggleSaved(r.id)} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
