import { NextRequest, NextResponse } from "next/server";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { extractAudioMetadata } from "@/lib/catana/audio-parser";
import { evaluateCatanaTrack } from "@/lib/catana/typesafe";
import {
  ensureAudioBucket,
  getUserStorageQuota,
  adjustUserStorageUsed,
  ALLOWED_AUDIO_MIMES,
} from "@/lib/catana/storage";

export const runtime = "nodejs";

function safeFileName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100) || "audio-track";
}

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

  const userTitle = typeof form.get("title") === "string" ? String(form.get("title")).trim() : "";
  const userArtist = typeof form.get("artist") === "string" ? String(form.get("artist")).trim() : "";
  const userStatus = (form.get("status") as "draft" | "unreleased" | "released") || "draft";
  const userIsrc = typeof form.get("isrc") === "string" ? String(form.get("isrc")).trim() : "";

  const mimeType = file.type || "audio/mpeg";
  const fileName = file.name || "track.mp3";
  const extension = fileName.split(".").pop()?.toLowerCase() || "mp3";

  // Check valid audio extension & mime
  const validExtensions = ["mp3", "wav", "flac", "aiff", "aif", "m4a", "ogg", "aac"];
  if (!validExtensions.includes(extension) && !ALLOWED_AUDIO_MIMES.includes(mimeType)) {
    return NextResponse.json(
      {
        error: `Unsupported audio format (.${extension}). Please upload MP3, WAV, FLAC, AIFF, or M4A.`,
      },
      { status: 415 }
    );
  }

  const sb = createServiceClient();

  // 1. Quota Check for user's account & free tier limit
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

  // 2. Read file buffer
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // 3. Audio Metadata Extractor (ID3, WAV, duration, BPM, Key, genre)
  const extracted = extractAudioMetadata(buffer, fileName, mimeType);

  const title = userTitle || extracted.title || fileName.replace(/\.[^/.]+$/, "");
  const artist = userArtist || extracted.artist || "Independent Artist";
  const isrc = userIsrc || extracted.isrc || null;

  // 4. TypeSafe AI (Jev System One) Metadata & Rights Evaluation
  const aiEvaluation = await evaluateCatanaTrack({
    title,
    artist,
    isrc,
    hasAudioFile: true,
    audioFormat: extracted.audioFormat,
    bpm: extracted.bpm || null,
    musicalKey: extracted.musicalKey || null,
    genre: extracted.genre || null,
    splits: [],
    status: userStatus,
  });

  // 5. Upload to Supabase Storage Bucket
  const bucketName = await ensureAudioBucket(sb);
  const cleanName = safeFileName(fileName);
  const storagePath = `${user.id}/${Date.now()}-${cleanName}`;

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

  // 6. Persist to catalog_tracks database
  const { data: track, error: insertError } = await sb
    .from("catalog_tracks")
    .insert({
      user_id: user.id,
      title,
      isrc,
      status: userStatus,
      duration_seconds: extracted.durationSeconds || null,
      bpm: extracted.bpm || null,
      musical_key: extracted.musicalKey || null,
      primary_genre: aiEvaluation.primaryGenre || extracted.genre || "Hip-Hop / Rap",
      sub_genres: extracted.album ? [extracted.album] : [],
      audio_file_url: storagePath,
      audio_file_size: file.size,
      audio_format: extracted.audioFormat,
      completeness_score: aiEvaluation.completenessScorePercent,
      sync_ready: aiEvaluation.isSyncReady,
      copyright_alert: aiEvaluation.hasCopyrightRisk,
      metadata: {
        artist,
        album: extracted.album || null,
        year: extracted.year || null,
        sample_rate: extracted.sampleRate,
        bit_depth: extracted.bitDepth,
        channels: extracted.channels,
        storage_bucket: bucketName,
        storage_path: storagePath,
        mime_type: mimeType,
        ai_evaluation: {
          completeness_tier: aiEvaluation.completenessTier,
          sync_suitability: aiEvaluation.syncSuitability,
          pro_opportunity_probability: aiEvaluation.proClaimingOpportunityProbability,
          has_pro_opportunity: aiEvaluation.hasProOpportunity,
          recommendations: aiEvaluation.recommendations,
          is_mock: aiEvaluation.isMock,
        },
      },
    })
    .select(
      "id,user_id,title,isrc,status,duration_seconds,bpm,musical_key,primary_genre,sub_genres,audio_file_url,audio_file_size,audio_format,completeness_score,sync_ready,copyright_alert,metadata,created_at"
    )
    .single();

  if (insertError) {
    console.error("[catana/upload] DB insert error:", insertError);
    await sb.storage.from(bucketName).remove([storagePath]);
    return NextResponse.json(
      { error: `Failed to record track in catalog: ${insertError.message}` },
      { status: 502 }
    );
  }

  // 7. Record asset in catalog_assets
  try {
    await sb.from("catalog_assets").insert({
      track_id: track.id,
      user_id: user.id,
      asset_type: extracted.audioFormat === "wav" ? "master_wav" : "mp3_preview",
      file_name: cleanName,
      file_url: storagePath,
      file_size_bytes: file.size,
      mime_type: mimeType,
    });
  } catch (assetErr) {
    console.warn("[catana/upload] Non-fatal asset record error:", assetErr);
  }

  // 8. Adjust user's storage quota used in profiles
  const updatedUsed = await adjustUserStorageUsed(sb, user.id, file.size);
  const updatedQuota = {
    ...quota,
    usedBytes: updatedUsed,
    remainingBytes: Math.max(0, quota.limitBytes - updatedUsed),
  };

  return NextResponse.json(
    {
      success: true,
      track,
      storage: updatedQuota,
      metadata: extracted,
      aiEvaluation,
    },
    { status: 201 }
  );
}
