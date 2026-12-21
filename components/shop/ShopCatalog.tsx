"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import type { ShopItem } from "@/lib/shop/catalog";

function filterShopItems(items: ShopItem[], q: string, category: string, kind: string): ShopItem[] {
  const needle = q.trim().toLowerCase();
  return items.filter((i) =>
    (category === "All" || i.category === category) &&
    (kind === "All" || i.kind === kind) &&
    (!needle || `${i.name} ${i.blurb} ${i.category} ${i.deliverable}`.toLowerCase().includes(needle)));
}

export default function ShopCatalog({ items, categories }: { items: ShopItem[]; categories: string[] }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("All");
  const [kind, setKind] = useState("All");
  const shown = useMemo(() => filterShopItems(items, q, category, kind), [items, q, category, kind]);
  const chip = (label: string, value: string, current: string, set: (v: string) => void) => (
    <button key={value} type="button" aria-pressed={current === value} onClick={() => set(value)}
      className={current === value
        ? "rounded-full bg-black px-4 py-2 text-sm font-semibold text-[#F5F1E8]"
        : "rounded-full border border-[#E7DFCE] bg-white px-4 py-2 text-sm font-semibold text-ink hover:border-black"}>
      {label}
    </button>
  );
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} type="search"
          placeholder="Search skills and workflow runs" aria-label="Search the artist shop"
          className="min-h-[48px] w-full max-w-md rounded-full border border-[#E7DFCE] bg-white px-5 text-base text-ink" />
        {chip("All", "All", kind, setKind)}
        {chip("Skills", "skill", kind, setKind)}
        {chip("Workflow runs", "workflow", kind, setKind)}
      </div>
      <div className="mt-3 flex flex-wrap gap-2" aria-label="Categories">
        {chip("All categories", "All", category, setCategory)}
        {categories.map((c) => chip(c, c, category, setCategory))}
      </div>
      <p className="mt-5 text-sm text-ink-soft" role="status">
        Showing {shown.length} of {items.length}. Free skills stay free. All-Access at $20 per month includes every skill.
        Workflow runs are paid per service where priced. The agent drafts, you approve every write, send or filing.
      </p>
      {shown.length === 0 ? (
        <p className="mt-10 text-lg text-ink">Nothing matches that search yet. Try a category above, or ask Artie in your workspace.</p>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((i) => (
            <li key={`${i.kind}-${i.slug}`} className="ap-card flex flex-col p-5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-faint">
                <span>{i.kind === "skill" ? "Skill" : "Workflow run"} · {i.category}</span>
                <span className={i.free ? "text-success" : "text-gold-ink"}>{i.priceLabel}</span>
              </div>
              <h3 className="mt-2 font-display text-lg font-bold text-ink">{i.name}</h3>
              <p className="mt-1 text-sm text-ink-soft">{i.blurb}</p>
              <p className="mt-3 flex-1 text-sm text-ink"><span className="font-semibold">You get:</span> {i.deliverable}</p>
              <Link href={i.href} className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-deep">
                {i.cta}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
