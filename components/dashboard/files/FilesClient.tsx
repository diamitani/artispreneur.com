"use client";

/**
 * Files shell — masters, stems, artwork, EPK assets, and split sheets.
 *
 * SAMPLE-ONLY (see lib/dashboard/files-adapter.ts): no storage bucket,
 * no files API, no bytes. Every record carries a Sample badge, the
 * preview pane shows structure instead of fake content, and upload is
 * disabled with an honest TODO. Grid/list, search, and kind/project
 * filters all work over the sample set so the shell can be reviewed.
 */

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  FileAudio,
  FileImage,
  FileText,
  FileZip,
  Files,
  FolderSimple,
  ListBullets,
  MagnifyingGlass,
  SquaresFour,
  UploadSimple,
} from "@phosphor-icons/react";
import {
  SAMPLE_FILES,
  fileKindLabel,
  fileProjects,
  filterFiles,
  type FileKind,
  type FileRecord,
  type FileView,
} from "@/lib/dashboard/files-adapter";
import {
  DashboardEmptyState,
  DashboardPageHeader,
  DashboardSectionLabel,
  SampleBadge,
  dashboardInputClass,
} from "@/components/dashboard/DashboardBits";
import { ShowYourWorkNote } from "@/components/dashboard/TrustPatterns";
import { cn } from "@/lib/utils";

const VIEW_KEY = "ap-files-view";

function kindIcon(kind: FileKind) {
  switch (kind) {
    case "audio":
      return FileAudio;
    case "stems":
      return FileZip;
    case "image":
      return FileImage;
    case "sheet":
      return FileText;
    default:
      return FileText;
  }
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString();
}

function PreviewPlaceholder({ file }: { file: FileRecord }) {
  const Icon = kindIcon(file.kind);
  return (
    <div className="flex flex-col items-center justify-center rounded-ap border border-dashed border-line bg-muted px-4 py-10 text-center">
      <Icon className="h-10 w-10 text-ink-faint" aria-hidden weight="duotone" />
      <p className="mt-3 font-display text-base font-bold text-ink">
        Preview is a placeholder
      </p>
      <p className="mt-1 max-w-xs text-sm text-ink-soft">
        This is a sample record — no file is stored, so there is nothing to
        play or open. Real previews stream from file storage once it is
        wired (TODO).
      </p>
    </div>
  );
}

export default function FilesClient() {
  const [view, setView] = useState<FileView>("grid");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<FileKind | "all">("all");
  const [project, setProject] = useState<string | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(
    SAMPLE_FILES[0]?.id ?? null,
  );

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(VIEW_KEY);
      if (saved === "grid" || saved === "list") setView(saved);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(VIEW_KEY, view);
    } catch {
      /* ignore */
    }
  }, [view]);

  const projects = useMemo(() => fileProjects(SAMPLE_FILES), []);
  const visible = useMemo(
    () => filterFiles(SAMPLE_FILES, { query, kind, project }),
    [query, kind, project],
  );
  const selected =
    visible.find((f) => f.id === selectedId) ?? visible[0] ?? null;

  const seed = selected
    ? `Help me with my file "${selected.name}" (${fileKindLabel(selected.kind)}). Ask me what I need — a description, a pitch, or next steps — and work from what I tell you.`
    : "";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <DashboardPageHeader
        title="Files"
        description="Masters, stems, artwork, EPK assets, and split sheets — everything a release needs, in one place."
        badge={<SampleBadge />}
        actions={
          <button
            type="button"
            disabled
            title="Uploads need file storage (TODO) — no file backend exists yet."
            className="inline-flex cursor-not-allowed items-center gap-2 rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white opacity-40"
          >
            <UploadSimple className="h-4 w-4" aria-hidden />
            Upload
          </button>
        }
      />

      <ShowYourWorkNote
        lines={[
          "Every file below is a SAMPLE record from lib/dashboard/files-adapter.ts — shape only, no bytes, no storage.",
          "Names, sizes, and dates are illustrative so the shell reads realistically.",
        ]}
        todo="Supabase Storage + a files table + an authenticated /api/files route. Upload, preview, and download stay disabled until then."
      />

      {/* Controls */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className="relative flex-1 basis-56">
          <span className="sr-only">Search files</span>
          <MagnifyingGlass
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
            aria-hidden
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search masters, stems, artwork…"
            className={cn(dashboardInputClass, "w-full pl-9")}
          />
        </label>
        <select
          aria-label="File type"
          value={kind}
          onChange={(e) => setKind(e.target.value as FileKind | "all")}
          className={dashboardInputClass}
        >
          <option value="all">All types</option>
          <option value="audio">Masters / audio</option>
          <option value="stems">Stems</option>
          <option value="image">Artwork / photos</option>
          <option value="document">EPK assets / documents</option>
          <option value="sheet">Split sheets</option>
        </select>
        <select
          aria-label="Project"
          value={project}
          onChange={(e) => setProject(e.target.value)}
          className={dashboardInputClass}
        >
          <option value="all">All projects</option>
          {projects.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <div
          className="ml-auto flex rounded-ap border border-line bg-elevated p-0.5"
          role="group"
          aria-label="View"
        >
          <button
            type="button"
            onClick={() => setView("grid")}
            aria-pressed={view === "grid"}
            title="Grid view"
            className={cn(
              "flex items-center gap-1.5 rounded-[var(--ap-radius-md)] px-3 py-1.5 text-sm font-medium transition",
              view === "grid"
                ? "bg-brand/10 text-brand"
                : "text-ink-soft hover:text-ink",
            )}
          >
            <SquaresFour className="h-4 w-4" aria-hidden />
            Grid
          </button>
          <button
            type="button"
            onClick={() => setView("list")}
            aria-pressed={view === "list"}
            title="List view"
            className={cn(
              "flex items-center gap-1.5 rounded-[var(--ap-radius-md)] px-3 py-1.5 text-sm font-medium transition",
              view === "list"
                ? "bg-brand/10 text-brand"
                : "text-ink-soft hover:text-ink",
            )}
          >
            <ListBullets className="h-4 w-4" aria-hidden />
            List
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="mt-4">
          <DashboardEmptyState
            title="No files match"
            body="Files keep every master, stem, and EPK asset with the release it belongs to — start from a chat and the agent can draft the document for you."
            action={
              <Link
                href="/app?seed=Help%20me%20create%20a%20document%20for%20my%20next%20release.%20Ask%20me%20what%20it%20is%20first."
                className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
              >
                Create a document in chat
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-4 grid gap-6 lg:grid-cols-5">
          {/* List / grid */}
          <div className="lg:col-span-3">
            {view === "grid" ? (
              <ul className="grid gap-4 sm:grid-cols-2">
                {visible.map((f) => {
                  const Icon = kindIcon(f.kind);
                  const active = selected?.id === f.id;
                  return (
                    <li key={f.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(f.id)}
                        aria-pressed={active}
                        className={cn(
                          "w-full rounded-ap border bg-elevated p-4 text-left transition",
                          active
                            ? "border-brand/60 shadow-ap"
                            : "border-line hover:border-brand/40",
                        )}
                      >
                        <span className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ap bg-brand/10 text-brand">
                            <Icon className="h-5 w-5" aria-hidden />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-ink">
                              {f.name}
                            </span>
                            <span className="block text-xs text-ink-soft">
                              {fileKindLabel(f.kind)} · {f.sizeLabel}
                            </span>
                          </span>
                        </span>
                        <span className="mt-3 flex items-center gap-2 text-xs text-ink-faint">
                          <FolderSimple className="h-3.5 w-3.5 shrink-0" aria-hidden />
                          <span className="min-w-0 flex-1 truncate">
                            {f.project ?? "Unfiled"} · {formatDate(f.updatedAt)}
                          </span>
                          <SampleBadge label="Sample" />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="overflow-x-auto rounded-ap border border-line bg-elevated">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-muted text-xs uppercase tracking-wider text-ink-faint">
                      <th className="px-4 py-3 font-semibold">Name</th>
                      <th className="px-4 py-3 font-semibold">Type</th>
                      <th className="px-4 py-3 font-semibold">Size</th>
                      <th className="px-4 py-3 font-semibold">Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((f) => {
                      const active = selected?.id === f.id;
                      return (
                        <tr
                          key={f.id}
                          onClick={() => setSelectedId(f.id)}
                          className={cn(
                            "cursor-pointer border-b border-line/60 transition last:border-0",
                            active ? "bg-brand/5" : "hover:bg-muted/50",
                          )}
                        >
                          <td className="px-4 py-3 font-medium text-ink">
                            {/* Native button: the keyboard path to select
                                a row (the <tr onClick> is mouse-only).
                                Click behavior is unchanged — the row
                                still selects on any click. */}
                            <button
                              type="button"
                              onClick={() => setSelectedId(f.id)}
                              aria-pressed={active}
                              aria-label={`Select ${f.name}`}
                              className="flex max-w-full items-center gap-2 text-left font-medium text-ink hover:text-brand hover:underline"
                            >
                              <span className="min-w-0 truncate">{f.name}</span>
                              <SampleBadge label="Sample" />
                            </button>
                            <span className="block text-xs font-normal text-ink-faint">
                              {f.project ?? "Unfiled"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-ink-soft">
                            {fileKindLabel(f.kind)}
                          </td>
                          <td className="px-4 py-3 text-ink-soft">
                            {f.sizeLabel}
                          </td>
                          <td className="px-4 py-3 text-ink-soft">
                            {formatDate(f.updatedAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Detail / preview shell */}
          <div className="lg:col-span-2">
            {selected ? (
              <section
                aria-label="File details"
                className="rounded-ap border border-line bg-elevated p-5 lg:sticky lg:top-20"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-display text-lg font-bold leading-snug text-ink">
                    {selected.name}
                  </h2>
                  <SampleBadge />
                </div>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-soft">Type</dt>
                    <dd className="font-medium text-ink">
                      {fileKindLabel(selected.kind)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-soft">Size</dt>
                    <dd className="font-medium text-ink">
                      {selected.sizeLabel}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-soft">Project</dt>
                    <dd className="font-medium text-ink">
                      {selected.project ?? "Unfiled"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-soft">Updated</dt>
                    <dd className="font-medium text-ink">
                      {formatDate(selected.updatedAt)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4">
                  <DashboardSectionLabel>Preview</DashboardSectionLabel>
                  <div className="mt-2">
                    <PreviewPlaceholder file={selected} />
                  </div>
                </div>

                <p className="mt-4 text-sm text-ink-soft">
                  Sample record — no file is stored, so download is not
                  offered. Real files will preview and download from storage
                  once it is wired.
                </p>
                <Link
                  href={`/app?seed=${encodeURIComponent(seed)}`}
                  className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-brand hover:underline"
                >
                  <Files className="h-4 w-4" aria-hidden />
                  Ask the agent for help with this file
                </Link>
              </section>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
