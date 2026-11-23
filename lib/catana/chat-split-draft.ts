import {catalogScopeError} from "./workspace-safety";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PublishingSplitEntry, MasterSplitEntry } from "./split-sheets";

/** A draft is saved only after the owner-scoped update returns its row. */
export async function saveCatalogSplitDraft(sb: SupabaseClient, userId: string, trackId: string, publishingSplits: PublishingSplitEntry[], masterSplits: MasterSplitEntry[]) {
  const scopeError = await catalogScopeError(sb,userId);
  if (scopeError) return {saved:false as const,error:scopeError.error};
  try {
    const { data: track, error: readError } = await sb.from("catalog_tracks").select("metadata").eq("id", trackId).eq("user_id", userId).single();
    if (readError || !track) return { saved: false as const, error: "The track could not be loaded from your catalog. No split draft was saved." };
    const metadata = track.metadata && typeof track.metadata === "object" && !Array.isArray(track.metadata) ? track.metadata : {};
    const { data: saved, error: writeError } = await sb.from("catalog_tracks").update({ metadata: { ...metadata, publishing_splits: publishingSplits, master_splits: masterSplits } }).eq("id", trackId).eq("user_id", userId).select("id").single();
    if (writeError || !saved?.id) return { saved: false as const, error: "The catalog did not confirm the split draft update. No save is confirmed." };
    return { saved: true as const, trackId: saved.id as string };
  } catch {
    return { saved: false as const, error: "Catalog storage is unavailable. No split draft save is confirmed." };
  }
}
