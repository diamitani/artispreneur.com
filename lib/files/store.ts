/**
 * Store a generated file and hand back a download link. The link is an
 * app route (/api/files/<id>) that re-checks the owner on every click, so it
 * never leaks and never expires while the file exists.
 */
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { FILE_MEDIA_TYPES, fileNameFor, type FileFormat } from "./render";

export const AGENT_FILES_BUCKET = "agent-files";
export const MAX_AGENT_FILE_BYTES = 50 * 1024 * 1024;

export interface StoredFile {
  file_id: string;
  file_name: string;
  format: FileFormat;
  bytes: number;
  download_url: string;
}

export type FileSource = "create_file" | "epk_pdf" | "compile_deliverable" | "ein_letter";

export async function storeAgentFile(
  sb: SupabaseClient,
  args: { userId: string; deskId?: string | null; title: string; format: FileFormat; bytes: Uint8Array; source: FileSource },
): Promise<StoredFile> {
  if (args.bytes.length > MAX_AGENT_FILE_BYTES) throw new Error("file too large");
  const id = randomUUID();
  const fileName = fileNameFor(args.title, args.format);
  const path = `user/${args.userId}/${id}/${fileName}`;
  const mediaType = FILE_MEDIA_TYPES[args.format];
  const { error: upErr } = await sb.storage.from(AGENT_FILES_BUCKET).upload(path, args.bytes, { contentType: mediaType, upsert: false });
  if (upErr) throw new Error(`storage upload failed: ${upErr.message}`);
  const { error: rowErr } = await sb.from("agent_files").insert({
    id,
    user_id: args.userId,
    desk_id: args.deskId ?? null,
    storage_path: path,
    file_name: fileName,
    format: args.format,
    media_type: mediaType,
    bytes: args.bytes.length,
    source: args.source,
    title: args.title.slice(0, 200),
  });
  if (rowErr) {
    await sb.storage.from(AGENT_FILES_BUCKET).remove([path]).catch(() => {});
    throw new Error(`file row failed: ${rowErr.message}`);
  }
  return { file_id: id, file_name: fileName, format: args.format, bytes: args.bytes.length, download_url: `/api/files/${id}` };
}

/**
 * Save a copy of an exported EPK PDF to the artist's Files, replacing the
 * previous copy of the same EPK view so re-exports don't pile up storage.
 * Never throws: the download itself must not depend on this.
 */
export async function saveEpkPdfCopy(
  sb: SupabaseClient,
  args: { userId: string; title: string; bytes: Uint8Array },
): Promise<StoredFile | null> {
  try {
    const fileName = fileNameFor(args.title, "pdf");
    const { data: old } = await sb
      .from("agent_files")
      .select("id, storage_path")
      .eq("user_id", args.userId)
      .eq("source", "epk_pdf")
      .eq("file_name", fileName)
      .limit(20);
    const stored = await storeAgentFile(sb, { userId: args.userId, title: args.title, format: "pdf", bytes: args.bytes, source: "epk_pdf" });
    const previous = ((old ?? []) as { id: string; storage_path: string }[]).filter((r) => r.id !== stored.file_id);
    if (previous.length) {
      await sb.storage.from(AGENT_FILES_BUCKET).remove(previous.map((r) => r.storage_path)).catch(() => {});
      await sb.from("agent_files").delete().eq("user_id", args.userId).in("id", previous.map((r) => r.id));
    }
    return stored;
  } catch (err) {
    console.warn("[files/store] EPK PDF copy not saved:", err instanceof Error ? err.message : "unknown");
    return null;
  }
}
