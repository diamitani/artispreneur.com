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
import { STORAGE_TIER_LIMITS, accountStorageLimit, addonStatusIsActive, formatBytes as formatStorageBytes } from "@/lib/storage/plans";

export const CATALOG_AUDIO_BUCKET = "catalog-audio";

/** Included storage per plan. Lives in lib/storage/plans.ts (one config for every surface). */
export const DEFAULT_STORAGE_LIMITS: Record<Tier, number> = STORAGE_TIER_LIMITS;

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
  "audio/opus",
  "application/octet-stream", // some browsers send octet-stream for .wav
  // Music videos: the deep scan analyses their soundtrack.
  "video/mp4",
  "video/quicktime",
  "video/x-m4v",
  "video/webm",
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
  /** Storage bought as add-ons, already included in limitBytes. */
  addonBytes?: number;
  /** Where the used bytes are, when the rows could be read. */
  breakdown?: StorageBreakdown;
}

export interface StorageBreakdown {
  catalogBytes: number;
  uploadBytes: number;
  generatedBytes: number;
}

export function formatBytes(bytes: number): string {
  return formatStorageBytes(bytes);
}

/** Sum the bytes column of a table, treating a missing table (migration not applied) as 0. */
async function sumOptional(
  sb: SupabaseClient,
  table: string,
  userId: string,
  columns: string,
  keep: (row: Record<string, unknown>) => boolean = () => true,
): Promise<number> {
  try {
    const { data, error } = await sb.from(table).select(columns).eq("user_id", userId).limit(10000);
    if (error || !data) return 0;
    return (data as unknown as Record<string, unknown>[]).filter(keep).reduce((n, r) => n + (Number(r.bytes) || 0), 0);
  } catch {
    return 0;
  }
}

/**
 * Where the user's bytes are: catalogue masters + assets, files uploaded in
 * chat or on the Files page, and files the agents generated. Assets that
 * point at a track's master file are the same bytes, so they are not counted
 * twice. Returns null if the catalogue rows could not be read.
 */
export async function computeStorageBreakdown(sb: SupabaseClient, userId: string): Promise<StorageBreakdown | null> {
  try {
    const [tracks, assets, uploadBytes, generatedBytes] = await Promise.all([
      sb.from("catalog_tracks").select("audio_file_url, audio_file_size").eq("user_id", userId).limit(10000),
      sb.from("catalog_assets").select("file_url, file_size_bytes").eq("user_id", userId).limit(10000),
      // Rejected uploads were deleted from storage; pending ones aren't verified yet.
      sumOptional(sb, "chat_attachments", userId, "bytes, status", (r) => r.status === "ready"),
      sumOptional(sb, "agent_files", userId, "bytes"),
    ]);
    if (tracks.error || assets.error) return null;

    const masterPaths = new Set<string>();
    let catalogBytes = 0;
    for (const t of tracks.data ?? []) {
      catalogBytes += Number(t.audio_file_size) || 0;
      if (t.audio_file_url) masterPaths.add(String(t.audio_file_url));
    }
    for (const a of assets.data ?? []) {
      if (a.file_url && masterPaths.has(String(a.file_url))) continue;
      catalogBytes += Number(a.file_size_bytes) || 0;
    }
    return { catalogBytes, uploadBytes, generatedBytes };
  } catch {
    return null;
  }
}

/** Total bytes the user really stores (see computeStorageBreakdown). Null if unreadable. */
export async function computeStorageUsedBytes(sb: SupabaseClient, userId: string): Promise<number | null> {
  const b = await computeStorageBreakdown(sb, userId);
  return b ? b.catalogBytes + b.uploadBytes + b.generatedBytes : null;
}

/** Bytes from active storage add-ons (storage_addons, migration 052). Fail closed: 0. */
export async function activeAddonBytes(sb: SupabaseClient, userId: string): Promise<number> {
  try {
    const { data, error } = await sb.from("storage_addons").select("bytes, status").eq("user_id", userId).limit(100);
    if (error || !data) return 0;
    return (data as { bytes: unknown; status: string | null }[])
      .filter((r) => addonStatusIsActive(r.status))
      .reduce((n, r) => n + (Number(r.bytes) || 0), 0);
  } catch {
    return 0;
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
  let overrideBytes: number | null = null;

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
      overrideBytes = Number(profile.storage_limit_bytes) || null;
      usedBytes = Number(profile.storage_used_bytes) || 0;
    }
  } catch {
    // If profile read fails, fallback to defaults
  }

  // The stored counter is only a cache. The real rows are the source of truth, so a
  // counter that drifted (double count, failed delete, manual edit) heals itself here.
  const [breakdown, addonBytes] = await Promise.all([computeStorageBreakdown(sb, userId), activeAddonBytes(sb, userId)]);
  if (breakdown) usedBytes = breakdown.catalogBytes + breakdown.uploadBytes + breakdown.generatedBytes;

  // profiles.storage_limit_bytes defaults to 5 GB on every row, so it only
  // counts when it's larger than the plan (an admin comp). Before this, every
  // paid plan was capped at the free 5 GB.
  const limitBytes = accountStorageLimit({ tier, overrideBytes, addonBytes });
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
    addonBytes,
    ...(breakdown ? { breakdown } : {}),
  };
}

/** Thrown when no usable audio storage bucket exists and none could be created. */
export class AudioStorageUnavailableError extends Error {
  constructor(message = "Audio storage is not set up yet. Please try again shortly.") {
    super(message);
    this.name = "AudioStorageUnavailableError";
  }
}

let mimesSynced = false;

/**
 * Buckets created before video support only allow audio types; widen them
 * once per server process so music videos can be uploaded. Best effort:
 * a failure only means video uploads keep being refused by storage.
 */
async function syncBucketMimes(sb: SupabaseClient): Promise<void> {
  if (mimesSynced) return;
  mimesSynced = true;
  try {
    const { data } = await sb.storage.getBucket(CATALOG_AUDIO_BUCKET);
    const allowed = (data as { allowed_mime_types?: string[] | null } | null)?.allowed_mime_types;
    if (!allowed || ALLOWED_AUDIO_MIMES.every(m => allowed.includes(m))) return;
    const { error } = await sb.storage.updateBucket(CATALOG_AUDIO_BUCKET, {
      public: false,
      fileSizeLimit: 157286400,
      allowedMimeTypes: Array.from(new Set(allowed.concat(ALLOWED_AUDIO_MIMES))),
    });
    if (error) console.warn("[catana/storage] could not widen bucket MIME types:", error.message);
  } catch (err) {
    console.warn("[catana/storage] bucket MIME sync failed:", err instanceof Error ? err.message : err);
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

  if (await exists(CATALOG_AUDIO_BUCKET)) {
    await syncBucketMimes(sb);
    return CATALOG_AUDIO_BUCKET;
  }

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
