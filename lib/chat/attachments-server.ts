/**
 * Server side of chat attachments: storage, rows, and loading ready
 * attachments for a chat turn. Every query is scoped to the signed-in user.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { CHAT_UPLOADS_BUCKET, type AttachmentKind, type ReadyAttachment } from "./attachments";

export class AttachmentStoreUnavailableError extends Error {
  constructor() {
    super("Chat uploads aren't set up yet (storage or the chat_attachments table is missing). Nothing was uploaded.");
  }
}

/** Uploads today (UTC) for the per-plan daily cap. Rejected uploads don't count. */
export async function uploadsToday(sb: SupabaseClient, userId: string): Promise<number> {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  const { count, error } = await sb
    .from("chat_attachments")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .neq("status", "rejected")
    .gte("created_at", since.toISOString());
  if (error) throw new AttachmentStoreUnavailableError();
  return count ?? 0;
}

interface AttachmentRow {
  id: string;
  file_name: string;
  kind: AttachmentKind;
  media_type: string;
  bytes: number;
  pages: number | null;
  extracted_text: string | null;
  ocr_status: ReadyAttachment["ocrStatus"];
  storage_path: string;
}

/** Ready attachments owned by this user, in the order asked for. Unknown ids are skipped. */
export async function loadReadyAttachments(
  sb: SupabaseClient,
  userId: string,
  ids: string[],
): Promise<Map<string, ReadyAttachment & { storagePath: string }>> {
  const out = new Map<string, ReadyAttachment & { storagePath: string }>();
  if (ids.length === 0) return out;
  const { data, error } = await sb
    .from("chat_attachments")
    .select("id, file_name, kind, media_type, bytes, pages, extracted_text, ocr_status, storage_path")
    .eq("user_id", userId)
    .eq("status", "ready")
    .in("id", ids);
  if (error || !data) return out;
  for (const r of data as AttachmentRow[]) {
    out.set(r.id, {
      id: r.id,
      name: r.file_name,
      kind: r.kind,
      mediaType: r.media_type,
      bytes: Number(r.bytes) || 0,
      pages: r.pages,
      extractedText: r.extracted_text,
      ocrStatus: r.ocr_status,
      storagePath: r.storage_path,
    });
  }
  return out;
}

export async function downloadAttachment(sb: SupabaseClient, storagePath: string): Promise<Uint8Array> {
  const { data, error } = await sb.storage.from(CHAT_UPLOADS_BUCKET).download(storagePath);
  if (error || !data) throw new Error("attachment download failed");
  return new Uint8Array(await data.arrayBuffer());
}
