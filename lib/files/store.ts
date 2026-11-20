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

export type FileSource = "create_file" | "epk_pdf" | "compile_deliverable";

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
