import {catalogScopeError} from "@/lib/catana/workspace-safety";
import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { ALLOWED_AUDIO_MIMES, AudioStorageUnavailableError, ensureAudioBucket, getUserStorageQuota } from "@/lib/catana/storage";
import {
  AUDIO_HEAD_BYTES,
  CompleteUploadSchema,
  MAX_AUDIO_UPLOAD_BYTES,
  isOwnedStoragePath,
  isSupportedAudioFile,
} from "@/lib/catana/upload-flow";
import { finalizeCatalogUpload } from "@/lib/catana/finalize-upload";
import { readObjectDigest } from "@/lib/catana/read-digest";

export const runtime = "nodejs";
export const maxDuration = 60;

const TRACK_COLUMNS =
  "id,user_id,title,isrc,status,duration_seconds,bpm,musical_key,primary_genre,sub_genres,audio_file_url,audio_file_size,audio_format,completeness_score,sync_ready,copyright_alert,metadata,created_at";

/**
 * POST /api/catalog/upload/complete — step 2 of the direct upload.
 * The browser has put the file into storage; this reads its header, runs the
 * AI evaluation and records the track. Safe to retry: an already-registered
 * path returns the existing track.
 */
export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Catalog is not configured yet." }, { status: 503 });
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
  const parsed = CompleteUploadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid request." }, { status: 422 });
  }
  const input = parsed.data;

  // The path must live in this user's own folder: never register someone else's file.
  if (!isOwnedStoragePath(user.id, input.path)) {
    return NextResponse.json({ error: "Invalid upload path." }, { status: 403 });
  }
  if (!isSupportedAudioFile(input.fileName, input.mimeType, ALLOWED_AUDIO_MIMES)) {
    return NextResponse.json({ error: "Unsupported audio format." }, { status: 415 });
  }

  const sb = createServiceClient();
  const scopeError = await catalogScopeError(sb,user.id);
  if (scopeError) return NextResponse.json({error:scopeError.error,code:scopeError.code},{status:scopeError.status});

  let bucket: string;
  try {
    bucket = await ensureAudioBucket(sb);
  } catch (err) {
    if (err instanceof AudioStorageUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    throw err;
  }

  const quota = await getUserStorageQuota(sb, user.id);

  // Retry safety: this path may already be registered.
  const { data: existing } = await sb
    .from("catalog_tracks")
    .select(TRACK_COLUMNS)
    .eq("user_id", user.id)
    .eq("audio_file_url", input.path)
    .maybeSingle();
  if (existing) {
    return NextResponse.json({ success: true, track: existing, storage: quota });
  }

  const { data: signed, error: signErr } = await sb.storage.from(bucket).createSignedUrl(input.path, 120);
  if (signErr || !signed?.signedUrl) {
    return NextResponse.json({ error: "Complete uploaded bytes could not be verified. Please retry the completion step." }, { status: 404 });
  }

  let headInfo: { head: Buffer; size: number; sha256: string } | null;
  try {
    headInfo = await readObjectDigest(signed.signedUrl, MAX_AUDIO_UPLOAD_BYTES, AUDIO_HEAD_BYTES);
  } catch (err) {
    console.error("[catana/upload/complete] readObjectDigest failed:", err);
    headInfo = null;
  }
  if (!headInfo) {
    return NextResponse.json({ error: "Complete uploaded bytes could not be verified. Please retry the completion step." }, { status: 502 });
  }

  // Enforce limits on the real size, not the size the browser claimed.
  if (headInfo.size > MAX_AUDIO_UPLOAD_BYTES) {
    await sb.storage.from(bucket).remove([input.path]);
    return NextResponse.json(
      { error: `File is too large for your plan (${quota.formattedRemaining} remaining, 150 MB per file).`, quota },
      { status: 413 }
    );
  }

  const result = await finalizeCatalogUpload({
    sb,
    userId: user.id,
    bucketName: bucket,
    storagePath: input.path,
    fileName: input.fileName,
    mimeType: input.mimeType || "audio/mpeg",
    sizeBytes: headInfo.size,
    head: headInfo.head,
    sha256: headInfo.sha256,
    title: input.title,
    artist: input.artist,
    isrc: input.isrc,
    status: input.status,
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
