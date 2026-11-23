import {catalogScopeError} from "./workspace-safety";
import crypto from "crypto";
import {digestTrackId} from "./read-digest";
import { SupabaseClient } from "@supabase/supabase-js";
import { extractCatalogMetadata, toParsedAudioMetadata } from "./metadata-pipeline";
import { evaluateCatanaTrack, CatanaTrackEvaluationResult } from "./typesafe";
import {
  ensureAudioBucket,
  getUserStorageQuota,
  adjustUserStorageUsed,
  ALLOWED_AUDIO_MIMES,
} from "./storage";
import { dispatchCatalogueWebhook } from "./webhook";
import { safeRemoteFetch, type SafeRemoteResponse } from "./safe-remote-fetch";

export interface CatalogueIngestInput {
  file_url: string;
  source_label?: string;
  catalogue_id?: string;
  song_context?: {
    recording_title?: string;
    primary_artist?: string;
    release_date?: string;
    isrc?: string;
    upc?: string;
    genre?: string;
    style?: string;
    features?: string[];
    producers?: string[];
    writers?: string[];
    credits?: string;
  };
  destination?: {
    database?: boolean;
    spreadsheet_id?: string;
    webhook_url?: string;
  };
  options?: {
    extract_audio_analysis?: boolean;
    create_download_link?: boolean;
    dry_run?: boolean;
  };
}

export interface CatalogueIngestResult {
  job_id: string;
  status: "completed" | "needs_review" | "failed";
  asset: {
    asset_id?: string;
    sha256: string;
    mime_type: string;
    file_size_bytes: number;
    duration_ms: number;
    sample_rate_hz: number;
    bit_depth: number;
    channels: number;
    download_url?: string;
  };
  extracted_metadata: Record<
    string,
    {
      value: unknown;
      source_type: string;
      confidence: number;
      verification_status: string;
    }
  >;
  track?: Record<string, unknown>;
  ai_evaluation?: CatanaTrackEvaluationResult;
  catalogue_match?: {
    match_status: "matched" | "created_new" | "needs_review";
    track_id?: string;
    confidence: number;
  };
  data_quality_issues: Array<{
    code: string;
    severity: "info" | "warning" | "error";
    message: string;
    field: string;
  }>;
}

/**
 * Basic SSRF check ensuring the target is a public HTTP/HTTPS URL
 */
function isSafePublicUrl(urlString: string): boolean {
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      /^10\./.test(host) ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function safeFileName(name: string): string {
  return (
    name
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 100) || "audio-master"
  );
}

/**
 * Ingest audio or media file from a URL, extract technical properties,
 * perform TypeSafe AI audit, store in vault, and update database & webhooks.
 */
/** The caller supplied something we cannot ingest (bad URL, too large, unreachable file). */
export class IngestInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IngestInputError";
  }
}

/** A byte match reuses the saved record. New context never rewrites artist metadata. */
function duplicateIngestResult(jobId: string, track: Record<string, any>, sha256: string, mimeType: string): CatalogueIngestResult {
  const metadata = track.metadata ?? {};
  const field = (value: unknown) => ({value: value ?? null, source_type: "saved_record", confidence: 0, verification_status: "unverified"});
  return {
    job_id: jobId, status: "needs_review", track,
    asset: {sha256, mime_type: mimeType, file_size_bytes: Number(track.audio_file_size) || 0,
      duration_ms: (Number(track.duration_seconds) || 0) * 1000,
      sample_rate_hz: metadata.sample_rate ?? 0, bit_depth: metadata.bit_depth ?? 0, channels: metadata.channels ?? 0,
      download_url: `/api/catalog/audio/${track.id}?stream=1`},
    extracted_metadata: {title: field(track.title), artist: field(metadata.artist), bpm: field(track.bpm), musical_key: field(track.musical_key), isrc: field(track.isrc)},
    catalogue_match: {match_status: "matched", track_id: String(track.id), confidence: 1},
    data_quality_issues: [{code: "IDENTICAL_AUDIO", severity: "info", field: "sha256", message: "Identical full-file SHA-256 already registered. Existing metadata was not changed. Byte identity does not verify ownership."}],
  };
}

export async function ingestCatalogueFileByUrl(
  sb: SupabaseClient,
  userId: string,
  input: CatalogueIngestInput
): Promise<CatalogueIngestResult> {
  const jobId = `job_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
  const dataQualityIssues: CatalogueIngestResult["data_quality_issues"] = [];

  if (!isSafePublicUrl(input.file_url)) {
    throw new IngestInputError("Invalid or blocked source URL. Only public HTTPS file URLs are allowed.");
  }

  // 1. Download through the DNS-pinned fetcher: re-checks every redirect hop
  // against private/metadata IPs and enforces the size cap while streaming,
  // so a missing or lying Content-Length can't exhaust memory.
  const MAX_INGEST_BYTES = 100 * 1024 * 1024;
  let response: SafeRemoteResponse;
  try {
    response = await safeRemoteFetch(input.file_url, {
      headers: { "User-Agent": "Artispreneur-Catana/1.0" },
      maxBytes: MAX_INGEST_BYTES,
      maxRedirects: 3,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Remote response too large") {
      throw new IngestInputError("File exceeds maximum allowed ingest size of 100 MB.");
    }
    throw new IngestInputError("Invalid or blocked source URL. Only public HTTPS file URLs are allowed.");
  }

  if (response.status !== 200) {
    throw new IngestInputError(`Failed to fetch source file (HTTP ${response.status}).`);
  }

  const contentType = response.headers["content-type"];
  let mimeType =
    (Array.isArray(contentType) ? contentType[0] : contentType)?.split(";")[0]?.trim() || "audio/mpeg";
  const buffer = response.body;

  const declaredSize = response.headers["content-length"];
  if (declaredSize !== undefined && (!/^\d+$/.test(String(declaredSize)) || Number(declaredSize) !== buffer.length)) {
    throw new IngestInputError("Incomplete source file response. Nothing registered.");
  }
  if (buffer.length === 0) {
    throw new Error("Downloaded file buffer is empty (0 bytes).");
  }

  // 2. Hash & MIME detection
  const scopeError = await catalogScopeError(sb,userId);
  if (scopeError) throw new IngestInputError(scopeError.error);
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  const urlParts = input.file_url.split("/");
  const rawFileName = decodeURIComponent(urlParts[urlParts.length - 1].split("?")[0] || "track.mp3");

  // 3. Extract Audio Metadata
  const extraction = await extractCatalogMetadata(buffer, { fileName: rawFileName, mimeType, sizeBytes: buffer.length });
  if (!extraction.container) {
    throw new IngestInputError("This URL did not return supported audio. Use the master audio file, not a streaming-service page or metadata link.");
  }
  const canonicalId = digestTrackId(userId, sha256);
  const {data: existing, error: lookupError} = await sb.from("catalog_tracks").select("*").eq("user_id", userId).eq("id", canonicalId).maybeSingle();
  if (lookupError) throw new Error("Could not check for an existing upload. Nothing registered.");
  if (existing) return duplicateIngestResult(jobId, existing, sha256, mimeType);
  // Check user storage quota
  const quota = await getUserStorageQuota(sb, userId);
  if (quota.usedBytes + buffer.length > quota.limitBytes) {
    throw new Error(
      `Storage quota exceeded for ${quota.tier} tier (${quota.formattedLimit}). File size is ${(buffer.length / (1024 * 1024)).toFixed(1)} MB.`
    );
  }

  const extracted = toParsedAudioMetadata(extraction, rawFileName, buffer.length);
  const title = input.song_context?.recording_title || extracted.title || rawFileName.replace(/\.[^/.]+$/, "");
  const artist = input.song_context?.primary_artist || extracted.artist || "Unknown";
  const isrc = input.song_context?.isrc || extracted.isrc || null;
  const upc = input.song_context?.upc || extracted.upc || null;

  // 4. Data Quality Checks
  if (!isrc) {
    dataQualityIssues.push({
      code: "MISSING_ISRC",
      severity: "warning",
      message: "Track lacks an ISRC code. Assign an ISRC before streaming distribution.",
      field: "isrc",
    });
  }

  if (!upc) {
    dataQualityIssues.push({
      code: "MISSING_UPC",
      severity: "info",
      message: "No release-level UPC/EAN assigned.",
      field: "upc",
    });
  }

  // 5. Calculate Master Catalogue Weighted Completeness Score (from Master Catalogue Template)
  // 20% recording details/source, 15% ISRC, 10% UPC/date, 15% composition splits,
  // 15% pub 100%, 15% master 100%, 5% asset hash/source, 5% agreements
  let weightedScore = 20; // has title, artist, duration, audio buffer
  if (isrc) weightedScore += 15;
  if (upc && input.song_context?.release_date) weightedScore += 10;
  weightedScore += 5; // source URL & SHA-256 hash verified

  // TypeSafe AI (System One) Evaluation
  const aiEval = await evaluateCatanaTrack({
    title,
    artist,
    isrc,
    hasAudioFile: true,
    audioFormat: extracted.audioFormat,
    bpm: extracted.bpm || null,
    musicalKey: extracted.musicalKey || null,
    genre: input.song_context?.genre || extracted.genre || null,
    splits: [],
    status: "draft",
  });

  // Blend weighted score with Jev System One insights
  const completenessScore = Math.max(weightedScore, aiEval.completenessScorePercent);

  let savedTrackRecord: Record<string, unknown> | undefined;
  let assetId: string | undefined;
  let storagePath: string | undefined;

  // 6. Persistence (unless dry_run requested)
  if (!input.options?.dry_run) {
    const bucketName = await ensureAudioBucket(sb);
    const cleanName = safeFileName(rawFileName);
    storagePath = `${userId}/${Date.now()}-${crypto.randomBytes(6).toString("hex")}-${cleanName}`;

    // Upload to audio storage vault
    const { error: uploadError } = await sb.storage.from(bucketName).upload(storagePath, buffer, {
      contentType: mimeType,
      upsert: false,
    });

    if (uploadError) {
      throw new Error(`Failed to upload to storage vault: ${uploadError.message}`);
    }

    // Insert track into catalog_tracks
    const { data: trackData, error: insertError } = await sb
      .from("catalog_tracks")
      .insert({
        id: canonicalId,
        user_id: userId,
        title,
        isrc,
        status: "draft",
        duration_seconds: extracted.durationSeconds || null,
        bpm: extracted.bpm || null,
        musical_key: extracted.musicalKey || null,
        primary_genre: input.song_context?.genre || extracted.genre || null,
        sub_genres: [],
        audio_file_url: storagePath,
        audio_file_size: buffer.length,
        audio_format: extracted.audioFormat,
        completeness_score: completenessScore,
        sync_ready: false,
        copyright_alert: null,
        metadata: {
          artist,
          rights: {status: "unverified"},
          features: input.song_context?.features || extracted.features || [],
          producers: input.song_context?.producers || extracted.producers || [],
          writers: input.song_context?.writers || extracted.writers || [],
          credits: input.song_context?.credits || "",
          release_date: input.song_context?.release_date || null,
          upc,
          style: input.song_context?.style || extracted.style || null,
          sample_rate: extracted.sampleRate,
          bit_depth: extracted.bitDepth,
          channels: extracted.channels,
          source_file_url: input.file_url,
          source_hash: sha256,
          hash_scope: "full-file-sha256",
          storage_bucket: bucketName,
          storage_path: storagePath,
          mime_type: mimeType,
          ai_evaluation: {
            completeness_tier: aiEval.completenessTier,
            sync_suitability: aiEval.syncSuitability,
            pro_opportunity_probability: aiEval.proClaimingOpportunityProbability,
            has_pro_opportunity: aiEval.hasProOpportunity,
            recommendations: aiEval.recommendations,
            is_mock: aiEval.isMock,
          },
        },
      })
      .select()
      .single();

    if (insertError) {
      await sb.storage.from(bucketName).remove([storagePath]);
      if (insertError.code === "23505") {
        const {data: winner} = await sb.from("catalog_tracks").select("*").eq("user_id", userId).eq("id", canonicalId).maybeSingle();
        if (winner) return duplicateIngestResult(jobId, winner, sha256, mimeType);
      }
      throw new Error(`Failed to insert track into catalogue database: ${insertError.message}`);
    }

    savedTrackRecord = trackData;

    // Insert asset record into catalog_assets
    try {
      const { data: assetData } = await sb
        .from("catalog_assets")
        .insert({
          track_id: trackData.id,
          user_id: userId,
          asset_type: extracted.audioFormat === "wav" ? "master_wav" : "mp3_preview",
          file_name: cleanName,
          file_url: storagePath,
          file_size_bytes: buffer.length,
          mime_type: mimeType,
        })
        .select("id")
        .single();

      if (assetData) assetId = assetData.id;
    } catch {
      // Non-fatal
    }

    // Adjust user storage used
    await adjustUserStorageUsed(sb, userId, buffer.length);

    // 7. Dispatch Webhook if destination configured
    if (input.destination?.webhook_url) {
      try {
        await dispatchCatalogueWebhook({
          url: input.destination.webhook_url,
          eventType: "catalogue.track.ingested",
          idempotencyKey: `ingest:${trackData.id}:${sha256.slice(0, 10)}`,
          data: {
            track_id: trackData.id,
            title,
            artist,
            isrc,
            bpm: extracted.bpm,
            musical_key: extracted.musicalKey,
            sample_rate: extracted.sampleRate,
            duration_seconds: extracted.durationSeconds,
            sha256,
            completeness_score: aiEval.completenessScorePercent,
          },
        });
      } catch (whErr) {
        console.warn("[catana/ingest] Webhook dispatch error:", whErr);
      }
    }
  }

  return {
    job_id: jobId,
    status: dataQualityIssues.length > 0 ? "needs_review" : "completed",
    asset: {
      asset_id: assetId,
      sha256,
      mime_type: mimeType,
      file_size_bytes: buffer.length,
      duration_ms: (extracted.durationSeconds || 0) * 1000,
      sample_rate_hz: extracted.sampleRate ?? 0,
      bit_depth: extracted.bitDepth ?? 0,
      channels: extracted.channels ?? 0,
      download_url: savedTrackRecord?.id
        ? `/api/catalog/audio/${savedTrackRecord.id}?stream=1`
        : undefined,
    },
    extracted_metadata: {
      title: {
        value: title,
        source_type: "embedded_or_context",
        confidence: 0.95,
        verification_status: "unverified",
      },
      artist: {
        value: artist,
        source_type: "embedded_or_context",
        confidence: 0.95,
        verification_status: "unverified",
      },
      bpm: {
        value: extracted.bpm || null,
        source_type: extraction.fields.bpm?.source ?? "missing",
        confidence: extraction.fields.bpm ? extraction.fields.bpm.confidence ?? 0.95 : 0,
        verification_status: extraction.fields.bpm ? "unverified" : "not_applicable",
      },
      musical_key: {
        value: extracted.musicalKey || null,
        source_type: extraction.fields.musicalKey?.source ?? "missing",
        confidence: extraction.fields.musicalKey ? extraction.fields.musicalKey.confidence ?? 0.95 : 0,
        verification_status: extraction.fields.musicalKey ? "unverified" : "not_applicable",
      },
      frequency: {
        value: extracted.sampleRate ?? null,
        source_type: extraction.fields.sampleRate ? "container" : "missing",
        confidence: extraction.fields.sampleRate ? 1.0 : 0,
        verification_status: extraction.fields.sampleRate ? "verified" : "not_applicable",
      },
      isrc: {
        value: isrc,
        source_type: "id3_or_context",
        confidence: isrc ? 0.99 : 0.0,
        verification_status: isrc ? "unverified" : "not_applicable",
      },
    },
    track: savedTrackRecord,
    ai_evaluation: aiEval,
    catalogue_match: {
      match_status: savedTrackRecord ? "created_new" : "needs_review",
      track_id: savedTrackRecord?.id as string | undefined,
      confidence: 1.0,
    },
    data_quality_issues: dataQualityIssues,
  };
}
