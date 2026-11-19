/**
 * Files adapter — SAMPLE-ONLY. There is no files API, no storage bucket,
 * and no files table in this codebase (verified 2026-11-18: no
 * /api/files route, no Supabase Storage usage). Nothing here is live.
 *
 * Every record below is labelled SAMPLE in the UI. The adapter exists so
 * the Files shell (grid/list, filters, detail/preview) can be built and
 * reviewed against a realistic shape, and so the real backend has exactly
 * one seam to replace:
 *
 * TODO (files backend — not built):
 *   - Supabase Storage bucket + a files table (owner, project, kind,
 *     storage path, size, mime) + an authenticated /api/files route.
 *   - Replace SAMPLE_FILES with a fetch, keep the FileRecord shape and
 *     the list/detail components unchanged. Preview must stream from
 *     signed Storage URLs — never render file bytes the client invented.
 *   - Uploads are intentionally disabled in the UI until that route
 *     exists. Do not wire a fake upload that drops bytes in localStorage.
 */

export type FileKind =
  | "document"
  | "audio"
  | "stems"
  | "image"
  | "sheet"
  | "other";

/** Music-native labels: files read as masters, stems, artwork, EPK assets. */
export const FILE_KIND_LABELS: Record<FileKind, string> = {
  document: "EPK asset / document",
  audio: "Master / audio",
  stems: "Stems",
  image: "Artwork / photo",
  sheet: "Split sheet",
  other: "Other file",
};

export function fileKindLabel(kind: FileKind): string {
  return FILE_KIND_LABELS[kind];
}

export interface FileRecord {
  id: string;
  /** Display name, including extension. */
  name: string;
  kind: FileKind;
  /** Human-readable size (sample values; real backend sends bytes). */
  sizeLabel: string;
  /** Owning project name, or null when unfiled. Sample-only grouping. */
  project: string | null;
  updatedAt: string;
  /** Always true until the real backend ships. The UI must show it. */
  isSample: true;
}

export const SAMPLE_FILES: FileRecord[] = [
  {
    id: "sample-epk",
    name: "EPK — One Sheet.pdf",
    kind: "document",
    sizeLabel: "1.2 MB",
    project: "Press kit refresh",
    updatedAt: "2026-11-10T14:20:00.000Z",
    isSample: true,
  },
  {
    id: "sample-split",
    name: "Split Sheet — Midnight Run.pdf",
    kind: "sheet",
    sizeLabel: "184 KB",
    project: "Debut EP rollout",
    updatedAt: "2026-11-08T18:05:00.000Z",
    isSample: true,
  },
  {
    id: "sample-master",
    name: "Midnight Run — Master.wav",
    kind: "audio",
    sizeLabel: "48.6 MB",
    project: "Debut EP rollout",
    updatedAt: "2026-11-07T21:40:00.000Z",
    isSample: true,
  },
  {
    id: "sample-stems",
    name: "Midnight Run — Stems.zip",
    kind: "stems",
    sizeLabel: "212.4 MB",
    project: "Debut EP rollout",
    updatedAt: "2026-11-07T21:35:00.000Z",
    isSample: true,
  },
  {
    id: "sample-artwork",
    name: "EP Cover — Final.png",
    kind: "image",
    sizeLabel: "3.4 MB",
    project: "Debut EP rollout",
    updatedAt: "2026-11-05T16:12:00.000Z",
    isSample: true,
  },
  {
    id: "sample-plan",
    name: "Release Plan — 4 Week.md",
    kind: "document",
    sizeLabel: "12 KB",
    project: "Debut EP rollout",
    updatedAt: "2026-11-03T10:30:00.000Z",
    isSample: true,
  },
  {
    id: "sample-press-photo",
    name: "Press Photo — Live.jpg",
    kind: "image",
    sizeLabel: "2.1 MB",
    project: "Press kit refresh",
    updatedAt: "2026-10-28T09:15:00.000Z",
    isSample: true,
  },
  {
    id: "sample-splits-csv",
    name: "Splits — Debut EP.csv",
    kind: "sheet",
    sizeLabel: "8 KB",
    project: "Debut EP rollout",
    updatedAt: "2026-10-25T11:00:00.000Z",
    isSample: true,
  },
];

export type FileView = "grid" | "list";

/** Pure filter over the sample set. Same signature the live list will use. */
export function filterFiles(
  files: FileRecord[],
  opts: { query: string; kind: FileKind | "all"; project: string | "all" },
): FileRecord[] {
  const q = opts.query.trim().toLowerCase();
  return files.filter((f) => {
    if (opts.kind !== "all" && f.kind !== opts.kind) return false;
    if (opts.project !== "all" && f.project !== opts.project) return false;
    if (q && !f.name.toLowerCase().includes(q)) return false;
    return true;
  });
}

/** Project names present in the set, for the project filter. */
export function fileProjects(files: FileRecord[]): string[] {
  const seen = new Set<string>();
  for (const f of files) if (f.project) seen.add(f.project);
  return Array.from(seen).sort((a, b) => a.localeCompare(b));
}
