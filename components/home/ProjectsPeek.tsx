"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, FolderOpen } from "@phosphor-icons/react";
import { EmptyState, Panel } from "@/components/console/kit";
import { fetchProjects, type AgentProject } from "@/lib/agent/projects";

/**
 * "Your projects" — a home-page peek at the Agent Workspace projects
 * (saved to the account). The full workspace lives at /app/threads.
 */
export function ProjectsPeek() {
  const [projects, setProjects] = useState<AgentProject[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchProjects()
      .then((list) => {
        if (!cancelled) setProjects(list);
      })
      .catch(() => {
        if (!cancelled) setProjects([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // First client render matches the server shell; fill in after mount.
  if (projects === null) {
    return (
      <Panel title="Your projects">
        <p className="text-sm text-ink-faint">Loading your projects…</p>
      </Panel>
    );
  }

  return (
    <Panel
      title="Your projects"
      action={
        <Link href="/app/threads" className="text-sm font-semibold text-brand hover:underline">
          Open workspace
        </Link>
      }
    >
      {projects.length === 0 ? (
        <EmptyState
          title="No projects yet"
          body="Group agent chats around one body of work: an EP rollout, a tour, a press push."
          href="/app/threads"
          cta="Start a project"
        />
      ) : (
        <ul className="divide-y divide-line">
          {projects.slice(0, 4).map((p) => (
            <li key={p.id}>
              <Link href="/app/threads" className="group flex items-center gap-3 py-2.5 text-sm">
                <FolderOpen className="h-4 w-4 shrink-0 text-ink-faint transition group-hover:text-brand" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-ink transition group-hover:text-brand">{p.name}</span>
                  <span className="block text-xs text-ink-faint">
                    {p.threads.length} {p.threads.length === 1 ? "chat" : "chats"}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-ink-faint opacity-0 transition group-hover:translate-x-0.5 group-hover:text-brand group-hover:opacity-100" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
