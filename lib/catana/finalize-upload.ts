/**
 * Registers an audio master that is already in storage: parses its header,
 * runs the TypeSafe AI evaluation, writes catalog_tracks + catalog_assets and
 * updates the user's storage usage. Shared by the direct-upload "complete" route
 * and the legacy multipart upload route.
 */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { extractAudioMetadata } from "@/lib/catana/audio-parser";
import { evaluateCatanaTrack } from "@/lib/catana/typesafe";
import { adjustUserStorageUsed, type StorageQuotaInfo } from "@/lib/catana/storage";
import { safeUploadFileName } from "@/lib/catana/upload-flow";

export interface FinalizeUploadInput {
  sb: SupabaseClient;
  userId: string;
  bucketName: string;
  storagePath: string;
  fileName: string;
  mimeType: string;
  /** Full size of the stored object in bytes. */
  sizeBytes: number;
  /** First bytes of the file, enough for ID3 tags and WAV headers. */
  head: Buffer;
  title?: string;
  artist?: string;
  isrc?: string;
  status: "draft" | "unreleased" | "released";
  quota: StorageQuotaInfo;
}

export type FinalizeUploadResult =
  | {
      ok: true;
      track: Record<string, unknown>;
      storage: StorageQuotaInfo;
      metadata: ReturnType<typeof extractAudioMetadata>;
      aiEvaluation: Awaited<ReturnType<typeof evaluateCatanaTrack>>;
    }
  | { ok: false; status: number; error: string };

const TRACK_COLUMNS =
  "id,user_id,title,isrc,status,duration_seconds,bpm,musical_key,primary_genre,sub_genres,audio_file_url,audio_file_size,audio_format,completeness_score,sync_ready,copyright_alert,metadata,created_at";

export async function finalizeCatalogUpload(input: FinalizeUploadInput): Promise<FinalizeUploadResult> {
  const { sb, userId, bucketName, storagePath, fileName, mimeType, sizeBytes, head, quota } = input;

  const extracted = extractAudioMetadata(head, fileName, mimeType);
  // Only WAV headers carry a real duration; for everything else estimate from the
  // full file size (the head buffer alone would badly under-count).
  if (extracted.audioFormat !== "wav") {
    extracted.durationSeconds = Math.max(30, Math.round(sizeBytes / ((128 * 1024) / 8)));
  }
  extracted.fileSizeBytes = sizeBytes;

  const title = input.title || extracted.title || fileName.replace(/\.[^/.]+$/, "");
  const artist = input.artist || extracted.artist || "Independent Artist";
  const isrc = input.isrc || extracted.isrc || null;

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
    status: input.status,
  });

  const { data: track, error: insertError } = await sb
    .from("catalog_tracks")
    .insert({
      user_id: userId,
      title,
      isrc,
      status: input.status,
      duration_seconds: extracted.durationSeconds || null,
      bpm: extracted.bpm || null,
      musical_key: extracted.musicalKey || null,
      primary_genre: aiEvaluation.primaryGenre || extracted.genre || "Hip-Hop / Rap",
      sub_genres: extracted.album ? [extracted.album] : [],
      audio_file_url: storagePath,
      audio_file_size: sizeBytes,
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
    .select(TRACK_COLUMNS)
    .single();

  if (insertError || !track) {
    console.error("[catana/upload] DB insert error:", insertError);
    await sb.storage.from(bucketName).remove([storagePath]);
    return {
      ok: false,
      status: 502,
      error: `Failed to record track in catalog: ${insertError?.message ?? "unknown error"}`,
    };
  }

  try {
    await sb.from("catalog_assets").insert({
      track_id: (track as { id: string }).id,
      user_id: userId,
      asset_type: extracted.audioFormat === "wav" ? "master_wav" : "mp3_preview",
      file_name: safeUploadFileName(fileName),
      file_url: storagePath,
      file_size_bytes: sizeBytes,
      mime_type: mimeType,
    });
  } catch (assetErr) {
    console.warn("[catana/upload] Non-fatal asset record error:", assetErr);
  }

  const updatedUsed = await adjustUserStorageUsed(sb, userId, sizeBytes);
  const storage: StorageQuotaInfo = {
    ...quota,
    usedBytes: updatedUsed,
    remainingBytes: Math.max(0, quota.limitBytes - updatedUsed),
  };

  return { ok: true, track: track as Record<string, unknown>, storage, metadata: extracted, aiEvaluation };
}
