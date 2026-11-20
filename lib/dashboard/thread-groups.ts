/**
 * Thread grouping + pin store for the Threads shell.
 *
 * Threads themselves live in the existing store (lib/agent/projects.ts,
 * localStorage, honestly labelled "saved in this browser"). This module
 * adds only PRESENTATION grouping (pinned, then day groups) and a
 * browser-only pin set. It changes no persistence behavior and invents
 * no server state.
 */

import type { AgentProject, AgentThread } from "@/lib/agent/projects";

export interface ThreadRow {
  thread: AgentThread;
  project: AgentProject;
}

export interface ThreadSection {
  key: string;
  label: string;
  rows: ThreadRow[];
}

function startOfDay(d: Date): Date {
  const out = new Date(d);
  out.setHours(0, 0, 0, 0);
  return out;
}

function dayGroupLabel(updatedAt: string, now: Date): string {
  const day = startOfDay(new Date(updatedAt));
  const today = startOfDay(now);
  const diffDays = Math.round(
    (today.getTime() - day.getTime()) / (1000 * 60 * 60 * 24),
  );
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays <= 7) return "Previous 7 days";
  return "Older";
}

const DAY_ORDER = ["Today", "Yesterday", "Previous 7 days", "Older"];

/**
 * Group rows pinned-first, then by recency. Within each section rows
 * stay newest-first. Pure function — pass `now` explicitly for tests.
 */
export function groupThreads(
  rows: ThreadRow[],
  pinned: ReadonlySet<string>,
  now: Date = new Date(),
): ThreadSection[] {
  const sorted = [...rows].sort(
    (a, b) =>
      new Date(b.thread.updatedAt).getTime() -
      new Date(a.thread.updatedAt).getTime(),
  );
  const sections: ThreadSection[] = [];
  const pinnedRows = sorted.filter((r) => pinned.has(r.thread.id));
  if (pinnedRows.length > 0) {
    sections.push({ key: "pinned", label: "Pinned", rows: pinnedRows });
  }
  const byLabel = new Map<string, ThreadRow[]>();
  for (const row of sorted) {
    if (pinned.has(row.thread.id)) continue;
    const label = dayGroupLabel(row.thread.updatedAt, now);
    const list = byLabel.get(label) ?? [];
    list.push(row);
    byLabel.set(label, list);
  }
  for (const label of DAY_ORDER) {
    const list = byLabel.get(label);
    if (list && list.length > 0) {
      sections.push({ key: label, label, rows: list });
    }
  }
  return sections;
}

/** Flatten every project's threads into rows (newest-first per project). */
export function flattenThreads(projects: AgentProject[]): ThreadRow[] {
  const rows: ThreadRow[] = [];
  for (const project of projects) {
    for (const thread of project.threads) rows.push({ thread, project });
  }
  return rows.sort(
    (a, b) =>
      new Date(b.thread.updatedAt).getTime() -
      new Date(a.thread.updatedAt).getTime(),
  );
}

/* ------------------------------------------------------------------ */
/*  Pin store — browser-only, labelled as such in the UI copy.         */
/* ------------------------------------------------------------------ */

const PINS_KEY = "artispreneur-thread-pins-v1";

export function loadPins(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(PINS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    return new Set(Array.isArray(parsed) ? parsed.filter((v) => typeof v === "string") : []);
  } catch {
    return new Set();
  }
}

export function savePins(pins: ReadonlySet<string>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PINS_KEY, JSON.stringify(Array.from(pins)));
  } catch {
    /* ignore — pins stay in memory */
  }
}
