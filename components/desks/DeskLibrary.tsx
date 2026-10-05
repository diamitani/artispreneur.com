"use client";

import { useMemo, useState } from "react";
import { MagnifyingGlass, Plus, Sparkle, PencilSimpleLine, Files } from "@phosphor-icons/react";
import {
  ITEM_STATUSES,
  ITEM_TYPES,
  STATUS_LABELS,
  type DeskItem,
  type ItemStatus,
  type ItemType,
} from "@/lib/desks/config";
import { cn } from "@/lib/utils";
import { StatusBadge, TypeChip, previewText, timeAgo } from "./ui";

interface Props {
  items: DeskItem[];
  accent: string;
  collections: ItemType[];
  onOpen: (id: string) => void;
  onCreate: (type: ItemType) => void;
}

export default function DeskLibrary({ items, accent, collections, onOpen, onCreate }: Props) {
  const [type, setType] = useState<ItemType | "all">("all");
  const [status, setStatus] = useState<ItemStatus | "all">("all");
  const [q, setQ] = useState("");

  const typeList = useMemo(() => {
    const list = [...collections];
    for (const it of items) if (!list.includes(it.type)) list.push(it.type);
    return list;
  }, [items, collections]);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const it of items) m.set(it.type, (m.get(it.type) ?? 0) + 1);
    return m;
  }, [items]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter(
      (it) =>
        (type === "all" || it.type === type) &&
        (status === "all" || it.status === status) &&
        (!needle || it.title.toLowerCase().includes(needle) || it.body.toLowerCase().includes(needle)),
    );
  }, [items, type, status, q]);

  return (
    <div className="flex h-full min-h-0 flex-col md:flex-row">
      {/* Collections */}
      <aside className="shrink-0 border-b border-line md:w-56 md:border-b-0 md:border-r">
        <div className="flex gap-1 overflow-x-auto p-3 md:flex-col md:overflow-visible">
          <p className="hidden px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-faint md:block">
            Collections
          </p>
          <CollectionButton active={type === "all"} onClick={() => setType("all")} label="All outputs" count={items.length} />
          {typeList.map((t) => (
            <CollectionButton
              key={t}
              active={type === t}
              onClick={() => setType(t)}
              label={ITEM_TYPES[t] ?? t}
              count={counts.get(t) ?? 0}
              accent={accent}
            />
          ))}
        </div>
      </aside>

      {/* List */}
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
          <label className="relative min-w-[180px] flex-1">
            <MagnifyingGlass className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search this team…"
              className="w-full rounded-ap border border-line bg-bg py-2 pl-9 pr-3 text-sm outline-none transition focus:border-brand/60"
            />
          </label>
          <div className="flex rounded-ap border border-line bg-muted p-0.5 text-xs font-semibold">
            {(["all", ...ITEM_STATUSES] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={cn(
                  "whitespace-nowrap rounded-[6px] px-2.5 py-1.5 transition",
                  status === s ? "bg-card text-ink shadow-sm" : "text-ink-soft hover:text-ink",
                )}
              >
                {s === "all" ? "All" : STATUS_LABELS[s]}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onCreate(type === "all" ? "doc" : type)}
            className="inline-flex items-center gap-1.5 rounded-ap bg-ink px-3 py-2 text-xs font-semibold text-white transition hover:bg-ink/85"
          >
            <Plus className="h-3.5 w-3.5" weight="bold" aria-hidden />
            New {type === "all" ? "doc" : (ITEM_TYPES[type] ?? "item").toLowerCase()}
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center px-6 text-center">
              <Files className="h-8 w-8 text-ink-faint" weight="duotone" aria-hidden />
              <p className="mt-3 font-display text-base font-bold">
                {items.length === 0 ? "Nothing here yet" : "No matches"}
              </p>
              <p className="mt-1 max-w-xs text-sm text-ink-soft">
                {items.length === 0
                  ? "Ask the team agent for a deliverable. It saves here as a draft you can edit, approve, and export."
                  : "Try a different collection, status, or search."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {filtered.map((it) => (
                <li key={it.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(it.id)}
                    className="group flex w-full items-start gap-4 px-4 py-3.5 text-left transition hover:bg-muted/60 sm:px-5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <TypeChip type={it.type} accent={accent} />
                        <StatusBadge status={it.status} />
                      </div>
                      <p className="mt-1.5 truncate font-display text-[15px] font-bold text-ink group-hover:text-brand">
                        {it.title}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-sm text-ink-soft">
                        {previewText(it.body, 160) || "Empty"}
                      </p>
                    </div>
                    <div className="hidden shrink-0 flex-col items-end gap-1 pt-0.5 text-[11px] text-ink-faint sm:flex">
                      <span>{timeAgo(it.updated_at)}</span>
                      <span className="inline-flex items-center gap-1">
                        {it.source === "agent" ? (
                          <Sparkle className="h-3 w-3" weight="fill" style={{ color: accent }} aria-hidden />
                        ) : (
                          <PencilSimpleLine className="h-3 w-3" aria-hidden />
                        )}
                        {it.source === "agent" ? "Agent" : "You"}
                      </span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

function CollectionButton({
  active,
  onClick,
  label,
  count,
  accent,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
  accent?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm transition md:w-full",
        active ? "bg-ink text-white" : "text-ink-soft hover:bg-muted hover:text-ink",
      )}
    >
      <span className="flex items-center gap-2">
        {accent && (
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: active ? "#fff" : accent, opacity: count ? 1 : 0.35 }}
            aria-hidden
          />
        )}
        {label}
      </span>
      <span className={cn("text-xs tabular-nums", active ? "text-white/70" : "text-ink-faint")}>{count}</span>
    </button>
  );
}
