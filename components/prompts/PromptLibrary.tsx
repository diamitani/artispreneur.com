"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, Check, Copy, MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";
import type { LibraryPrompt } from "@/lib/prompts";
import { cn } from "@/lib/utils";

/** Mirrors promptSeed() in lib/prompts (kept here so the JSON isn't bundled twice). */
function seedFor(p: LibraryPrompt): string {
  return `Fill in the [BRACKETED] details from my artist profile and ask me only for anything missing.\n\n${p.prompt}`;
}

export default function PromptLibrary({
  prompts,
  categories,
}: {
  prompts: LibraryPrompt[];
  categories: { name: string; slug: string; count: number }[];
}) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [open, setOpen] = useState<number | null>(null);
  const [copied, setCopied] = useState<number | null>(null);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return prompts.filter(
      (p) =>
        (cat === "all" || p.categorySlug === cat) &&
        (!needle ||
          p.title.toLowerCase().includes(needle) ||
          p.category.toLowerCase().includes(needle) ||
          p.agent.toLowerCase().includes(needle)),
    );
  }, [prompts, q, cat]);

  const copy = async (p: LibraryPrompt) => {
    try {
      await navigator.clipboard.writeText(p.prompt);
      setCopied(p.id);
      setTimeout(() => setCopied((c) => (c === p.id ? null : c)), 1800);
    } catch {
      setOpen(p.id); // clipboard blocked: show the text so it can be selected
    }
  };

  return (
    <div>
      <div className="relative mt-8">
        <MagnifyingGlass className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-faint" aria-hidden />
        <label htmlFor="prompt-search" className="sr-only">Search prompts</label>
        <input
          id="prompt-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Search ${prompts.length} prompts — bio, playlist, sync, budget, tour…`}
          className="w-full rounded-ap border border-line bg-card py-3.5 pl-12 pr-4 text-ink shadow-ap focus:border-brand focus:outline-none"
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        <Chip active={cat === "all"} onClick={() => setCat("all")} label="All" count={prompts.length} />
        {categories.map((c) => (
          <Chip key={c.slug} active={cat === c.slug} onClick={() => setCat(c.slug)} label={c.name} count={c.count} />
        ))}
      </div>

      <p className="mt-6 text-sm text-ink-soft" aria-live="polite">
        {shown.length === prompts.length ? `${prompts.length} prompts` : `${shown.length} of ${prompts.length} prompts`}
      </p>

      {shown.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-line p-12 text-center">
          <p className="font-display text-lg font-bold text-ink">No prompts match “{q}”.</p>
          <p className="mt-1 text-sm text-ink-soft">
            Try a broader word, or{" "}
            <Link href="/services" className="font-semibold text-brand hover:underline">browse the skills</Link>.
          </p>
        </div>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => (
            <li key={p.id} className="flex flex-col rounded-2xl border border-line bg-card p-5 shadow-sm transition hover:border-brand/50">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">{p.category}</p>
              <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-ink">{p.title}</h3>
              <p className="mt-1 text-xs text-ink-faint">Best with: {p.agent}</p>
              {p.output && <p className="mt-3 text-sm leading-relaxed text-ink-soft">You get: {p.output}.</p>}

              {open === p.id && (
                <p className="mt-3 whitespace-pre-line rounded-ap bg-muted/70 p-3 text-xs leading-relaxed text-ink">{p.prompt}</p>
              )}

              <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                <Link
                  href={`/app?seed=${encodeURIComponent(seedFor(p))}`}
                  className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
                >
                  Run with Artie <ArrowUpRight className="h-4 w-4" aria-hidden />
                </Link>
                <button
                  type="button"
                  onClick={() => void copy(p)}
                  className="inline-flex items-center gap-1.5 rounded-ap border border-line px-3 py-2 text-sm font-semibold text-ink transition hover:border-ink/30"
                >
                  {copied === p.id ? <Check className="h-4 w-4 text-emerald-600" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                  {copied === p.id ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  aria-expanded={open === p.id}
                  onClick={() => setOpen(open === p.id ? null : p.id)}
                  className="text-sm font-semibold text-ink-soft underline-offset-2 hover:text-ink hover:underline"
                >
                  {open === p.id ? "Hide prompt" : "Show prompt"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Chip({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full border px-3 py-1.5 text-sm font-medium transition",
        active ? "border-ink bg-ink text-white" : "border-line bg-card text-ink-soft hover:border-ink/30 hover:text-ink",
      )}
    >
      {label} <span className={active ? "text-white/60" : "text-ink-faint"}>{count}</span>
    </button>
  );
}
