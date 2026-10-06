"use client";

import {
  Briefcase,
  FilmSlate,
  House,
  Newspaper,
  RocketLaunch,
  Stack,
  PaperPlaneTilt,
  Ticket,
  Database,
  type Icon,
} from "@phosphor-icons/react";
import { useCallback, useEffect, useState } from "react";
import {
  ITEM_TYPES,
  STATUS_LABELS,
  deskDefinition,
  type DeskConversation,
  type DeskItem,
  type ItemStatus,
  type ItemType,
} from "@/lib/desks/config";
import { cn } from "@/lib/utils";

const DESK_ICONS: Record<string, Icon> = {
  main: House,
  business: Briefcase,
  press: Newspaper,
  release: RocketLaunch,
  booking: Ticket,
  content: FilmSlate,
  outreach: PaperPlaneTilt,
};

export function deskIcon(kind: string, baseKind: string): Icon {
  if (kind === "custom") return Stack;
  return DESK_ICONS[baseKind] ?? House;
}

export function deskAccent(baseKind: string): string {
  return deskDefinition(baseKind).accent;
}

/** Colored icon tile for a desk. */
export function DeskTile({
  kind,
  baseKind,
  size = "md",
  inverted,
}: {
  kind: string;
  baseKind: string;
  size?: "sm" | "md" | "lg";
  inverted?: boolean;
}) {
  const IconCmp = deskIcon(kind, baseKind);
  const accent = deskAccent(baseKind);
  const box = size === "lg" ? "h-14 w-14 rounded-2xl" : size === "sm" ? "h-8 w-8 rounded-lg" : "h-11 w-11 rounded-xl";
  const icon = size === "lg" ? "h-7 w-7" : size === "sm" ? "h-4 w-4" : "h-5 w-5";
  return (
    <span
      className={cn("flex shrink-0 items-center justify-center", box)}
      style={
        inverted
          ? { background: "rgb(255 255 255 / 0.12)", color: "#fff" }
          : { background: `${accent}14`, color: accent, boxShadow: `inset 0 0 0 1px ${accent}26` }
      }
    >
      <IconCmp className={icon} weight="duotone" aria-hidden />
    </span>
  );
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** Plain-text preview of markdown for cards and rows. */
export function previewText(md: string, max = 220): string {
  const t = md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^[#>\-*+\s|]+/gm, "")
    .replace(/[*_`~|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return t.length > max ? `${t.slice(0, max).trimEnd()}…` : t;
}

const STATUS_STYLES: Record<ItemStatus, { dot: string; badge: string }> = {
  draft: { dot: "bg-ink-faint", badge: "bg-muted text-ink-soft" },
  review: { dot: "bg-amber-500", badge: "bg-amber-50 text-amber-800 ring-1 ring-amber-200" },
  final: { dot: "bg-emerald-600", badge: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200" },
};

export function StatusBadge({ status, className }: { status: ItemStatus; className?: string }) {
  const s = STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold",
        s.badge,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} aria-hidden />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function StatusDot({ status }: { status: ItemStatus }) {
  return (
    <span
      className={cn("h-2 w-2 shrink-0 rounded-full", STATUS_STYLES[status].dot)}
      title={STATUS_LABELS[status]}
    />
  );
}

export function TypeChip({ type, accent }: { type: ItemType; accent: string }) {
  return (
    <span
      className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]"
      style={{ background: `${accent}12`, color: accent }}
    >
      {ITEM_TYPES[type] ?? type}
    </span>
  );
}

export function downloadMarkdown(title: string, body: string) {
  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "document";
  const blob = new Blob([body], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug}.md`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ------------------------------------------------------------------ */
/* Data                                                                 */
/* ------------------------------------------------------------------ */

export class DeskApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public setupRequired: boolean,
    public detail?: string,
  ) {
    super(message);
  }
}

export async function deskFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string; setup_required?: boolean; detail?: string };
  if (!res.ok) {
    throw new DeskApiError(
      data.error ?? `Request failed (${res.status})`,
      res.status,
      Boolean(data.setup_required),
      data.detail,
    );
  }
  return data as T;
}

export interface DeskDetail {
  desk: {
    id: string;
    kind: string;
    base_kind: string;
    name: string;
    tagline: string | null;
    updated_at: string;
  };
  items: DeskItem[];
  conversations: DeskConversation[];
}

export function useDeskDetail(deskId: string) {
  const [data, setData] = useState<DeskDetail | null>(null);
  const [error, setError] = useState<DeskApiError | null>(null);

  const refresh = useCallback(async () => {
    try {
      const d = await deskFetch<DeskDetail>(`/api/desks/${deskId}`);
      setData(d);
      setError(null);
    } catch (e) {
      setError(e instanceof DeskApiError ? e : new DeskApiError("Couldn't load the team", 500, false));
    }
  }, [deskId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { data, setData, error, refresh };
}

/* ------------------------------------------------------------------ */
/* States                                                               */
/* ------------------------------------------------------------------ */

const FIX_SQL = `-- If this errors with: relation "desk_items" does not exist
-- run supabase/migrations/009_desks.sql first, then run this again.
alter table public.desk_items add column if not exists payload jsonb;

-- Make new tables visible to the app immediately.
notify pgrst, 'reload schema';`;

export function SetupRequired({ message, detail }: { message: string; detail?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(FIX_SQL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };
  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <div className="rounded-2xl border border-line bg-card p-8 shadow-ap">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gold-soft text-gold-ink">
          <Database className="h-6 w-6" weight="duotone" aria-hidden />
        </span>
        <h1 className="mt-5 font-display text-2xl font-bold text-ink">Teams need a one-time setup</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{message}</p>
        <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm text-ink">
          <li>
            Open the Supabase project this site uses → <b>SQL Editor</b> → <b>New query</b>.
          </li>
          <li>Paste the SQL below and click <b>Run</b>.</li>
          <li>Refresh this page. Your seven teams are created automatically.</li>
        </ol>
        <div className="relative mt-4">
          <pre className="overflow-x-auto rounded-lg bg-ink p-4 text-[12px] leading-relaxed text-white/90">{FIX_SQL}</pre>
          <button
            type="button"
            onClick={copy}
            className="absolute right-2 top-2 rounded-md bg-white/10 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        {detail && (
          <p className="mt-4 rounded-lg bg-muted px-3 py-2 font-mono text-[11px] text-ink-soft">
            Database said: {detail}
          </p>
        )}
      </div>
    </div>
  );
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex h-full min-h-[40vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-brand" aria-label={label} />
    </div>
  );
}
