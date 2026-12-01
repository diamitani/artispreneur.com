"use client";

/**
 * Threads shell — all chats, grouped, with the EXISTING chat pane.
 *
 * The chat pane reuses AgentChat (assistant-ui runtime +
 * artispreneurAdapter → POST /api/chat) exactly as /app and
 * /app/projects/[id] do. Persistence is account-side through
 * /api/projects (lib/agent/projects.ts) with the same debounced-save
 * pattern as ProjectDetailClient. This route is ADDITIVE: /app and
 * project pages keep their existing behavior untouched.
 *
 * Trust: the pane header shows what the agent can see, in plain
 * language, and transcripts export as .md. Nothing is sent or
 * published from chat — deliverables download, and you decide what
 * leaves here.
 */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChatsCircle, DownloadSimple } from "@phosphor-icons/react";
import AgentChat from "@/components/agent/AgentChat";
import {
  createThread,
  diffProjects,
  fetchProjects,
  saveProjectApi,
  threadTitleFromMessages,
  type AgentProject,
  type AgentThread,
  type StoredMessage,
} from "@/lib/agent/projects";
import { downloadTextFile, slugify } from "@/lib/dashboard/download";
import {
  flattenThreads,
  loadPins,
  savePins,
} from "@/lib/dashboard/thread-groups";
import ThreadSidebar from "./ThreadSidebar";
import { cn } from "@/lib/utils";

const RAIL_KEY = "threads-rail-collapsed";

interface DeletedThread {
  projectId: string;
  thread: AgentThread;
  index: number;
}

/** Max deletions kept undoable in this session (most recent first). */
const UNDO_STACK_LIMIT = 5;

export default function ThreadsClient({
  initialThreadId,
}: {
  initialThreadId?: string | null;
}) {
  const router = useRouter();
  const [projects, setProjects] = useState<AgentProject[] | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [projectFilter, setProjectFilter] = useState<string | "all">("all");
  const [pins, setPins] = useState<Set<string>>(new Set());
  const [collapsed, setCollapsed] = useState(false);
  const [railOpen, setRailOpen] = useState(false);
  const [deletedStack, setDeletedStack] = useState<DeletedThread[]>([]);
  // Shown when a ?thread= deep link names no chat on this account (F12).
  const [linkNotice, setLinkNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  // Last ?thread= value already applied. Lets the selection effect react
  // to prop changes (palette / Continue links while already on this
  // page) without re-selecting on every projects update, and lets
  // user-initiated switches record the URL they just wrote so the
  // effect does not fight them. `undefined` = nothing applied yet.
  const appliedThreadParam = useRef<string | null | undefined>(undefined);

  // Debounced server writes across all projects (same pattern as
  // ProjectDetailClient). Each save persists only the projects whose
  // updatedAt changed.
  const pendingSave = useRef<{ prev: AgentProject[]; next: AgentProject[] } | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const persistDiff = (prev: AgentProject[], next: AgentProject[]) => {
    for (const p of diffProjects(prev, next)) {
      void saveProjectApi({ id: p.id, threads: p.threads }).catch(() => {
        /* next debounce retries with the newest state */
      });
    }
  };
  const flushSave = () => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    if (pendingSave.current) {
      const { prev, next } = pendingSave.current;
      pendingSave.current = null;
      persistDiff(prev, next);
    }
  };
  const scheduleSave = (prev: AgentProject[], next: AgentProject[]) => {
    pendingSave.current = { prev, next };
    if (!saveTimer.current) {
      saveTimer.current = setTimeout(flushSave, 800);
    }
  };
  useEffect(() => () => flushSave(), []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await fetchProjects();
        if (!cancelled) setProjects(list);
      } catch (err) {
        if (!cancelled) {
          setProjects([]);
          setLoadError(err instanceof Error ? err.message : "Could not load your projects.");
        }
      }
    })();
    setPins(loadPins());
    try {
      setCollapsed(window.localStorage.getItem(RAIL_KEY) === "1");
    } catch {
      /* ignore */
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Deep-link selection: runs on mount AND whenever ?thread= changes
  // (palette / Continue links navigated while already on /app/threads).
  // The applied-param ref — not `activeId` — is the guard, so a new
  // link always wins over the currently open chat.
  useEffect(() => {
    if (!projects) return;
    const param = initialThreadId ?? null;
    if (appliedThreadParam.current === param) return;
    appliedThreadParam.current = param;
    flushSave();
    const rows = flattenThreads(projects);
    if (param) {
      const linked = rows.find((r) => r.thread.id === param);
      if (linked) {
        setLinkNotice(null);
        setActiveId(linked.thread.id);
      } else {
        // Unknown link target: say so, then fall back instead of
        // silently opening a different chat (F12). The notice names
        // what actually happens (R2): the open chat is kept when one
        // is open — `activeId` is read from the render that carried
        // the new link — and only a fresh load falls back to the
        // most recent chat (rows are newest-first).
        if (activeId !== null) {
          setLinkNotice(
            "That chat link did not match a chat on your account, so your current chat is still shown.",
          );
        } else if (rows.length > 0) {
          setLinkNotice(
            "That chat link did not match a chat on your account, so the most recent chat is shown instead.",
          );
        } else {
          setLinkNotice(
            "That chat link did not match a chat on your account, and no chats are saved yet.",
          );
        }
        setActiveId((prev) => prev ?? rows[0]?.thread.id ?? null);
      }
    } else {
      setActiveId((prev) => prev ?? rows[0]?.thread.id ?? null);
    }
    // flushSave is ref-based; the effect must run only on prop/store
    // changes, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projects, initialThreadId]);

  // Keep the URL in sync when the user switches chats, so a copied URL
  // shares the open chat. router.replace is a same-route soft
  // navigation: ThreadsClient stays mounted and keeps its state, and
  // AgentChat remounts only because its key (the thread id) changed —
  // exactly as on any thread switch today. No extra remount, no draft
  // loss beyond the pre-existing per-switch remount; pending message
  // saves are flushed before every switch. history.replaceState was
  // rejected: it desyncs the server-provided prop from the browser URL,
  // so a later palette link back to the original ?thread= value would
  // be ignored (prop unchanged, effect never re-runs).
  const syncThreadUrl = (threadId: string | null) => {
    appliedThreadParam.current = threadId;
    router.replace(
      threadId ? `/app/threads?thread=${threadId}` : "/app/threads",
    );
  };

  const toggleCollapsed = () => {
    setCollapsed((c) => {
      try {
        window.localStorage.setItem(RAIL_KEY, c ? "0" : "1");
      } catch {
        /* ignore */
      }
      return !c;
    });
  };

  const rows = useMemo(
    () => (projects ? flattenThreads(projects) : []),
    [projects],
  );

  const active = useMemo(() => {
    if (!activeId) return null;
    for (const project of projects ?? []) {
      const thread = project.threads.find((t) => t.id === activeId);
      if (thread) return { thread, project };
    }
    return null;
  }, [projects, activeId]);

  const persist = (next: AgentProject[]) => {
    flushSave();
    if (projects) persistDiff(projects, next);
    setProjects(next);
  };

  const handleNewThread = () => {
    if (!projects || projects.length === 0) {
      // No silent no-op: a chat needs a project, and projects are named
      // by the artist on /app/threads/projects (auto-creating an unrenamable
      // project here would invent data). Route to the real flow.
      router.push("/app/threads/projects");
      return;
    }
    const target =
      (projectFilter !== "all"
        ? projects.find((p) => p.id === projectFilter)
        : undefined) ?? projects[0];
    const thread = createThread();
    const next = projects.map((p) =>
      p.id === target.id
        ? {
            ...p,
            threads: [thread, ...p.threads],
            updatedAt: new Date().toISOString(),
          }
        : p,
    );
    persist(next);
    setActiveId(thread.id);
    setLinkNotice(null);
    syncThreadUrl(thread.id);
    setRailOpen(false);
  };

  const handleMessagesChange =
    (projectId: string, threadId: string) => (messages: StoredMessage[]) => {
      setProjects((prev) => {
        if (!prev) return prev;
        const now = new Date().toISOString();
        const next = prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                threads: p.threads.map((t) =>
                  t.id === threadId
                    ? {
                        ...t,
                        messages,
                        title: threadTitleFromMessages(messages) || t.title,
                        updatedAt: now,
                      }
                    : t,
                ),
                updatedAt: now,
              }
            : p,
        );
        scheduleSave(prev, next);
        return next;
      });
    };

  const switchThread = (threadId: string) => {
    if (threadId === activeId) return;
    flushSave();
    setActiveId(threadId);
    setLinkNotice(null);
    syncThreadUrl(threadId);
  };

  const handleDeleteThread = (threadId: string) => {
    if (!projects || !window.confirm("Delete this chat?")) return;
    for (const project of projects) {
      const index = project.threads.findIndex((t) => t.id === threadId);
      if (index === -1) continue;
      const deleted = project.threads[index];
      const next = projects.map((p) =>
        p.id === project.id
          ? {
              ...p,
              threads: p.threads.filter((t) => t.id !== threadId),
              updatedAt: new Date().toISOString(),
            }
          : p,
      );
      persist(next);
      // Prune the pin so stale pin ids do not accumulate (F19). An
      // undone delete returns the chat unpinned.
      setPins((prev) => {
        if (!prev.has(threadId)) return prev;
        const pruned = new Set(prev);
        pruned.delete(threadId);
        savePins(pruned);
        return pruned;
      });
      setDeletedStack((prev) =>
        [...prev, { projectId: project.id, thread: deleted, index }].slice(
          -UNDO_STACK_LIMIT,
        ),
      );
      if (activeId === threadId) {
        const remaining = flattenThreads(next);
        const fallback = remaining[0]?.thread.id ?? null;
        setActiveId(fallback);
        syncThreadUrl(fallback);
      }
      return;
    }
  };

  const handleUndoDelete = () => {
    const lastDeleted = deletedStack[deletedStack.length - 1];
    if (!projects || !lastDeleted) return;
    const next = projects.map((p) => {
      if (p.id !== lastDeleted.projectId) return p;
      const threads = [...p.threads];
      threads.splice(
        Math.min(lastDeleted.index, threads.length),
        0,
        lastDeleted.thread,
      );
      return { ...p, threads, updatedAt: new Date().toISOString() };
    });
    persist(next);
    setDeletedStack((prev) => prev.slice(0, -1));
    setActiveId(lastDeleted.thread.id);
    syncThreadUrl(lastDeleted.thread.id);
  };

  const togglePin = (threadId: string) => {
    setPins((prev) => {
      const next = new Set(prev);
      if (next.has(threadId)) next.delete(threadId);
      else next.add(threadId);
      savePins(next);
      return next;
    });
  };

  const exportTranscript = () => {
    if (!active) return;
    const lines = [
      `# ${active.thread.title}`,
      "",
      `Project: ${active.project.name}`,
      `Exported: ${new Date().toLocaleString()}`,
      "",
    ];
    for (const m of active.thread.messages) {
      lines.push(`## ${m.role === "user" ? "You" : "Agent"}`, "", m.content, "");
    }
    downloadTextFile(
      `${slugify(active.thread.title)}-transcript.md`,
      lines.join("\n"),
      "text/markdown;charset=utf-8",
    );
  };

  if (projects === null) {
    return (
      <div className="flex h-full items-center justify-center">
        <div
          className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-brand"
          aria-label="Loading"
        />
      </div>
    );
  }

  const sidebarProps = {
    projects,
    rows,
    activeThreadId: activeId,
    pinned: pins,
    projectFilter,
    onToggleCollapsed: toggleCollapsed,
    onSelectProject: setProjectFilter,
    onSelectThread: switchThread,
    onTogglePin: togglePin,
    onDeleteThread: handleDeleteThread,
    onNewThread: handleNewThread,
    onNavigate: () => setRailOpen(false),
  };

  return (
    <div className="flex h-full">
      {/* Mobile overlay rail */}
      {railOpen && (
        <div
          className="fixed inset-0 z-40 bg-[var(--ap-overlay)] lg:hidden"
          onClick={() => setRailOpen(false)}
          aria-hidden
        />
      )}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-40 transition-transform lg:hidden",
          railOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <ThreadSidebar {...sidebarProps} collapsed={false} />
      </div>
      <div className="hidden shrink-0 lg:block">
        <ThreadSidebar {...sidebarProps} collapsed={collapsed} />
      </div>

      {/* Chat pane — the existing AgentChat, keyed per thread */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b border-line/60 px-3 py-2">
          <button
            type="button"
            onClick={() => setRailOpen(true)}
            className="flex items-center gap-2 rounded-ap px-2 py-1.5 text-sm font-medium text-ink-soft transition hover:bg-muted hover:text-ink lg:hidden"
          >
            <ChatsCircle className="h-5 w-5" aria-hidden />
            Threads
          </button>
          <span className="min-w-0 flex-1 truncate text-sm text-ink-soft">
            {active
              ? `${active.thread.title} — ${active.project.name}`
              : "Threads"}
          </span>
          {active && active.thread.messages.length > 0 && (
            <button
              type="button"
              onClick={exportTranscript}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-ap border border-line px-3 py-1.5 text-sm font-medium text-ink transition hover:bg-muted"
            >
              <DownloadSimple className="h-4 w-4" aria-hidden />
              Export transcript
            </button>
          )}
        </div>

        {/* Agent Workspace strip — Phase 2. This route IS the Agent
            Workspace: projects group threads, threads hold the history,
            and the chat pane below is the existing AgentChat over
            POST /api/chat (same runtime as /app). No parallel chat was
            built. Counts come from the existing browser-local store. */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line/60 bg-muted px-4 py-2 text-sm sm:px-8">
          <span className="font-display font-bold text-ink">Agent Workspace</span>
          <span className="text-ink-soft">
            {projects.length} {projects.length === 1 ? "project" : "projects"} ·{" "}
            {rows.length} {rows.length === 1 ? "thread" : "threads"}
          </span>
          <span className="text-ink-faint">Saved to your account</span>
          <Link
            href="/app/threads/projects"
            className="font-medium text-brand hover:underline"
          >
            All projects
          </Link>
          <Link href="/app/rostr" className="font-medium text-brand hover:underline">
            Rostr runs
          </Link>
        </div>

        {/* How this workspace works — plain-language rules, not hype.
            The PAL covenant (pal-agent.zip) sets the discipline this
            workspace is held to: never present an unverified name,
            venue, date, or term as fact; nothing sends, publishes, or
            spends without approval; every research claim needs a
            source or is marked unverified; a run that hits its step
            limit stops and says so. Those are rules for the workspace,
            not claims about what the chat runtime enforces today — the
            runtime is the existing /api/chat path, and the approval
            gate for anything external is still a TODO (see below). */}
        <details className="border-b border-line/60 px-4 py-2 text-sm sm:px-8">
          <summary className="cursor-pointer font-medium text-ink-soft hover:text-ink">
            How this workspace works
          </summary>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-ink-soft">
            <li>
              Projects group your chats around one release, tour, or
              campaign. Threads inside a project are that work&apos;s
              history — pin the ones you return to, export any thread
              as a document.
            </li>
            <li>
              The chat below is the same agent chat as the home page:
              same runtime, same limits, same account-side storage.
              Nothing here is a second agent.
            </li>
            <li>
              Workspace rules: drafts stay drafts until you approve
              them; nothing is sent, published, or filed from here;
              anything the agent cannot verify is marked as unverified,
              not stated as fact.
            </li>
          </ul>
          <p className="mt-1.5 text-ink-soft">
            TODO: live multi-agent runs live in Rostr (/app/rostr) — this
            workspace does not show run status yet, because no run-status
            feed exists for it to read. Per-agent threads (one agent per
            team, created by job description — the 6th-agent scaffold
            pattern) also need an agent registry backend; they are not
            claimed here.
          </p>
        </details>

        {/* Show-your-work disclosure: what the agent can see. Every
            bullet names a real tool (app/api/chat/tools.ts): directory
            search, document drafting, EPK spec lookup + validation.
            The agent receives NO catalog context — no catalog tool, no
            context injection — so the catalog is named under "not
            wired yet", never implied. */}
        <details className="border-b border-line/60 px-4 py-2 text-sm sm:px-8">
          <summary className="cursor-pointer font-medium text-ink-soft hover:text-ink">
            What the agent can see
          </summary>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-ink-soft">
            <li>Your messages in this thread, saved to your account.</li>
            <li>
              Live directory search — 41,810 real listings — when you ask
              it to find venues, bookers, press, or curators.
            </li>
            <li>
              Documents it drafts for you, and EPK checks: it can look up
              the EPK format for your goal and validate a draft before
              delivering it.
            </li>
          </ul>
          <p className="mt-1.5 text-ink-soft">
            Not wired yet: your catalog (tracks, ISRCs, release status) —
            the agent cannot see it, so paste anything it needs — and
            per-answer source citations. Treat answers as drafts — you
            decide what gets used, sent, or published.
          </p>
        </details>

        {loadError && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 border-b border-line/60 bg-muted px-4 py-2.5 text-sm sm:px-8"
          >
            <p className="text-ink">{loadError}</p>
            <button
              type="button"
              onClick={() => setLoadError(null)}
              className="font-semibold text-brand hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {linkNotice && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 border-b border-line/60 bg-muted px-4 py-2.5 text-sm sm:px-8"
          >
            <p className="text-ink">{linkNotice}</p>
            <button
              type="button"
              onClick={() => setLinkNotice(null)}
              className="font-semibold text-brand hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {deletedStack.length > 0 && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 border-b border-line/60 bg-muted px-4 py-2.5 text-sm sm:px-8"
          >
            <p className="text-ink">
              Deleted chat “
              {deletedStack[deletedStack.length - 1].thread.title}”.
              {deletedStack.length > 1
                ? ` ${deletedStack.length} deletions can be undone, most recent first.`
                : ""}
            </p>
            <button
              type="button"
              onClick={handleUndoDelete}
              className="font-semibold text-brand hover:underline"
            >
              Undo
            </button>
          </div>
        )}

        <div className="min-w-0 flex-1">
          {projects.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <h2 className="font-display text-2xl font-bold text-ink">
                No projects yet
              </h2>
              <p className="mt-1 max-w-sm text-sm text-ink-soft">
                Projects group your chats around one release, tour, or
                campaign — so the next session picks up where this one
                stopped.
              </p>
              <Link
                href="/app/threads/projects"
                className="mt-5 rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep"
              >
                Create a project
              </Link>
            </div>
          ) : active ? (
            <AgentChat
              key={active.thread.id}
              initialMessages={active.thread.messages}
              onMessagesChange={handleMessagesChange(
                active.project.id,
                active.thread.id,
              )}
              className="h-full"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <h2 className="font-display text-2xl font-bold text-ink">
                Start your first chat
              </h2>
              <p className="mt-1 max-w-sm text-sm text-ink-soft">
                Ask about your next release, a royalty question, or a
                booking pitch — it stays grouped under its project.
              </p>
              <button
                type="button"
                onClick={handleNewThread}
                className="mt-5 rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep"
              >
                New chat
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
