/**
 * The artist's file library: everything they uploaded (chat_attachments) and
 * everything the agents made for them (agent_files: PDFs, EPK PDFs, DOCX,
 * XLSX, PPTX), newest first, each with an owner-checked download link.
 * Server-only reads; every query is scoped to the signed-in user.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export type LibraryKind = "image" | "pdf" | "document" | "sheet" | "slides" | "text";
export type LibraryOrigin = "upload" | "generated";

export interface LibraryItem {
  id: string;
  origin: LibraryOrigin;
  name: string;
  kind: LibraryKind;
  bytes: number;
  createdAt: string;
  /** Owner-checked download route. */
  downloadUrl: string;
  /** Delete route (DELETE). */
  deleteUrl: string;
  /** How the agents can read it: text layer, OCR, the file itself (vision) or not at all. */
  readable: "text" | "ocr" | "vision" | "none" | null;
  /** For generated files: what made it. */
  source?: string;
  pages?: number | null;
  /** The section it sits in, or null for Unfiled. */
  folderId: string | null;
}

const KIND_FOR_UPLOAD: Record<string, LibraryKind> = { image: "image", pdf: "pdf", docx: "document", csv: "sheet", text: "text" };
const KIND_FOR_FORMAT: Record<string, LibraryKind> = { pdf: "pdf", docx: "document", xlsx: "sheet", pptx: "slides" };

interface UploadRow { id: string; file_name: string; kind: string; bytes: number; pages: number | null; ocr_status: string; created_at: string; folder_id?: string | null }
interface GeneratedRow { id: string; file_name: string; format: string; bytes: number; source: string; title: string | null; created_at: string; folder_id?: string | null }

export function uploadItem(r: UploadRow & { ocr?: boolean }): LibraryItem {
  const readable: LibraryItem["readable"] = r.ocr ? "ocr" : r.ocr_status === "text" ? "text" : r.ocr_status === "needs_vision" ? "vision" : "none";
  return {
    id: r.id, origin: "upload", name: r.file_name, kind: KIND_FOR_UPLOAD[r.kind] ?? "document",
    bytes: Number(r.bytes) || 0, createdAt: r.created_at, pages: r.pages,
    downloadUrl: `/api/chat/attachments/${r.id}`, deleteUrl: `/api/chat/attachments/${r.id}`, readable,
    folderId: r.folder_id ?? null,
  };
}

export function generatedItem(r: GeneratedRow): LibraryItem {
  return {
    id: r.id, origin: "generated", name: r.file_name, kind: KIND_FOR_FORMAT[r.format] ?? "document",
    bytes: Number(r.bytes) || 0, createdAt: r.created_at, source: r.source,
    downloadUrl: `/api/files/${r.id}`, deleteUrl: `/api/files/${r.id}`, readable: null,
    folderId: r.folder_id ?? null,
  };
}

export class LibraryUnavailableError extends Error {}

type QueryResult = { data: unknown; error: unknown };

/**
 * Ask for the section column (migration 053). If it isn't there yet, run the
 * same query without it, so the library always loads.
 */
async function withFolderColumn<R extends QueryResult>(run: (folderColumn: string) => PromiseLike<R>): Promise<R> {
  const first = await run(", folder_id");
  if (!first.error) return first;
  return run("");
}

/** Both lists, merged newest first. A table that isn't there yet just contributes nothing. */
export async function listLibrary(sb: SupabaseClient, userId: string, limit = 200): Promise<{ items: LibraryItem[]; partial: boolean }> {
  const [uploads, generated] = await Promise.all([
    withFolderColumn((folderColumn) =>
      sb.from("chat_attachments")
        .select(`id, file_name, kind, bytes, pages, ocr_status, created_at${folderColumn}`)
        .eq("user_id", userId).eq("status", "ready")
        .order("created_at", { ascending: false }).limit(limit),
    ),
    withFolderColumn((folderColumn) =>
      sb.from("agent_files")
        .select(`id, file_name, format, bytes, source, title, created_at${folderColumn}`)
        .eq("user_id", userId)
        .order("created_at", { ascending: false }).limit(limit),
    ),
  ]);
  if (uploads.error && generated.error) throw new LibraryUnavailableError("files unavailable");
  const uploadRows = (uploads.data ?? []) as unknown as UploadRow[];
  // Images and scans have no text layer, so any saved text on them came from OCR.
  // Ask for ids only: never pull up to 100k characters per row into a list.
  const visual = uploadRows.filter((r) => r.ocr_status === "needs_vision").map((r) => r.id);
  const ocrIds = new Set<string>();
  if (visual.length) {
    const { data } = await sb.from("chat_attachments").select("id").eq("user_id", userId).in("id", visual).not("extracted_text", "is", null);
    for (const r of (data ?? []) as { id: string }[]) ocrIds.add(r.id);
  }
  const items: LibraryItem[] = [
    ...uploadRows.map((r) => uploadItem({ ...r, ocr: ocrIds.has(r.id) })),
    ...((generated.data ?? []) as unknown as GeneratedRow[]).map(generatedItem),
  ];
  items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
  return { items: items.slice(0, limit), partial: Boolean(uploads.error || generated.error) };
}
