import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildLibrary, type DeskItemRow, type EpkRow, type LibraryItem } from "./map";

/**
 * Everything the artist has saved, newest first. Every query is filtered by
 * the caller's user id; bodies and raw packages are never selected.
 * A missing or unmigrated table yields an empty source, never an error page.
 */
export async function listLibrary(sb: SupabaseClient, userId: string, limit = 200): Promise<LibraryItem[]> {
  const [items, epks, desks] = await Promise.all([
    sb.from("desk_items").select("id, desk_id, type, title, status, updated_at, created_at")
      .eq("user_id", userId).order("updated_at", { ascending: false }).limit(limit),
    sb.from("epk_packages").select("id, created_at, updated_at, package")
      .eq("user_id", userId).order("updated_at", { ascending: false }).limit(50),
    sb.from("desks").select("id, name").eq("user_id", userId),
  ]);
  const deskNames: Record<string, string> = {};
  for (const d of (desks.data ?? []) as { id: string; name: string | null }[]) if (d.name) deskNames[d.id] = d.name;
  return buildLibrary({
    deskItems: (items.error ? [] : items.data ?? []) as DeskItemRow[],
    epks: (epks.error ? [] : epks.data ?? []) as EpkRow[],
    deskNames,
  }).slice(0, limit);
}
