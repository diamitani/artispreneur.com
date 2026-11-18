import { NextRequest, NextResponse } from "next/server";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import {
  AudioStorageUnavailableError,
  ensureAudioBucket,
  getUserStorageQuota,
  ALLOWED_AUDIO_MIMES,
} from "@/lib/catana/storage";
import { finalizeCatalogUpload } from "@/lib/catana/finalize-upload";
import {
  UploadStatusSchema,
  isSupportedAudioFile,
  safeUploadFileName,
} from "@/lib/catana/upload-flow";

export const runtime = "nodejs";

/**
 * POST /api/catalog/upload — legacy multipart upload, for small files only.
 * Vercel rejects request bodies above ~4.5 MB, so the app uses the direct flow
 * (/api/catalog/upload/sign + /complete) for real masters. Kept for API clients
 * that already post multipart/form-data.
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

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Please upload an audio file using multipart/form-data." },
      { status: 400 }
    );
  }

  const file = form.get("file");
  if (!file || typeof file === "string") {
    return NextResponse.json({ error: "Audio file is required." }, { status: 422 });
  }

  const text = (key: string) => (typeof form.get(key) === "string" ? String(form.get(key)).trim() : "");
  const statusParse = UploadStatusSchema.safeParse(text("status") || "draft");
  if (!statusParse.success) {
    return NextResponse.json({ error: "Status must be draft, unreleased or released." }, { status: 422 });
  }

  const mimeType = file.type || "audio/mpeg";
  const fileName = file.name || "track.mp3";

  if (!isSupportedAudioFile(fileName, mimeType, ALLOWED_AUDIO_MIMES)) {
    return NextResponse.json(
      { error: "Unsupported audio format. Please upload MP3, WAV, FLAC, AIFF, or M4A." },
      { status: 415 }
    );
  }

  const sb = createServiceClient();

  const quota = await getUserStorageQuota(sb, user.id);
  if (quota.usedBytes + file.size > quota.limitBytes) {
    return NextResponse.json(
      {
        error: `Storage quota exceeded for your ${quota.tier} tier (${quota.formattedLimit}). You currently have ${quota.formattedRemaining} remaining, but this file is ${(file.size / (1024 * 1024)).toFixed(1)} MB. Please upgrade or delete unneeded tracks.`,
        quota,
      },
      { status: 413 }
    );
  }

  let bucketName: string;
  try {
    bucketName = await ensureAudioBucket(sb);
  } catch (err) {
    if (err instanceof AudioStorageUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    throw err;
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const storagePath = `${user.id}/${Date.now()}-${safeUploadFileName(fileName)}`;

  const { error: uploadError } = await sb.storage.from(bucketName).upload(storagePath, buffer, {
    contentType: mimeType,
    upsert: false,
  });
  if (uploadError) {
    console.error("[catana/upload] Storage error:", uploadError);
    return NextResponse.json(
      { error: `Could not store audio file in storage vault: ${uploadError.message}` },
      { status: 502 }
    );
  }

  const result = await finalizeCatalogUpload({
    sb,
    userId: user.id,
    bucketName,
    storagePath,
    fileName,
    mimeType,
    sizeBytes: file.size,
    head: buffer.subarray(0, 2 * 1024 * 1024),
    title: text("title"),
    artist: text("artist"),
    isrc: text("isrc"),
    status: statusParse.data,
    quota,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json(
    { success: true, track: result.track, storage: result.storage, metadata: result.metadata, extraction: result.extraction, aiEvaluation: result.aiEvaluation },
    { status: 201 }
  );
}
