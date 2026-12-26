import { sharedPrivateHoldOn } from "@/lib/ai/private-hold";
import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { getTier } from "@/lib/entitlements";
import { CHAT_UPLOADS_BUCKET, attachmentLimitsFor, sniffMatches, type AttachmentKind } from "@/lib/chat/attachments";
import { downloadAttachment } from "@/lib/chat/attachments-server";
import { extractAttachmentText } from "@/lib/chat/extract";
import { ocrAttachment, ocrEnabled, wantsOcr } from "@/lib/chat/ocr";
import { getUserStorageQuota } from "@/lib/catana/storage";
import { checkStorageFits } from "@/lib/storage/plans";
import { listByokKeys } from "@/lib/byok";

export const runtime = "nodejs";
// Extracting a long PDF plus OCR of a scan can take a while; within the Fluid ceiling.
export const maxDuration = 90;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function auth(id: string) {
  if (!isSupabaseConfigured()) return { error: NextResponse.json({ error: "Uploads aren't configured yet." }, { status: 503 }) };
  if (!UUID.test(id)) return { error: NextResponse.json({ error: "Unknown attachment." }, { status: 404 }) };
  const user = await getRequestUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in to attach files." }, { status: 401 }) };
  const sb = createServiceClient();
  const { data: row } = await sb
    .from("chat_attachments")
    .select("id, storage_path, kind, media_type, status, file_name")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!row) return { error: NextResponse.json({ error: "Unknown attachment." }, { status: 404 }) };
  return { sb, user, row: row as { id: string; storage_path: string; kind: AttachmentKind; media_type: string; status: string; file_name: string } };
}

/**
 * POST /api/chat/attachments/[id]: step 2. Reads the stored object, checks
 * its real size and bytes against the plan and the declared type, extracts
 * text (PDF text layer, DOCX, CSV/TXT) and marks the attachment ready.
 * A file that fails a check is deleted from storage and marked rejected.
 */
export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const a = await auth(params.id);
  if ("error" in a) return a.error;
  const { sb, user, row } = a;
  if (row.status === "ready") return NextResponse.json({ id: row.id, status: "ready" });
  if (row.status !== "pending") return NextResponse.json({ error: "This upload was rejected. Attach the file again." }, { status: 409 });

  const reject = async (status: number, message: string) => {
    await sb.storage.from(CHAT_UPLOADS_BUCKET).remove([row.storage_path]).catch(() => {});
    await sb.from("chat_attachments").update({ status: "rejected", error: message.slice(0, 300), updated_at: new Date().toISOString() })
      .eq("id", row.id).eq("user_id", user.id);
    return NextResponse.json({ error: message }, { status });
  };

  let bytes: Uint8Array;
  try {
    bytes = await downloadAttachment(sb, row.storage_path);
  } catch {
    return NextResponse.json({ error: "The file hasn't finished uploading. Try again." }, { status: 409 });
  }
  const limits = attachmentLimitsFor(await getTier(sb, user.id).catch(() => "free" as const));
  if (bytes.length > limits.maxBytes) return reject(413, "That file is larger than your plan allows.");
  if (!sniffMatches(row.kind, row.media_type, bytes)) {
    return reject(415, `${row.file_name} doesn't look like a real ${row.kind.toUpperCase()} file, so it wasn't attached.`);
  }

  // Re-check the account quota on the real size (the sign step trusted the browser's number).
  const quota = await getUserStorageQuota(sb, user.id);
  const fit = checkStorageFits(quota, bytes.length, row.file_name);
  if (!fit.ok) return reject(413, fit.message ?? "Your storage is full.");

  let extraction;
  try {
    extraction = await extractAttachmentText(row.kind, bytes);
  } catch (err) {
    console.error("[api/chat/attachments] extract:", err instanceof Error ? err.message : err);
    return reject(422, `${row.file_name} couldn't be read. If it's password-protected or damaged, export a fresh copy and try again.`);
  }

  // OCR images and scanned PDFs once, so the text is saved with the file.
  let ocr = false;
  if (!sharedPrivateHoldOn() && ocrEnabled() && wantsOcr(row.kind, extraction.ocrStatus, bytes.length) && !(await usesOwnKey(sb, user.id))) {
    const text = await ocrAttachment({ kind: row.kind, mediaType: row.media_type, bytes, fileName: row.file_name });
    if (text) {
      // Scanned PDF keeps needs_vision so the current turn still gets the file itself.
      extraction = { ...extraction, text };
      ocr = true;
    }
  }
  const { error } = await sb.from("chat_attachments").update({
    status: "ready",
    bytes: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    pages: extraction.pages,
    ocr_status: extraction.ocrStatus,
    extracted_text: extraction.text,
    updated_at: new Date().toISOString(),
  }).eq("id", row.id).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "Could not save the attachment. Try again." }, { status: 502 });
  return NextResponse.json({
    id: row.id,
    status: "ready",
    kind: row.kind,
    pages: extraction.pages,
    readAs: extraction.ocrStatus === "text" ? "text" : extraction.ocrStatus === "needs_vision" ? "vision" : "none",
    ocr,
  });
}

/**
 * Artists on their own AI key: their files don't go to our model provider.
 * Metadata only (no key is decrypted). A failed read counts as "own key", so
 * OCR is skipped rather than sending a file somewhere the artist didn't choose.
 */
async function usesOwnKey(sb: ReturnType<typeof createServiceClient>, userId: string): Promise<boolean> {
  try {
    if (process.env.ARTISPRENEUR_BYOK_ENABLED === "true") {
      const { data, error } = await sb.from("user_ai_keys").select("user_id").eq("user_id", userId).maybeSingle();
      if (error) return true;
      if (data) return true;
    }
    return (await listByokKeys(userId)).length > 0;
  } catch {
    return true;
  }
}

/** GET /api/chat/attachments/[id]: download an uploaded file (owner check, 60-second signed URL). */
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const a = await auth(params.id);
  if ("error" in a) return a.error;
  if (a.row.status !== "ready") return NextResponse.json({ error: "This file isn't ready." }, { status: 409 });
  const { data, error } = await a.sb.storage
    .from(CHAT_UPLOADS_BUCKET)
    .createSignedUrl(a.row.storage_path, 60, { download: a.row.file_name });
  if (error || !data) return NextResponse.json({ error: "Could not open the file. Try again." }, { status: 502 });
  return NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "no-store" } });
}

/** DELETE /api/chat/attachments/[id]: the artist removed it from the composer. */
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const a = await auth(params.id);
  if ("error" in a) return a.error;
  await a.sb.storage.from(CHAT_UPLOADS_BUCKET).remove([a.row.storage_path]).catch(() => {});
  await a.sb.from("chat_attachments").delete().eq("id", a.row.id).eq("user_id", a.user.id);
  return NextResponse.json({ ok: true });
}
