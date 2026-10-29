/**
 * Catana Storage & Free-Tier Quota Manager
 *
 * Implements account-based storage management:
 * - Free tier: 5.0 GB default master audio storage
 * - All-access tier: 50.0 GB
 * - Pro tier: 200.0 GB (derived below: 4x All-Access, matching Pro's 20x
 *   token capacity vs 5x on All-Access, and below Label's 250 GB so the
 *   tier order free < all_access < pro < label is preserved)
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
  // Pro: 50 GB x (20x / 5x) = 200 GB. Same 4x derivation as the Pro monthly
  // credit grant in lib/credits/pricing.ts. Deliberately below Label's
  // 250 GB: scaling by price (10x) would put Pro above Label and break
  // the tier order, so the token-capacity ratio is the derivation used.
  pro: 200 * 1024 * 1024 * 1024, // 200 GB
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
 * Bytes the user really stores: every track's master plus extra assets (contracts,
 * artwork, stems). Assets that point at a track's master file are the same bytes, so
 * they are not counted twice. Returns null if the rows could not be read.
 */
export async function computeStorageUsedBytes(sb: SupabaseClient, userId: string): Promise<number | null> {
  try {
    const [tracks, assets] = await Promise.all([
      sb.from("catalog_tracks").select("audio_file_url, audio_file_size").eq("user_id", userId).limit(10000),
      sb.from("catalog_assets").select("file_url, file_size_bytes").eq("user_id", userId).limit(10000),
    ]);
    if (tracks.error || assets.error) return null;

    const masterPaths = new Set<string>();
    let total = 0;
    for (const t of tracks.data ?? []) {
      total += Number(t.audio_file_size) || 0;
      if (t.audio_file_url) masterPaths.add(String(t.audio_file_url));
    }
    for (const a of assets.data ?? []) {
      if (a.file_url && masterPaths.has(String(a.file_url))) continue;
      total += Number(a.file_size_bytes) || 0;
    }
    return total;
  } catch {
    return null;
  }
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
      if (profile.tier === "all_access" || profile.tier === "pro" || profile.tier === "label") {
        tier = profile.tier as Tier;
      }
      limitBytes = Number(profile.storage_limit_bytes) || DEFAULT_STORAGE_LIMITS[tier];
      usedBytes = Number(profile.storage_used_bytes) || 0;
    }
  } catch {
    // If profile read fails, fallback to defaults
  }

  // The stored counter is only a cache. The real rows are the source of truth, so a
  // counter that drifted (double count, failed delete, manual edit) heals itself here.
  const actual = await computeStorageUsedBytes(sb, userId);
  if (actual !== null) usedBytes = actual;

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
 * Refreshes the user's stored usage counter from the real rows and returns it.
 * Call after any insert or delete of a track or asset. `deltaBytes` is kept for
 * call-site compatibility but ignored: adding to a counter is what caused drift
 * (the new row already exists when this runs, so a delta counted it twice).
 */
export async function adjustUserStorageUsed(
  sb: SupabaseClient,
  userId: string,
  _deltaBytes?: number
): Promise<number> {
  try {
    const actual = await computeStorageUsedBytes(sb, userId);
    if (actual === null) return (await getUserStorageQuota(sb, userId)).usedBytes;

    await sb.from("profiles").update({ storage_used_bytes: actual }).eq("user_id", userId);
    return actual;
  } catch (err) {
    console.warn("[catana/storage] Failed to refresh storage_used_bytes:", err);
    return 0;
  }
}
