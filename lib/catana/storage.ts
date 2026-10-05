/**
 * Catana Storage & Free-Tier Quota Manager
 *
 * Implements account-based storage management:
 * - Free tier: 5.0 GB default master audio storage
 * - All-access tier: 50.0 GB
 * - Label tier: 250.0 GB
 *
 * Enforces pre-upload quota checks, updates usage in profiles, and manages
 * Supabase Storage buckets.
 */

import { SupabaseClient } from "@supabase/supabase-js";
import { Tier } from "@/lib/tiers";

export const CATALOG_AUDIO_BUCKET = "catalog-audio";

export const DEFAULT_STORAGE_LIMITS: Record<Tier, number> = {
  free: 5 * 1024 * 1024 * 1024, // 5 GB default
  all_access: 50 * 1024 * 1024 * 1024, // 50 GB
  label: 250 * 1024 * 1024 * 1024, // 250 GB
};

export const ALLOWED_AUDIO_MIMES = [
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/flac",
  "audio/x-flac",
  "audio/aiff",
  "audio/x-aiff",
  "audio/aac",
  "audio/ogg",
  "audio/mp4",
  "audio/x-m4a",
  "application/octet-stream", // some browsers send octet-stream for .wav
];

export interface StorageQuotaInfo {
  tier: Tier;
  usedBytes: number;
  limitBytes: number;
  remainingBytes: number;
  percentUsed: number;
  formattedUsed: string;
  formattedLimit: string;
  formattedRemaining: string;
  isOverLimit: boolean;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 MB";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const num = parseFloat((bytes / Math.pow(k, i)).toFixed(2));
  return `${num} ${sizes[i]}`;
}

/**
 * Retrieves the storage quota and usage for a given user.
 */
export async function getUserStorageQuota(
  sb: SupabaseClient,
  userId: string
): Promise<StorageQuotaInfo> {
  let tier: Tier = "free";
  let usedBytes = 0;
  let limitBytes = DEFAULT_STORAGE_LIMITS.free;

  try {
    const { data: profile } = await sb
      .from("profiles")
      .select("tier, storage_used_bytes, storage_limit_bytes")
      .eq("user_id", userId)
      .maybeSingle();

    if (profile) {
      if (profile.tier === "all_access" || profile.tier === "label") {
        tier = profile.tier as Tier;
      }
      limitBytes = Number(profile.storage_limit_bytes) || DEFAULT_STORAGE_LIMITS[tier];
      usedBytes = Number(profile.storage_used_bytes) || 0;
    }
  } catch {
    // If profile read fails, fallback to defaults
  }

  // If storage_used_bytes was 0, double check catalog_tracks sum
  if (usedBytes === 0) {
    try {
      const { data: tracks } = await sb
        .from("catalog_tracks")
        .select("audio_file_size")
        .eq("user_id", userId);

      if (tracks && tracks.length > 0) {
        usedBytes = tracks.reduce((acc, t) => acc + (Number(t.audio_file_size) || 0), 0);
      }
    } catch {
      // Safe fallback
    }
  }

  const remainingBytes = Math.max(0, limitBytes - usedBytes);
  const percentUsed = Math.min(100, Math.round((usedBytes / limitBytes) * 100));

  return {
    tier,
    usedBytes,
    limitBytes,
    remainingBytes,
    percentUsed,
    formattedUsed: formatBytes(usedBytes),
    formattedLimit: formatBytes(limitBytes),
    formattedRemaining: formatBytes(remainingBytes),
    isOverLimit: usedBytes >= limitBytes,
  };
}

/** Thrown when no usable audio storage bucket exists and none could be created. */
export class AudioStorageUnavailableError extends Error {
  constructor(message = "Audio storage is not set up yet. Please try again shortly.") {
    super(message);
    this.name = "AudioStorageUnavailableError";
  }
}

/**
 * Ensures the audio bucket exists on Supabase and returns its name.
 *
 * Tries the intended limits first, then a plain private bucket (a project-level
 * file-size cap can reject custom limits). Failures are logged, never swallowed,
 * and the function throws instead of returning a bucket that does not exist.
 */
export async function ensureAudioBucket(sb: SupabaseClient): Promise<string> {
  const exists = async (id: string): Promise<boolean> => {
    try {
      const { data, error } = await sb.storage.getBucket(id);
      return !error && !!data;
    } catch {
      return false;
    }
  };

  if (await exists(CATALOG_AUDIO_BUCKET)) return CATALOG_AUDIO_BUCKET;

  const attempts = [
    { public: false, fileSizeLimit: 157286400, allowedMimeTypes: ALLOWED_AUDIO_MIMES }, // 150 MB
    { public: false },
  ];
  for (const options of attempts) {
    try {
      const { error } = await sb.storage.createBucket(CATALOG_AUDIO_BUCKET, options);
      if (!error || /already exists/i.test(error.message)) return CATALOG_AUDIO_BUCKET;
      console.error("[catana/storage] createBucket failed:", error.message);
    } catch (err) {
      console.error("[catana/storage] createBucket threw:", err);
    }
  }

  // Last resort: the shared artist-assets bucket, only if it really exists.
  if (await exists("artist-assets")) return "artist-assets";

  throw new AudioStorageUnavailableError();
}

/**
 * Updates the user's stored bytes count in profiles.
 */
export async function adjustUserStorageUsed(
  sb: SupabaseClient,
  userId: string,
  deltaBytes: number
): Promise<number> {
  try {
    const quota = await getUserStorageQuota(sb, userId);
    const newUsed = Math.max(0, quota.usedBytes + deltaBytes);

    await sb
      .from("profiles")
      .update({ storage_used_bytes: newUsed })
      .eq("user_id", userId);

    return newUsed;
  } catch (err) {
    console.warn("[catana/storage] Failed to adjust storage_used_bytes:", err);
    return 0;
  }
}
