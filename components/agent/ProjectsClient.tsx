"use client";

import Link from "next/link";
import { Plus, X } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import {
  STARTER_IDEAS,
  createProjectApi,
  deleteProjectApi,
  fetchProjects,
  type AgentProject,
} from "@/lib/agent/projects";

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

export default function ProjectsClient() {
  const [projects, setProjects] = useState<AgentProject[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // fetchProjects first moves any browser-saved projects onto the
        // account, once.
        const list = await fetchProjects();
        if (!cancelled) setProjects(list);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load your projects.");
          setProjects([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCreate = async (projectName: string, projectDescription: string) => {
    if (!projectName.trim() || busy) return;
    setBusy(true);
    try {
      const created = await createProjectApi(projectName.trim(), projectDescription.trim());
      setProjects((prev) => [created, ...(prev ?? [])]);
      setName("");
      setDescription("");
      setCreating(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the project.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this project and all its chats?")) return;
    const prev = projects ?? [];
    setProjects(prev.filter((p) => p.id !== id));
    try {
      await deleteProjectApi(id);
    } catch (err) {
      setProjects(prev);
      setError(err instanceof Error ? err.message : "Could not delete the project.");
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header className="mb-10">
        <h1 className="font-display text-3xl sm:text-4xl">Projects</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-soft">
          Group agent chats around one body of work: an EP rollout, a tour, a press campaign.
          Projects are saved to your account, so they follow you between phone and laptop.
        </p>
      </header>

      {error && (
        <div className="mb-6 rounded-ap border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-ink">
          {error}
        </div>
      )}

      {projects === null ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-ap border border-line bg-elevated" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <div
              key={p.id}
              className="group relative flex flex-col rounded-ap border border-line bg-elevated p-5 shadow-ap transition hover:border-brand/50"
            >
              <Link href={`/app/threads/projects/${p.id}`} className="flex flex-1 flex-col">
                <h2 className="font-display text-xl group-hover:text-brand">{p.name}</h2>
                {p.description && (
                  <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{p.description}</p>
                )}
                <div className="mt-auto flex items-center gap-3 pt-4 text-xs text-ink-faint">
                  <span>
                    {p.threads.length} {p.threads.length === 1 ? "chat" : "chats"}
                  </span>
                  <span aria-hidden>·</span>
                  <span>Updated {timeAgo(p.updatedAt)}</span>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => handleDelete(p.id)}
                className="absolute right-3 top-3 rounded p-1.5 text-ink-faint transition hover:bg-muted hover:text-brand [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
                title="Delete project"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          ))}

          {/* Starter ideas when the artist has no projects yet */}
          {projects.length === 0 &&
            STARTER_IDEAS.map((idea) => (
              <button
                key={idea.name}
                type="button"
                disabled={busy}
                onClick={() => handleCreate(idea.name, idea.description)}
                className="flex flex-col rounded-ap border border-dashed border-line bg-transparent p-5 text-left transition hover:border-brand/50"
              >
                <span className="font-display text-xl text-ink-soft">{idea.name}</span>
                <span className="mt-1 line-clamp-2 text-sm text-ink-faint">{idea.description}</span>
                <span className="mt-auto pt-4 text-xs font-semibold text-brand">Start this project</span>
              </button>
            ))}

          {/* New project card */}
          <div className="flex flex-col rounded-ap border border-dashed border-line bg-transparent p-5">
            {creating ? (
              <div className="flex flex-1 flex-col gap-2">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Project name"
                  autoFocus
                  className="rounded-ap border border-line bg-elevated px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand/60 focus:outline-none"
                />
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What is this project about? (optional)"
                  onKeyDown={(e) => e.key === "Enter" && handleCreate(name, description)}
                  className="rounded-ap border border-line bg-elevated px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand/60 focus:outline-none"
                />
                <div className="mt-1 flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleCreate(name, description)}
                    disabled={!name.trim() || busy}
                    className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep hover:text-white disabled:opacity-40"
                  >
                    Create
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreating(false)}
                    className="rounded-ap border border-line px-4 py-2 text-sm text-ink-soft transition hover:text-ink"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setCreating(true)}
                className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-ink-soft transition hover:text-brand"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-line">
                  <Plus className="h-5 w-5" aria-hidden />
                </span>
                <span className="text-sm font-semibold">New project</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
