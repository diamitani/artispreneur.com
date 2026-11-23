import {catalogScopeError} from "@/lib/catana/workspace-safety";
import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import {
  ALLOWED_AUDIO_MIMES,
  AudioStorageUnavailableError,
  ensureAudioBucket,
  getUserStorageQuota,
} from "@/lib/catana/storage";
import { SignUploadSchema, isSupportedAudioFile, safeUploadFileName } from "@/lib/catana/upload-flow";
import { removeOrphanUploads } from "@/lib/catana/orphans";

export const runtime = "nodejs";

/**
 * POST /api/catalog/upload/sign — step 1 of the direct upload.
 * Checks sign-in, file type and storage quota, then returns a signed upload URL
 * so the browser can send the file straight to Supabase Storage (Vercel rejects
 * request bodies above ~4.5 MB, so audio masters cannot pass through this server).
 * Body: { fileName, fileSize, mimeType? }
 */
export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Catalog is not configured yet. Supabase env vars are missing." },
      { status: 503 }
    );
  }

  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const rate = await checkEndpointRateLimit(user.id, "catalog-upload");
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many uploads (${rate.window} window). Try again in ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = SignUploadSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message || "Invalid upload request.";
    return NextResponse.json({ error: message }, { status: 422 });
  }
  const { fileName, fileSize, mimeType } = parsed.data;

  if (!isSupportedAudioFile(fileName, mimeType, ALLOWED_AUDIO_MIMES)) {
    return NextResponse.json(
      { error: "Unsupported audio format. Please upload MP3, WAV, FLAC, AIFF, or M4A." },
      { status: 415 }
    );
  }

  const sb = createServiceClient();
  const scopeError = await catalogScopeError(sb,user.id);
  if (scopeError) return NextResponse.json({error:scopeError.error,code:scopeError.code},{status:scopeError.status});

  const quota = await getUserStorageQuota(sb, user.id);
  if (quota.usedBytes + fileSize > quota.limitBytes) {
    return NextResponse.json(
      {
        error: `Storage quota exceeded for your ${quota.tier} tier (${quota.formattedLimit}). You have ${quota.formattedRemaining} remaining. Please upgrade or delete unneeded tracks.`,
        quota,
      },
      { status: 413 }
    );
  }

  let bucket: string;
  try {
    bucket = await ensureAudioBucket(sb);
  } catch (err) {
    if (err instanceof AudioStorageUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    throw err;
  }

  // Housekeeping: drop this user's abandoned uploads (older than a day, no track attached).
  // Capped at a few seconds so it can never hold up the upload itself.
  await Promise.race([
    removeOrphanUploads(sb, user.id, bucket),
    new Promise((resolve) => setTimeout(resolve, 4000)),
  ]);

  const path = `${user.id}/${Date.now()}-${safeUploadFileName(fileName)}`;
  const { data, error } = await sb.storage.from(bucket).createSignedUploadUrl(path);
  if (error || !data) {
    console.error("[catana/upload/sign] createSignedUploadUrl failed:", error?.message);
    return NextResponse.json({ error: "Could not start the upload. Please try again." }, { status: 502 });
  }

  return NextResponse.json({ path, signedUrl: data.signedUrl, quota });
}
