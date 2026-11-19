"use client";

/**
 * Thread sidebar shell — every chat across every project, grouped.
 *
 * Grouping: Pinned first, then Today / Yesterday / Previous 7 days /
 * Older (see lib/dashboard/thread-groups.ts). Project chips filter the
 * list; each row names its project. The rail collapses to icons on
 * desktop. Threads come from the existing store (lib/agent/projects.ts,
 * saved in this browser) — this component only presents them.
 */

import { useMemo, useRef, useState } from "react";
import {
  CaretLeft,
  CaretRight,
  ChatsCircle,
  MagnifyingGlass,
  Plus,
  PushPin,
  X,
} from "@phosphor-icons/react";
import type { AgentProject } from "@/lib/agent/projects";
import {
  groupThreads,
  type ThreadRow,
} from "@/lib/dashboard/thread-groups";
import { cn } from "@/lib/utils";

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export default function ThreadSidebar({
  projects,
  rows,
  activeThreadId,
  pinned,
  projectFilter,
  collapsed,
  onToggleCollapsed,
  onSelectProject,
  onSelectThread,
  onTogglePin,
  onDeleteThread,
  onNewThread,
  onNavigate,
}: {
  projects: AgentProject[];
  rows: ThreadRow[];
  activeThreadId: string | null;
  pinned: ReadonlySet<string>;
  projectFilter: string | "all";
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onSelectProject: (id: string | "all") => void;
  onSelectThread: (threadId: string) => void;
  onTogglePin: (threadId: string) => void;
  onDeleteThread: (threadId: string) => void;
  onNewThread: () => void;
  /** Called after a selection on mobile so the overlay can close. */
  onNavigate?: () => void;
}) {
  const [search, setSearch] = useState("");
  // Roving tabindex for the thread list (DESIGN §7.8/§12): one row is
  // tabbable; arrows move between rows. The focused row follows the
  // active thread until the user moves focus. Listbox/option roles are
  // deliberately NOT used: each row contains nested pin/delete buttons,
  // which an option must not contain — rows stay native buttons with
  // aria-current on the active row instead.
  const [focusId, setFocusId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (projectFilter !== "all" && r.project.id !== projectFilter)
        return false;
      if (
        q &&
        !`${r.thread.title} ${r.project.name}`.toLowerCase().includes(q)
      )
        return false;
      return true;
    });
  }, [rows, projectFilter, search]);

  const sections = useMemo(
    () => groupThreads(filtered, pinned),
    [filtered, pinned],
  );

  const visibleIds = useMemo(
    () => sections.flatMap((s) => s.rows.map((r) => r.thread.id)),
    [sections],
  );
  const tabbableId =
    focusId && visibleIds.includes(focusId)
      ? focusId
      : activeThreadId && visibleIds.includes(activeThreadId)
        ? activeThreadId
        : (visibleIds[0] ?? null);

  const focusRow = (threadId: string) => {
    setFocusId(threadId);
    listRef.current
      ?.querySelector<HTMLButtonElement>(
        `[data-thread-row="${threadId}"]`,
      )
      ?.focus();
  };

  const onListKeyDown = (e: React.KeyboardEvent) => {
    if (
      e.key !== "ArrowDown" &&
      e.key !== "ArrowUp" &&
      e.key !== "Home" &&
      e.key !== "End"
    ) {
      return;
    }
    const row = (e.target as HTMLElement).closest("[data-thread-row]");
    if (!row) return;
    const currentId = row.getAttribute("data-thread-row");
    const currentIndex = visibleIds.indexOf(currentId ?? "");
    if (currentIndex === -1) return;
    e.preventDefault();
    if (e.key === "ArrowDown") {
      focusRow(visibleIds[Math.min(currentIndex + 1, visibleIds.length - 1)]);
    } else if (e.key === "ArrowUp") {
      focusRow(visibleIds[Math.max(currentIndex - 1, 0)]);
    } else if (e.key === "Home") {
      focusRow(visibleIds[0]);
    } else {
      focusRow(visibleIds[visibleIds.length - 1]);
    }
  };

  if (collapsed) {
    return (
      <div className="flex h-full w-[var(--ap-thread-rail-collapsed-w)] flex-col items-center border-r border-line bg-elevated py-3">
        <button
          type="button"
          onClick={onToggleCollapsed}
          title="Expand thread list"
          aria-label="Expand thread list"
          className="rounded-ap p-2 text-ink-soft transition hover:bg-muted hover:text-ink"
        >
          <CaretRight className="h-5 w-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={onNewThread}
          title="New chat"
          aria-label="New chat"
          className="mt-3 flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white transition hover:bg-brand-deep"
        >
          <Plus className="h-5 w-5" aria-hidden />
        </button>
        <div className="mt-4 flex flex-1 flex-col gap-1 overflow-y-auto">
          {filtered.slice(0, 30).map((r) => (
            <button
              key={r.thread.id}
              type="button"
              onClick={() => {
                onSelectThread(r.thread.id);
                onNavigate?.();
              }}
              title={`${r.thread.title} — ${r.project.name}`}
              aria-label={r.thread.title}
              aria-current={r.thread.id === activeThreadId ? "true" : undefined}
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-ap transition",
                r.thread.id === activeThreadId
                  ? "bg-brand/10 text-brand"
                  : "text-ink-soft hover:bg-muted hover:text-ink",
              )}
            >
              {pinned.has(r.thread.id) ? (
                <PushPin className="h-5 w-5" weight="fill" aria-hidden />
              ) : (
                <ChatsCircle className="h-5 w-5" aria-hidden />
              )}
            </button>
          ))}
        </div>
        {filtered.length > 30 && (
          <p className="px-1 pt-2 text-center text-[10px] leading-tight text-ink-faint">
            Showing 30 of {filtered.length}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full w-[var(--ap-thread-rail-w)] flex-col border-r border-line bg-elevated">
      <div className="border-b border-line p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-ink">Threads</h2>
          <button
            type="button"
            onClick={onToggleCollapsed}
            title="Collapse to rail"
            aria-label="Collapse to rail"
            className="hidden rounded-ap p-1.5 text-ink-soft transition hover:bg-muted hover:text-ink lg:block"
          >
            <CaretLeft className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <p className="mt-0.5 text-xs text-ink-soft">
          Releases, catalog, royalties — pick up where you left off.
        </p>
        <button
          type="button"
          onClick={onNewThread}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-ap bg-brand px-3 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
        >
          <Plus className="h-4 w-4" aria-hidden />
          New chat
        </button>
        <label className="relative mt-3 block">
          <span className="sr-only">Search threads</span>
          <MagnifyingGlass
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
            aria-hidden
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chats…"
            className="w-full rounded-ap border border-line bg-bg py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-faint focus:border-brand/60 focus:outline-none"
          />
        </label>
        {/* Project grouping: filter chips */}
        <div
          className="mt-3 flex gap-1.5 overflow-x-auto pb-1"
          role="group"
          aria-label="Filter by project"
        >
          <button
            type="button"
            onClick={() => onSelectProject("all")}
            aria-pressed={projectFilter === "all"}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition",
              projectFilter === "all"
                ? "border-brand bg-brand/10 text-brand"
                : "border-line text-ink-soft hover:text-ink",
            )}
          >
            All projects
          </button>
          {projects.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectProject(p.id)}
              aria-pressed={projectFilter === p.id}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition",
                projectFilter === p.id
                  ? "border-brand bg-brand/10 text-brand"
                  : "border-line text-ink-soft hover:text-ink",
              )}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={listRef}
        onKeyDown={onListKeyDown}
        className="flex-1 overflow-y-auto p-2"
      >
        {sections.length === 0 && (
          <p className="px-3 py-6 text-center text-xs text-ink-faint">
            {search || projectFilter !== "all"
              ? "No chats match. Try a different search or project."
              : "No chats yet. Start one to get moving."}
          </p>
        )}
        {sections.map((section) => (
          <div key={section.key} className="mt-2 first:mt-0">
            <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
              {section.label}
            </p>
            <ul className="space-y-0.5">
              {section.rows.map((r) => {
                const active = r.thread.id === activeThreadId;
                const isPinned = pinned.has(r.thread.id);
                return (
                  <li key={r.thread.id} className="group relative">
                    <button
                      type="button"
                      data-thread-row={r.thread.id}
                      tabIndex={tabbableId === r.thread.id ? 0 : -1}
                      onFocus={() => setFocusId(r.thread.id)}
                      aria-current={active ? "true" : undefined}
                      onClick={() => {
                        onSelectThread(r.thread.id);
                        onNavigate?.();
                      }}
                      className={cn(
                        "w-full rounded-ap py-2 pl-3 pr-20 text-left transition",
                        active ? "bg-brand/10" : "hover:bg-muted",
                      )}
                    >
                      <span
                        className={cn(
                          "block truncate text-sm font-medium",
                          active ? "text-brand" : "text-ink",
                        )}
                      >
                        {r.thread.title}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-ink-faint">
                        {r.project.name} · {r.thread.messages.length}{" "}
                        messages · {timeAgo(r.thread.updatedAt)}
                      </span>
                    </button>
                    <span className="absolute right-1 top-1/2 flex -translate-y-1/2 gap-0.5">
                      <button
                        type="button"
                        onClick={() => onTogglePin(r.thread.id)}
                        title={isPinned ? "Unpin chat" : "Pin chat"}
                        aria-label={`${isPinned ? "Unpin" : "Pin"} ${r.thread.title}`}
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded transition",
                          isPinned
                            ? "text-brand"
                            : "text-ink-soft hover:text-ink [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100 focus-visible:opacity-100",
                        )}
                      >
                        <PushPin
                          className="h-4 w-4"
                          weight={isPinned ? "fill" : "regular"}
                          aria-hidden
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteThread(r.thread.id)}
                        title="Delete chat"
                        aria-label={`Delete ${r.thread.title}`}
                        className="flex h-8 w-8 items-center justify-center rounded text-ink-soft transition hover:text-brand [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100 focus-visible:opacity-100"
                      >
                        <X className="h-4 w-4" aria-hidden />
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <p className="border-t border-line px-4 py-3 text-[11px] text-ink-faint">
        Chats and pins are saved in this browser.
      </p>
    </div>
  );
}
