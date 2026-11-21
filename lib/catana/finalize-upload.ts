/**
 * Registers an audio master that is already in storage: parses its header,
 * runs the TypeSafe AI evaluation, writes catalog_tracks + catalog_assets and
 * updates the user's storage usage. Shared by the direct-upload "complete" route
 * and the legacy multipart upload route.
 */
import "server-only";
import { digestTrackId } from "./read-digest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ParsedAudioMetadata } from "@/lib/catana/audio-parser";
import { extractCatalogMetadata, toParsedAudioMetadata, type CatalogMetadataResult } from "@/lib/catana/metadata-pipeline";
import { evaluateCatanaTrack } from "@/lib/catana/typesafe";
import { adjustUserStorageUsed, formatBytes, type StorageQuotaInfo } from "@/lib/catana/storage";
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
  /** Server-computed SHA-256 over the complete stored file, never a header hash. */
  sha256: string;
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
      metadata: ParsedAudioMetadata;
      extraction: Pick<CatalogMetadataResult, "missing" | "nextFixes" | "completeness" | "parser" | "warnings" | "analysis">;
      aiEvaluation: Awaited<ReturnType<typeof evaluateCatanaTrack>> | null;
    }
  | { ok: false; status: number; error: string };

const TRACK_COLUMNS =
  "id,user_id,title,isrc,status,duration_seconds,bpm,musical_key,primary_genre,sub_genres,audio_file_url,audio_file_size,audio_format,completeness_score,sync_ready,copyright_alert,metadata,created_at";

export async function finalizeCatalogUpload(input: FinalizeUploadInput): Promise<FinalizeUploadResult> {
  const { sb, userId, bucketName, storagePath, fileName, mimeType, sizeBytes, head, quota } = input;

  // Real values only (music-metadata + filename + PCM analysis); unknown stays empty.
  const extraction = await extractCatalogMetadata(head, { fileName, mimeType, sizeBytes });
  const extracted = toParsedAudioMetadata(extraction, fileName, sizeBytes);

  const canonicalId = input.sha256 && /^[a-f0-9]{64}$/.test(input.sha256) ? digestTrackId(userId, input.sha256) : null;
  if (canonicalId) {
    const {data: existing, error} = await sb.from("catalog_tracks").select(TRACK_COLUMNS).eq("user_id", userId).eq("id", canonicalId).maybeSingle();
    if (error) return {ok:false,status:502,error:"Could not check for an existing upload. Nothing registered."};
    if (existing) {
      if (existing.audio_file_url !== storagePath) await sb.storage.from(bucketName).remove([storagePath]);
      return {ok:true,track:existing,storage:quota,metadata:extracted,extraction:{...extraction,warnings:[...extraction.warnings,"Identical full-file SHA-256 already registered. Existing metadata was not changed."]},aiEvaluation:null};
    }
  }

  if (quota.usedBytes + sizeBytes > quota.limitBytes) {
    await sb.storage.from(bucketName).remove([storagePath]);
    return {ok:false,status:413,error:"Storage quota exceeded. Remove an unneeded track or upgrade before uploading new audio."};
  }

  const title = input.title || extracted.title || fileName.replace(/\.[^/.]+$/, "");
  const artist = input.artist || extracted.artist || "Unknown";
  const isrc = input.isrc || extracted.isrc || null;
  // Preserve the provenance of form overrides, rather than attributing an
  // edited title to a filename or still marking a supplied artist as missing.
  const sources = Object.fromEntries(Object.entries(extraction.fields).map(([k, v]) => [k, v?.source]));
  if (input.title) sources.title = "artist";
  if (input.artist) sources.artist = "artist";
  if (input.isrc) sources.isrc = "artist";
  const supplied = new Set([input.title ? "title" : "", input.artist ? "artist" : "", input.isrc ? "ISRC" : ""]);
  const missing = extraction.missing.filter(field => !supplied.has(field));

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
      ...(canonicalId ? {id:canonicalId} : {}),
      user_id: userId,
      title,
      isrc,
      status: input.status,
      duration_seconds: extracted.durationSeconds || null,
      bpm: extracted.bpm || null,
      musical_key: extracted.musicalKey || null,
      primary_genre: extracted.genre || null,
      sub_genres: [],
      audio_file_url: storagePath,
      audio_file_size: sizeBytes,
      audio_format: extracted.audioFormat,
      completeness_score: aiEvaluation.completenessScorePercent,
      // Audio and model suggestions do not verify signed rights.
      sync_ready: false,
      copyright_alert: null,
      metadata: {
        artist,
        ...(input.sha256 ? {source_hash:input.sha256,hash_scope:"full-file-sha256"} : {}),
        rights: {status: "unverified"},
        album: extracted.album || null,
        year: extracted.year || null,
        sample_rate: extracted.sampleRate,
        bit_depth: extracted.bitDepth,
        channels: extracted.channels,
        storage_bucket: bucketName,
        storage_path: storagePath,
        mime_type: mimeType,
        extraction: {
          parser: extraction.parser,
          container: extraction.container,
          sources,
          missing,
          analysis: extraction.analysis,
        },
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
    if (canonicalId && insertError?.code === "23505") {
      const {data: winner} = await sb.from("catalog_tracks").select(TRACK_COLUMNS).eq("user_id",userId).eq("id",canonicalId).maybeSingle();
      if (winner) {
        if (winner.audio_file_url !== storagePath) await sb.storage.from(bucketName).remove([storagePath]);
        return {ok:true,track:winner,storage:quota,metadata:extracted,extraction:{missing:[],nextFixes:[],completeness:extraction.completeness,parser:extraction.parser,warnings:["Concurrent identical upload already registered."],analysis:extraction.analysis},aiEvaluation};
      }
    }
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
    formattedUsed: formatBytes(updatedUsed),
    formattedRemaining: formatBytes(Math.max(0, quota.limitBytes - updatedUsed)),
    percentUsed: Math.min(100, Math.round((updatedUsed / quota.limitBytes) * 100)),
    isOverLimit: updatedUsed >= quota.limitBytes,
  };

  return {
    ok: true,
    track: track as Record<string, unknown>,
    storage,
    metadata: extracted,
    extraction: {
      missing,
      nextFixes: extraction.nextFixes.filter((_, i) => !supplied.has(extraction.missing[i])),
      completeness: extraction.completeness,
      parser: extraction.parser,
      warnings: extraction.warnings,
      analysis: extraction.analysis,
    },
    aiEvaluation,
  };
}
