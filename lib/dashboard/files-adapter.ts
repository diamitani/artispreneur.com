/**
 * Files page helpers (pure). The data is real: GET /api/files returns the
 * artist's uploads (chat_attachments) and the files the agents made
 * (agent_files, including EPK PDF exports), plus storage used vs limit.
 * See lib/files/library.ts for the server side.
 */
import type { LibraryItem, LibraryKind, LibraryOrigin } from "@/lib/files/library";

export type { LibraryItem, LibraryKind, LibraryOrigin };
export type FileView = "grid" | "list";

export const FILE_KIND_LABELS: Record<LibraryKind, string> = {
  image: "Image / artwork",
  pdf: "PDF",
  document: "Word document",
  sheet: "Spreadsheet / CSV",
  slides: "Slides",
  text: "Text",
};

export function fileKindLabel(kind: LibraryKind): string {
  return FILE_KIND_LABELS[kind] ?? "File";
}

export const READABLE_LABELS: Record<NonNullable<LibraryItem["readable"]>, string> = {
  text: "Text read",
  ocr: "Text read by OCR",
  vision: "Sent to a vision model when attached",
  none: "No readable text",
};

export function filterFiles(
  files: LibraryItem[],
  opts: { query: string; kind: LibraryKind | "all"; origin: LibraryOrigin | "all" },
): LibraryItem[] {
  const q = opts.query.trim().toLowerCase();
  return files.filter((f) => {
    if (opts.kind !== "all" && f.kind !== opts.kind) return false;
    if (opts.origin !== "all" && f.origin !== opts.origin) return false;
    if (q && !f.name.toLowerCase().includes(q)) return false;
    return true;
  });
}

export function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

export function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
