"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Books, MagnifyingGlass, Robot, SquaresFour, Rows } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { Badge, EmptyState, Notice } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";

export interface LibraryEntry {
  id: string;
  title: string;
  type: string;
  typeLabel: string;
  status: "draft" | "review" | "final";
  source: string;
  where: string;
  excerpt: string;
  updatedAt: string;
  href: string;
}

const STATUS_TONE = { draft: "neutral", review: "gold", final: "green" } as const;
const STATUS_LABEL = { draft: "Draft", review: "In review", final: "Final" } as const;

function when(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function LibraryClient({ entries, error }: { entries: LibraryEntry[]; error: string | null }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [view, setView] = useState<"grid" | "list">("grid");

  const types = useMemo(() => {
    const m = new Map<string, { label: string; n: number }>();
    for (const e of entries) m.set(e.type, { label: e.typeLabel, n: (m.get(e.type)?.n ?? 0) + 1 });
    return Array.from(m.entries()).sort((a, b) => b[1].n - a[1].n);
  }, [entries]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter(
      (e) =>
        (type === "all" || e.type === type) &&
        (status === "all" || e.status === status) &&
        (!q || `${e.title} ${e.excerpt} ${e.where} ${e.typeLabel}`.toLowerCase().includes(q)),
    );
  }, [entries, query, type, status]);

  if (error) return <Notice tone="warn">{error}</Notice>;

  if (entries.length === 0) {
    return (
      <EmptyState
        icon={<Books className="h-5 w-5" />}
        title="Your Library is empty"
        description="Run a skill or ask Artie for a deliverable. Everything you save lands here, ready to update and share."
        action={<ButtonLink href="/app/marketplace">Browse skills</ButtonLink>}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search your Library</span>
          <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles, teams and content…"
            className="h-11 w-full rounded-[10px] border border-line bg-card pl-9 pr-3 text-sm text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-ink"
          />
        </label>
        <div className="flex gap-2">
          <label className="sr-only" htmlFor="lib-status">Status</label>
          <select
            id="lib-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-11 rounded-[10px] border border-line bg-card px-3 text-sm text-ink"
          >
            <option value="all">All statuses</option>
            <option value="draft">Draft</option>
            <option value="review">In review</option>
            <option value="final">Final</option>
          </select>
          <div className="flex rounded-[10px] border border-line bg-card p-1" role="group" aria-label="View">
            {(["grid", "list"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                aria-pressed={view === v}
                aria-label={v === "grid" ? "Grid view" : "List view"}
                className={cn("grid h-9 w-9 place-items-center rounded-md", view === v ? "bg-muted text-ink" : "text-ink-faint hover:text-ink")}
              >
                {v === "grid" ? <SquaresFour className="h-4 w-4" /> : <Rows className="h-4 w-4" />}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="ap-no-scrollbar flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by type">
        <Chip on={type === "all"} onClick={() => setType("all")}>All · {entries.length}</Chip>
        {types.map(([id, t]) => (
          <Chip key={id} on={type === id} onClick={() => setType(id)}>
            {t.label} · {t.n}
          </Chip>
        ))}
      </div>

      {shown.length === 0 ? (
        <EmptyState title="No matches" description="Try a different word or clear the filters." />
      ) : view === "grid" ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((e) => (
            <li key={e.id}>
              <Link href={e.href} className="ap-card ap-card-interactive flex h-full flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone={e.type === "epk" ? "red" : "neutral"}>{e.typeLabel}</Badge>
                  <Badge tone={STATUS_TONE[e.status]}>{STATUS_LABEL[e.status]}</Badge>
                </div>
                <p className="mt-4 line-clamp-2 font-display text-lg font-bold leading-snug text-ink">{e.title}</p>
                {e.excerpt && <p className="mt-2 line-clamp-3 text-sm text-ink-soft">{e.excerpt}</p>}
                <div className="mt-auto flex items-center justify-between pt-4 text-xs text-ink-faint">
                  <span className="inline-flex items-center gap-1">
                    {e.source === "agent" && <Robot className="h-3.5 w-3.5" />} {e.where}
                  </span>
                  <span>{when(e.updatedAt)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="ap-card overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-line bg-muted text-[11px] uppercase tracking-[0.12em] text-ink-faint">
              <tr>
                <th className="px-5 py-3 font-semibold">Title</th>
                <th className="px-3 py-3 font-semibold">Type</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 font-semibold">Where</th>
                <th className="px-5 py-3 text-right font-semibold">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ap-line)]">
              {shown.map((e) => (
                <tr key={e.id} className="hover:bg-muted">
                  <td className="px-5 py-3">
                    <Link href={e.href} className="font-semibold text-ink hover:text-brand">{e.title}</Link>
                  </td>
                  <td className="px-3 py-3 text-ink-soft">{e.typeLabel}</td>
                  <td className="px-3 py-3"><Badge tone={STATUS_TONE[e.status]}>{STATUS_LABEL[e.status]}</Badge></td>
                  <td className="px-3 py-3 text-ink-soft">{e.where}</td>
                  <td className="px-5 py-3 text-right text-ink-faint">{when(e.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "h-9 shrink-0 rounded-full border px-3.5 text-sm font-semibold transition-colors",
        on ? "border-ink bg-ink text-white" : "border-line bg-card text-ink-soft hover:border-ink hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}
