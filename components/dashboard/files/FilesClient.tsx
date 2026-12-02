"use client";

/**
 * Files: everything the artist uploaded and everything the agents made for
 * them (PDFs, EPK PDFs, Word, Excel, PowerPoint), shown as big boxes and kept
 * in sections the artist sets up (Business, Music...), with download, delete,
 * upload, and the account storage meter + add-on purchase.
 *
 * Real data only: GET /api/files. Empty, loading and error states are real.
 */

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DownloadSimple,
  FileImage,
  FilePdf,
  FileText,
  FolderSimple,
  HardDrives,
  ListBullets,
  MagnifyingGlass,
  SquaresFour,
  Sparkle,
  Trash,
  UploadSimple,
} from "@phosphor-icons/react";
import {
  READABLE_LABELS,
  fileKindLabel,
  filterFiles,
  formatPrice,
  formatSize,
  type FileView,
  type LibraryItem,
  type LibraryKind,
  type LibraryOrigin,
} from "@/lib/dashboard/files-adapter";
import { countByFolder, folderColorHex, matchesFolder, type FolderColor, type FolderFilter } from "@/lib/folders/shared";
import { ADD_BOX_CLASS, AddBoxContent } from "@/components/library/boxes";
import MoveToSection from "@/components/library/MoveToSection";
import { NewSectionDialog, SuggestedSections } from "@/components/library/NewSection";
import { SectionHeaderActions } from "@/components/library/SectionActions";
import { ATTACHMENT_ACCEPT } from "@/lib/chat/attachments";
import { uploadToLibrary } from "@/lib/files/client-upload";
import {
  DashboardEmptyState,
  DashboardErrorState,
  DashboardPageHeader,
  DashboardSectionLabel,
  dashboardInputClass,
} from "@/components/dashboard/DashboardBits";
import { cn } from "@/lib/utils";

interface Quota {
  tier: string;
  usedBytes: number;
  limitBytes: number;
  remainingBytes: number;
  percentUsed: number;
  formattedUsed: string;
  formattedLimit: string;
  formattedRemaining: string;
  isOverLimit: boolean;
  addonBytes?: number;
  breakdown?: { catalogBytes: number; uploadBytes: number; generatedBytes: number };
}

interface FolderInfo {
  id: string;
  name: string;
  color: FolderColor;
}

interface FilesResponse {
  items: LibraryItem[];
  /** The artist's sections for Files, and whether sections are set up (migration 053). */
  folders?: FolderInfo[];
  foldersReady?: boolean;
  partial: boolean;
  quota: Quota;
  addons: { addon_id: string; bytes: number; status: string; current_period_end: string | null }[];
  store: { enabled: boolean; offers: { id: string; name: string; bytes: number; priceCents: number }[] };
}

type UploadState = { name: string; pct: number; error?: string; done?: string };

function kindIcon(kind: LibraryKind) {
  if (kind === "image") return FileImage;
  if (kind === "pdf") return FilePdf;
  return FileText;
}

const SOURCE_LABELS: Record<string, string> = {
  create_file: "Made by an agent",
  epk_pdf: "EPK PDF export",
  compile_deliverable: "Compiled deliverable",
};

function StorageMeter({ data, onBuy, buying, buyError }: {
  data: FilesResponse;
  onBuy: (id: string) => void;
  buying: string | null;
  buyError: string | null;
}) {
  const q = data.quota;
  const near = q.percentUsed >= 80;
  const bar = q.isOverLimit ? "bg-red-500" : near ? "bg-amber-500" : "bg-brand";
  const b = q.breakdown;
  const active = data.addons.filter((a) => ["active", "trialing", "past_due"].includes(a.status));
  return (
    <section id="storage" className="mb-6 rounded-ap border border-line bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/10 text-brand">
            <HardDrives className="h-5 w-5" weight="duotone" aria-hidden />
          </div>
          <div>
            <p className="font-display text-sm font-bold text-ink">Storage</p>
            <p className="text-xs text-ink-soft">
              {q.formattedUsed} used of {q.formattedLimit} · {q.formattedRemaining} left
              {q.addonBytes ? ` · includes ${formatSize(q.addonBytes)} of add-ons` : ""}
            </p>
          </div>
        </div>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={q.percentUsed} aria-valuemin={0} aria-valuemax={100} aria-label="Storage used">
        <div className={cn("h-full rounded-full", bar)} style={{ width: `${Math.max(2, Math.min(100, q.percentUsed))}%` }} />
      </div>
      {b ? (
        <p className="mt-2 text-[11px] text-ink-faint">
          Catalogue {formatSize(b.catalogBytes)} · Uploads {formatSize(b.uploadBytes)} · Made by agents {formatSize(b.generatedBytes)}
        </p>
      ) : null}
      {q.isOverLimit ? (
        <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
          Your storage is full. New uploads are paused until you delete files or add storage. Files the agents make are still saved.
        </p>
      ) : near ? (
        <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">You&apos;ve used {q.percentUsed}% of your storage.</p>
      ) : null}

      {active.length ? (
        <p className="mt-2 text-xs text-ink-soft">
          Your add-ons: {active.map((a) => `${formatSize(a.bytes)}${a.status === "past_due" ? " (payment due)" : ""}`).join(", ")}. Manage or cancel in{" "}
          <Link className="underline" href="/app/settings">Settings → Billing</Link>.
        </p>
      ) : null}

      <div className="mt-4">
        <DashboardSectionLabel>Need more room?</DashboardSectionLabel>
        <div className="mt-2 flex flex-wrap gap-2">
          {data.store.offers.map((o) => (
            <button
              key={o.id}
              type="button"
              disabled={!data.store.enabled || buying !== null}
              onClick={() => onBuy(o.id)}
              className="inline-flex items-center gap-1.5 rounded-ap border border-brand/30 bg-brand/5 px-3 py-1.5 text-xs font-medium text-brand transition hover:bg-brand/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Sparkle className="h-3.5 w-3.5" aria-hidden />
              {buying === o.id ? "Opening checkout…" : `${o.name} · ${formatPrice(o.priceCents)}/mo`}
            </button>
          ))}
          <Link href="/pricing" className="inline-flex items-center rounded-ap border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:text-ink">
            Compare plans
          </Link>
        </div>
        {!data.store.enabled ? (
          <p className="mt-2 text-[11px] text-ink-faint">Storage add-ons aren&apos;t on sale yet. Upgrading your plan raises your storage today.</p>
        ) : null}
        {buyError ? <p className="mt-2 text-xs text-red-600 dark:text-red-400" role="alert">{buyError}</p> : null}
      </div>
    </section>
  );
}

/** A section box that filters the page instead of navigating. */
function SectionButton({ name, color, count, active, onClick }: { name: string; color?: string; count: number; active: boolean; onClick: () => void }) {
  const hex = folderColorHex(color);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "ap-card ap-card-interactive flex min-h-[11rem] w-full flex-col justify-between p-5 text-left",
        active && "border-ink ring-1 ring-ink",
      )}
    >
      <span className="grid h-12 w-12 place-items-center rounded-xl" style={{ color: hex, backgroundColor: `${hex}1f` }}>
        <FolderSimple className="h-6 w-6" weight="fill" aria-hidden />
      </span>
      <span>
        <span className="block break-words font-display text-lg font-bold leading-snug text-ink">{name}</span>
        <span className="mt-0.5 block text-sm text-ink-soft">
          {count} file{count === 1 ? "" : "s"}
        </span>
      </span>
    </button>
  );
}

export default function FilesClient() {
  const [data, setData] = useState<FilesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<LibraryKind | "all">("all");
  const [origin, setOrigin] = useState<LibraryOrigin | "all">("all");
  const [view, setView] = useState<FileView>("grid");
  const [filter, setFilter] = useState<FolderFilter>({ kind: "all" });
  const [newSectionOpen, setNewSectionOpen] = useState(false);
  const [uploads, setUploads] = useState<UploadState[]>([]);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [buying, setBuying] = useState<string | null>(null);
  const [buyError, setBuyError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch("/api/files", { cache: "no-store" });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error ?? "Your files couldn't be loaded.");
      setData(body as FilesResponse);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Your files couldn't be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const folders = useMemo(() => data?.folders ?? [], [data]);
  const foldersReady = Boolean(data?.foldersReady);
  // A section that was deleted (here or elsewhere) falls back to showing everything.
  const activeFilter = useMemo<FolderFilter>(
    () => (filter.kind === "folder" && !folders.some((f) => f.id === filter.id) ? { kind: "all" } : filter),
    [filter, folders],
  );
  const activeSection = activeFilter.kind === "folder" ? folders.find((f) => f.id === activeFilter.id) ?? null : null;
  const counts = useMemo(() => countByFolder(data?.items ?? [], folders.map((f) => f.id)), [data, folders]);

  const visible = useMemo(
    () => (data ? filterFiles(data.items, { query, kind, origin }).filter((f) => matchesFolder(f.folderId, activeFilter)) : []),
    [data, query, kind, origin, activeFilter],
  );

  async function moveFiles(items: LibraryItem[], folderId: string | null): Promise<string | null> {
    const res = await fetch("/api/files/move", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: items.map((i) => ({ id: i.id, origin: i.origin })), folderId }),
    }).catch(() => null);
    if (!res?.ok) {
      const body = (await res?.json().catch(() => null)) as { error?: string } | null;
      return body?.error ?? "Couldn't move it. Try again.";
    }
    await load();
    return null;
  }

  async function onFiles(list: FileList | null) {
    if (!list?.length) return;
    const files = Array.from(list).slice(0, 10);
    const targetFolder = activeSection?.id ?? null;
    const savedIds: string[] = [];
    setUploads(files.map((f) => ({ name: f.name, pct: 0 })));
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      try {
        const r = await uploadToLibrary(f, (pct) => setUploads((u) => u.map((x, j) => (j === i ? { ...x, pct } : x))));
        savedIds.push(r.id);
        const how = r.ocr ? "saved, text read by OCR" : r.readAs === "text" ? "saved, text read" : r.readAs === "vision" ? "saved" : "saved, no readable text";
        setUploads((u) => u.map((x, j) => (j === i ? { ...x, pct: 100, done: how } : x)));
      } catch (e) {
        setUploads((u) => u.map((x, j) => (j === i ? { ...x, error: e instanceof Error ? e.message : "Upload failed." } : x)));
      }
    }
    if (inputRef.current) inputRef.current.value = "";
    // Uploaded from inside a section: file the new uploads in it.
    if (targetFolder && savedIds.length) {
      const failure = await moveFiles(savedIds.map((id) => ({ id, origin: "upload" }) as LibraryItem), targetFolder);
      if (failure) setUploads((u) => [...u, { name: "", pct: 0, error: `Saved, but couldn't file them in “${activeSection?.name}”: ${failure}` }]);
      return;
    }
    await load();
  }

  async function onDelete(item: LibraryItem) {
    if (!window.confirm(`Delete ${item.name}? This can't be undone.`)) return;
    setDeleting(item.id);
    try {
      const res = await fetch(item.deleteUrl, { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        window.alert(body?.error ?? "Could not delete the file.");
      }
      await load();
    } finally {
      setDeleting(null);
    }
  }

  async function onBuy(addonId: string) {
    setBuying(addonId);
    setBuyError(null);
    try {
      const res = await fetch("/api/storage/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ addonId }) });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.url) throw new Error(body?.error ?? "Could not start checkout.");
      window.location.assign(body.url);
    } catch (e) {
      setBuyError(e instanceof Error ? e.message : "Could not start checkout.");
      setBuying(null);
    }
  }

  const full = Boolean(data?.quota.isOverLimit);
  const heading = activeSection ? activeSection.name : activeFilter.kind === "unfiled" ? "Unfiled files" : "Files";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <DashboardPageHeader
        title={heading}
        description={
          activeSection
            ? "Files in this section. Anything you upload from here is filed in it automatically."
            : "Everything you uploaded and everything your agents made for you: PDFs, EPKs, documents, spreadsheets and images. Audio masters live in the Catalogue. Contracts have their own section."
        }
        actions={
          <>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept={ATTACHMENT_ACCEPT}
              className="sr-only"
              aria-label="Choose files to upload"
              onChange={(e) => void onFiles(e.target.files)}
            />
            {activeSection && (
              <SectionHeaderActions id={activeSection.id} name={activeSection.name} color={activeSection.color} noun="files" backHref="/app/files" />
            )}
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={full}
              title={full ? "Your storage is full." : undefined}
              className="inline-flex items-center gap-2 rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <UploadSimple className="h-4 w-4" aria-hidden />
              Upload
            </button>
          </>
        }
      />

      {uploads.length ? (
        <ul className="mb-4 space-y-1 rounded-ap border border-line bg-card p-3 text-xs" aria-live="polite">
          {uploads.map((u, i) => (
            <li key={`${u.name}-${i}`} className={cn("flex justify-between gap-3", u.error ? "text-red-600 dark:text-red-400" : "text-ink-soft")}>
              <span className="truncate">{u.error ?? u.name}</span>
              {!u.error ? <span className="shrink-0">{u.done ?? `${u.pct}%`}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}

      {loading ? (
        <p className="text-sm text-ink-soft">Loading your files…</p>
      ) : error ? (
        <DashboardErrorState body={error} onRetry={() => { setLoading(true); void load(); }} />
      ) : data ? (
        <>
          <StorageMeter data={data} onBuy={onBuy} buying={buying} buyError={buyError} />

          {/* Sections: big boxes that filter the files below */}
          <section aria-labelledby="files-sections" className="mb-8">
            <h2 id="files-sections" className="mb-3 font-display text-xl font-bold text-ink">Sections</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={full}
                className={cn(ADD_BOX_CLASS, "disabled:cursor-not-allowed disabled:opacity-40")}
              >
                <AddBoxContent icon={UploadSimple} title="Upload files" body={activeSection ? `They’ll be filed in ${activeSection.name}.` : "Images, PDFs, Word, CSV and text. Audio goes to the Catalogue."} />
              </button>
              {foldersReady && (
                <button type="button" onClick={() => setNewSectionOpen(true)} className={ADD_BOX_CLASS}>
                  <AddBoxContent title="New section" body="Group things your way: Business, Music, Press…" />
                </button>
              )}
              {foldersReady && folders.map((f) => (
                <SectionButton
                  key={f.id}
                  name={f.name}
                  color={f.color}
                  count={counts.byFolder[f.id] ?? 0}
                  active={activeFilter.kind === "folder" && activeFilter.id === f.id}
                  onClick={() => setFilter(activeFilter.kind === "folder" && activeFilter.id === f.id ? { kind: "all" } : { kind: "folder", id: f.id })}
                />
              ))}
              {foldersReady && folders.length > 0 && counts.unfiled > 0 && (
                <SectionButton
                  name="Unfiled"
                  color="slate"
                  count={counts.unfiled}
                  active={activeFilter.kind === "unfiled"}
                  onClick={() => setFilter(activeFilter.kind === "unfiled" ? { kind: "all" } : { kind: "unfiled" })}
                />
              )}
            </div>
            {foldersReady && folders.length < 5 && (
              <div className="mt-4">
                <SuggestedSections area="files" existing={folders.map((f) => f.name)} onCreated={() => void load()} />
              </div>
            )}
            {!foldersReady && (
              <p className="mt-3 text-xs text-amber-600 dark:text-amber-400">Sections aren&apos;t set up yet. Apply migration 053 in Supabase to organize your files. Everything else works as usual.</p>
            )}
            <NewSectionDialog
              area="files"
              open={newSectionOpen}
              onClose={() => setNewSectionOpen(false)}
              onCreated={(f) => {
                setNewSectionOpen(false);
                setFilter({ kind: "folder", id: f.id });
                void load();
              }}
            />
          </section>

          <div className="mb-4 flex flex-wrap items-center gap-2">
            <label className="relative flex-1 basis-56">
              <span className="sr-only">Search files</span>
              <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your files…" className={cn(dashboardInputClass, "w-full pl-9")} />
            </label>
            <select aria-label="Where it came from" value={origin} onChange={(e) => setOrigin(e.target.value as LibraryOrigin | "all")} className={dashboardInputClass}>
              <option value="all">Uploads and agent files</option>
              <option value="upload">My uploads</option>
              <option value="generated">Made by agents</option>
            </select>
            <select aria-label="File type" value={kind} onChange={(e) => setKind(e.target.value as LibraryKind | "all")} className={dashboardInputClass}>
              <option value="all">All types</option>
              <option value="pdf">PDFs</option>
              <option value="image">Images</option>
              <option value="document">Word documents</option>
              <option value="sheet">Spreadsheets / CSV</option>
              <option value="slides">Slides</option>
              <option value="text">Text</option>
            </select>
            <div className="inline-flex rounded-ap border border-line bg-card p-0.5" role="group" aria-label="View">
              {([["grid", SquaresFour, "Grid"], ["list", ListBullets, "List"]] as const).map(([id, Icon, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setView(id)}
                  aria-pressed={view === id}
                  aria-label={`${label} view`}
                  className={cn("grid h-9 w-9 place-items-center rounded-[6px]", view === id ? "bg-ink text-white" : "text-ink-soft hover:text-ink")}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                </button>
              ))}
            </div>
          </div>

          {activeFilter.kind !== "all" ? (
            <p className="mb-3 text-sm text-ink-soft">
              Showing {activeSection ? `the “${activeSection.name}” section` : "files that aren’t in a section"}.{" "}
              <button type="button" onClick={() => setFilter({ kind: "all" })} className="font-semibold text-brand hover:underline">Show all files</button>
            </p>
          ) : null}

          {data.partial ? (
            <p className="mb-3 text-xs text-amber-600 dark:text-amber-400">Some of your files couldn&apos;t be loaded just now. Refresh to try again.</p>
          ) : null}

          {data.items.length === 0 ? (
            <DashboardEmptyState
              title="No files yet"
              body="Upload a press photo, an old one-sheet or a contract, or ask an agent to make you a PDF or an EPK. Every file lands here so you can download it again."
              action={
                <button type="button" onClick={() => inputRef.current?.click()} className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white">
                  Upload a file
                </button>
              }
            />
          ) : visible.length === 0 ? (
            <DashboardEmptyState title="No files match" body={activeFilter.kind !== "all" ? "Nothing in this section matches. Try another search, or upload a file here." : "Try another search or filter."} />
          ) : view === "grid" ? (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visible.map((f) => {
                const Icon = kindIcon(f.kind);
                return (
                  <li key={`${f.origin}-${f.id}`} className="ap-card flex min-w-0 min-h-[11rem] flex-col justify-between gap-3 p-5">
                    <div className="flex items-start gap-3">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-muted text-brand">
                        <Icon className="h-5 w-5" weight="duotone" aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <p className="line-clamp-2 break-words text-sm font-semibold text-ink" title={f.name}>{f.name}</p>
                        <p className="mt-0.5 text-xs text-ink-faint">
                          {fileKindLabel(f.kind)} · {formatSize(f.bytes)} · {new Date(f.createdAt).toLocaleDateString()}
                        </p>
                        <p className="text-xs text-ink-faint">
                          {f.origin === "generated" ? SOURCE_LABELS[f.source ?? ""] ?? "Made by an agent" : `Uploaded${f.readable ? ` · ${READABLE_LABELS[f.readable]}` : ""}`}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {foldersReady && folders.length > 0 && (
                        <MoveToSection
                          compact
                          value={f.folderId && folders.some((x) => x.id === f.folderId) ? f.folderId : null}
                          sections={folders}
                          onMove={(next) => moveFiles([f], next)}
                        />
                      )}
                      <div className="flex gap-2">
                        <a href={f.downloadUrl} className="inline-flex items-center gap-1.5 rounded-ap border border-line px-3 py-1.5 text-xs font-medium text-ink hover:border-brand/40">
                          <DownloadSimple className="h-4 w-4" aria-hidden /> Download
                        </a>
                        <button
                          type="button"
                          onClick={() => void onDelete(f)}
                          disabled={deleting === f.id}
                          className="inline-flex items-center gap-1.5 rounded-ap border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:text-red-600 disabled:opacity-50"
                          aria-label={`Delete ${f.name}`}
                        >
                          <Trash className="h-4 w-4" aria-hidden /> {deleting === f.id ? "Deleting…" : "Delete"}
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-ap border border-line bg-card">
              {visible.map((f) => {
                const Icon = kindIcon(f.kind);
                return (
                  <li key={`${f.origin}-${f.id}`} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <Icon className="h-6 w-6 shrink-0 text-ink-faint" weight="duotone" aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{f.name}</p>
                      <p className="text-xs text-ink-faint">
                        {fileKindLabel(f.kind)} · {formatSize(f.bytes)} · {new Date(f.createdAt).toLocaleDateString()} ·{" "}
                        {f.origin === "generated" ? SOURCE_LABELS[f.source ?? ""] ?? "Made by an agent" : `Uploaded${f.readable ? ` · ${READABLE_LABELS[f.readable]}` : ""}`}
                      </p>
                    </div>
                    {foldersReady && folders.length > 0 && (
                      <MoveToSection
                        compact
                        value={f.folderId && folders.some((x) => x.id === f.folderId) ? f.folderId : null}
                        sections={folders}
                        onMove={(next) => moveFiles([f], next)}
                      />
                    )}
                    <a href={f.downloadUrl} className="inline-flex items-center gap-1.5 rounded-ap border border-line px-3 py-1.5 text-xs font-medium text-ink hover:border-brand/40">
                      <DownloadSimple className="h-4 w-4" aria-hidden /> Download
                    </a>
                    <button
                      type="button"
                      onClick={() => void onDelete(f)}
                      disabled={deleting === f.id}
                      className="inline-flex items-center gap-1.5 rounded-ap border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:text-red-600 disabled:opacity-50"
                      aria-label={`Delete ${f.name}`}
                    >
                      <Trash className="h-4 w-4" aria-hidden /> {deleting === f.id ? "Deleting…" : "Delete"}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      ) : null}
    </div>
  );
}
