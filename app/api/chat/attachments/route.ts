import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { getTier } from "@/lib/entitlements";
import { tierDisplayName } from "@/lib/tiers";
import {
  CHAT_UPLOADS_BUCKET,
  attachmentLimitsFor,
  classifyUpload,
  safeAttachmentName,
} from "@/lib/chat/attachments";
import { AttachmentStoreUnavailableError, uploadsToday } from "@/lib/chat/attachments-server";
import { getUserStorageQuota } from "@/lib/catana/storage";
import { STORAGE_UPGRADE_URL, checkStorageFits } from "@/lib/storage/plans";

export const runtime = "nodejs";

const SignSchema = z.object({
  fileName: z.string().trim().min(1).max(200),
  fileSize: z.number().int().positive(),
  mimeType: z.string().max(120).optional(),
  conversationId: z.string().uuid().optional(),
});

/**
 * POST /api/chat/attachments: step 1 of a chat upload. Checks sign-in, the
 * plan's file types, size and daily count, records a pending row and returns
 * a signed upload URL so the browser sends the file straight to storage.
 * Step 2 is POST /api/chat/attachments/[id] (verify + extract).
 */
export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Uploads aren't configured yet. Nothing was uploaded." }, { status: 503 });
  }
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in to attach files." }, { status: 401 });

  const rate = await checkEndpointRateLimit(user.id, "chat-upload");
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many uploads (${rate.window} window). Try again in ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  let parsed;
  try {
    parsed = SignSchema.safeParse(await req.json());
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  if (!parsed.success) return NextResponse.json({ error: "Invalid upload request." }, { status: 422 });
  const { fileName, fileSize, mimeType, conversationId } = parsed.data;

  const type = classifyUpload(fileName, mimeType);
  if (!type) {
    return NextResponse.json(
      { error: "That file type can't be attached. Use an image (PNG, JPG, WebP, GIF), PDF, Word (.docx), CSV or text file." },
      { status: 415 },
    );
  }

  const sb = createServiceClient();
  const tier = await getTier(sb, user.id).catch(() => "free" as const);
  const limits = attachmentLimitsFor(tier);
  const plan = tierDisplayName(tier);
  if (!limits.kinds.includes(type.kind)) {
    return NextResponse.json(
      { error: `${plan} can attach images and PDFs. Word, CSV and text files need All-Access or Pro.`, code: "attachment_plan", upgradeUrl: "/pricing" },
      { status: 403 },
    );
  }
  if (fileSize > limits.maxBytes) {
    return NextResponse.json(
      { error: `That file is over the ${Math.round(limits.maxBytes / 1048576)} MB limit for ${plan}.`, code: "attachment_size", upgradeUrl: "/pricing" },
      { status: 413 },
    );
  }

  // Account storage (lib/storage/plans.ts): one quota across catalogue, uploads and generated files.
  const quota = await getUserStorageQuota(sb, user.id);
  const fit = checkStorageFits(quota, fileSize, fileName);
  if (!fit.ok) {
    return NextResponse.json(
      { error: fit.message, code: "storage_full", upgradeUrl: STORAGE_UPGRADE_URL, quota: { usedBytes: quota.usedBytes, limitBytes: quota.limitBytes } },
      { status: 413 },
    );
  }

  try {
    const used = await uploadsToday(sb, user.id);
    if (used >= limits.perDay) {
      return NextResponse.json(
        { error: `You've attached ${used} files today, the daily limit for ${plan}. It resets at midnight UTC.`, code: "attachment_daily", upgradeUrl: "/pricing" },
        { status: 429 },
      );
    }
    const id = randomUUID();
    const path = `user/${user.id}/${id}/${safeAttachmentName(fileName)}`;
    const { error: insertError } = await sb.from("chat_attachments").insert({
      id,
      user_id: user.id,
      conversation_id: conversationId ?? null,
      storage_path: path,
      file_name: fileName.slice(0, 200),
      kind: type.kind,
      media_type: type.mediaType,
      bytes: fileSize,
      status: "pending",
    });
    if (insertError) throw new AttachmentStoreUnavailableError();
    const { data, error } = await sb.storage.from(CHAT_UPLOADS_BUCKET).createSignedUploadUrl(path);
    if (error || !data) {
      await sb.from("chat_attachments").delete().eq("id", id).eq("user_id", user.id);
      throw new AttachmentStoreUnavailableError();
    }
    return NextResponse.json({ id, path, signedUrl: data.signedUrl, kind: type.kind, mediaType: type.mediaType });
  } catch (err) {
    if (err instanceof AttachmentStoreUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    console.error("[api/chat/attachments] sign:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Could not start the upload. Try again." }, { status: 502 });
  }
}
