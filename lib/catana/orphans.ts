/**
 * Orphan upload cleanup.
 *
 * With direct uploads the browser puts the file in storage first and the server
 * registers it afterwards. If the second step never happens (closed tab, failed
 * registration) the file stays in the vault with no track pointing at it. These
 * files cost storage but never count toward the user's quota, so they are removed
 * once they are clearly abandoned.
 *
 * Safe by construction: only the caller's own folders are listed, only files with
 * no track or asset row are candidates, and only files older than a day are
 * removed, so an upload that is still being registered is never touched.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export const ORPHAN_MIN_AGE_MS = 24 * 60 * 60 * 1000;

interface StoredObject {
  name: string;
  id?: string | null;
  created_at?: string | null;
}

/** Storage paths that a track or asset row points at. Null if the rows could not be read. */
async function registeredPaths(sb: SupabaseClient, userId: string): Promise<Set<string> | null> {
  const [tracks, assets] = await Promise.all([
    sb.from("catalog_tracks").select("audio_file_url").eq("user_id", userId).limit(10000),
    sb.from("catalog_assets").select("file_url").eq("user_id", userId).limit(10000),
  ]);
  if (tracks.error || assets.error) return null;
  const paths = new Set<string>();
  for (const t of tracks.data ?? []) if (t.audio_file_url) paths.add(String(t.audio_file_url));
  for (const a of assets.data ?? []) if (a.file_url) paths.add(String(a.file_url));
  return paths;
}

/**
 * Removes the user's abandoned uploads from the bucket and returns how many were removed.
 * Never throws: cleanup must not get in the way of the upload that triggered it.
 */
export async function removeOrphanUploads(
  sb: SupabaseClient,
  userId: string,
  bucket: string,
  options: { now?: number; minAgeMs?: number; maxRemove?: number } = {}
): Promise<number> {
  const now = options.now ?? Date.now();
  const cutoff = now - (options.minAgeMs ?? ORPHAN_MIN_AGE_MS);
  const maxRemove = options.maxRemove ?? 50;

  try {
    const registered = await registeredPaths(sb, userId);
    if (!registered) return 0; // cannot tell what is registered: remove nothing

    const orphans: string[] = [];
    for (const folder of [userId, `${userId}/assets`]) {
      const { data, error } = await sb.storage
        .from(bucket)
        .list(folder, { limit: 200, sortBy: { column: "created_at", order: "asc" } });
      if (error || !data) continue;

      for (const obj of data as StoredObject[]) {
        if (!obj.id) continue; // a sub-folder, not a file
        const path = `${folder}/${obj.name}`;
        if (registered.has(path)) continue;
        const created = obj.created_at ? Date.parse(obj.created_at) : NaN;
        if (!Number.isFinite(created) || created > cutoff) continue; // unknown or too recent
        orphans.push(path);
        if (orphans.length >= maxRemove) break;
      }
      if (orphans.length >= maxRemove) break;
    }

    if (orphans.length === 0) return 0;
    const { error } = await sb.storage.from(bucket).remove(orphans);
    if (error) {
      console.warn("[catana/orphans] remove failed:", error.message);
      return 0;
    }
    return orphans.length;
  } catch (err) {
    console.warn("[catana/orphans] cleanup skipped:", err);
    return 0;
  }
}
