"use client";

import Link from "next/link";
import { ChatsCircle, Plus, X } from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState } from "react";
import AgentChat from "./AgentChat";
import {
  createThread,
  fetchProject,
  saveProjectApi,
  threadTitleFromMessages,
  type AgentProject,
  type AgentThread,
  type StoredMessage,
} from "@/lib/agent/projects";
import { cn } from "@/lib/utils";

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(iso).toLocaleDateString();
}

export default function ProjectDetailClient({ projectId }: { projectId: string }) {
  const [project, setProject] = useState<AgentProject | null | undefined>(undefined);
  const [loadFailed, setLoadFailed] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [railOpen, setRailOpen] = useState(false);

  // Debounced server writes: state updates every token, network writes trail.
  const pendingSave = useRef<AgentProject | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flushSave = () => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    if (pendingSave.current) {
      const next = pendingSave.current;
      pendingSave.current = null;
      void saveProjectApi({ id: next.id, threads: next.threads }).catch(() => {
        /* next debounce retries with the newest state */
      });
    }
  };
  const scheduleSave = (next: AgentProject) => {
    pendingSave.current = next;
    if (!saveTimer.current) {
      saveTimer.current = setTimeout(flushSave, 800);
    }
  };
  useEffect(() => () => flushSave(), []);

  useEffect(() => {
    let cancelled = false;
    setProject(undefined);
    setLoadFailed(false);
    (async () => {
      try {
        const found = await fetchProject(projectId);
        if (cancelled) return;
        setProject(found);
        if (found && found.threads.length > 0) {
          setActiveId(found.threads[0].id);
        }
      } catch {
        if (!cancelled) setLoadFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const persist = (next: AgentProject) => {
    flushSave();
    setProject(next);
    void saveProjectApi({ id: next.id, threads: next.threads }).catch(() => {
      /* the project list page will show the last saved copy */
    });
  };

  const activeThread: AgentThread | null = useMemo(
    () => project?.threads.find((t) => t.id === activeId) ?? null,
    [project, activeId],
  );

  const handleNewThread = () => {
    if (!project) return;
    const thread = createThread();
    const next = { ...project, threads: [thread, ...project.threads], updatedAt: new Date().toISOString() };
    persist(next);
    setActiveId(thread.id);
  };

  const handleMessagesChange = (threadId: string) => (messages: StoredMessage[]) => {
    setProject((prev) => {
      if (!prev) return prev;
      const now = new Date().toISOString();
      const next = {
        ...prev,
        threads: prev.threads.map((t) =>
          t.id === threadId
            ? { ...t, messages, title: threadTitleFromMessages(messages) || t.title, updatedAt: now }
            : t,
        ),
        updatedAt: now,
      };
      scheduleSave(next);
      return next;
    });
  };

  const switchThread = (threadId: string) => {
    flushSave();
    setActiveId(threadId);
  };

  const handleDeleteThread = (threadId: string) => {
    if (!project || !window.confirm("Delete this chat?")) return;
    const next = {
      ...project,
      threads: project.threads.filter((t) => t.id !== threadId),
      updatedAt: new Date().toISOString(),
    };
    persist(next);
    if (activeId === threadId) setActiveId(next.threads[0]?.id ?? null);
  };

  if (loadFailed) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <h1 className="font-display text-3xl">Could not load this project</h1>
        <p className="mt-2 text-sm text-ink-soft">Check your connection and try again in a moment.</p>
        <Link
          href="/app/threads/projects"
          className="mt-6 inline-block rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep hover:text-white"
        >
          Back to projects
        </Link>
      </div>
    );
  }

  if (project === undefined) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-brand" aria-label="Loading" />
      </div>
    );
  }

  if (project === null) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <h1 className="font-display text-3xl">Project not found</h1>
        <p className="mt-2 text-sm text-ink-soft">
          It may have been deleted, or it belongs to a different account.
        </p>
        <Link
          href="/app/threads/projects"
          className="mt-6 inline-block rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep hover:text-white"
        >
          Back to projects
        </Link>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] lg:h-dvh">
      {/* Thread list: slide-over on mobile, fixed rail on desktop */}
      {railOpen && (
        <div
          className="animate-fade-in fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setRailOpen(false)}
          aria-hidden
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-72 -translate-x-full flex-col border-r border-line bg-elevated transition-transform lg:static lg:z-auto lg:w-64 lg:shrink-0 lg:translate-x-0",
          railOpen && "translate-x-0",
        )}
      >
        <div className="border-b border-line p-4">
          <Link href="/app/threads/projects" className="text-xs text-ink-faint transition hover:text-brand">
            ← All projects
          </Link>
          <h1 className="mt-1 truncate font-display text-xl">{project.name}</h1>
          {project.description && (
            <p className="mt-0.5 line-clamp-2 text-xs text-ink-soft">{project.description}</p>
          )}
          <button
            type="button"
            onClick={handleNewThread}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-ap bg-brand px-3 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep hover:text-white"
          >
            <Plus className="h-4 w-4" aria-hidden />
            New chat
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {project.threads.length === 0 && (
            <p className="px-3 py-6 text-center text-xs text-ink-faint">
              No chats yet. Start one to get this project moving.
            </p>
          )}
          <ul className="space-y-1">
            {project.threads.map((t) => (
              <li key={t.id} className="group relative">
                <button
                  type="button"
                  onClick={() => switchThread(t.id)}
                  className={cn(
                    "w-full rounded-ap px-3 py-2.5 text-left transition",
                    t.id === activeId ? "bg-brand/10" : "hover:bg-muted",
                  )}
                >
                  <span
                    className={cn(
                      "block truncate text-sm font-medium",
                      t.id === activeId ? "text-brand" : "text-ink",
                    )}
                  >
                    {t.title}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-ink-faint">
                    {t.messages.length} messages · {timeAgo(t.updatedAt)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteThread(t.id)}
                  className="absolute right-2 top-2 rounded p-1 text-ink-faint transition hover:text-brand [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
                  title="Delete chat"
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Chat */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b border-line/60 px-3 py-2 lg:hidden">
          <button
            type="button"
            onClick={() => setRailOpen(true)}
            className="flex items-center gap-2 rounded-ap px-2 py-1.5 text-sm font-medium text-ink-soft transition hover:bg-muted hover:text-ink"
          >
            <ChatsCircle className="h-5 w-5" aria-hidden />
            Chats
          </button>
          <span className="truncate text-sm text-ink-faint">{project.name}</span>
        </div>
        <div className="min-w-0 flex-1">
        {activeThread ? (
          <AgentChat
            key={activeThread.id}
            initialMessages={activeThread.messages}
            onMessagesChange={handleMessagesChange(activeThread.id)}
            className="h-full"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-brand/50 bg-brand/10">
              <span className="font-display text-2xl text-brand">A</span>
            </div>
            <h2 className="mt-4 font-display text-2xl">Start the first chat</h2>
            <p className="mt-1 max-w-sm text-sm text-ink-soft">
              Chats in “{project.name}” stay grouped here, saved to your account.
            </p>
            <button
              type="button"
              onClick={handleNewThread}
              className="mt-5 rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep hover:text-white"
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
