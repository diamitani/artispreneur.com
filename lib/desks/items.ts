import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isUuid } from "./server";

export interface OwnedItem {
  id: string;
  desk_id: string;
  type: string;
  title: string;
  body: string;
  payload: Record<string, unknown> | null;
}

/** Load one Library item, scoped to its desk and owner. */
export async function getOwnedItem(sb: SupabaseClient, userId: string, deskId: string, itemId: string) {
  if (!isUuid(deskId) || !isUuid(itemId)) return { data: null, error: null };
  return sb
    .from("desk_items")
    .select("id, desk_id, type, title, body, payload")
    .eq("id", itemId)
    .eq("desk_id", deskId)
    .eq("user_id", userId)
    .maybeSingle<OwnedItem>();
}

export async function mergePayload(
  sb: SupabaseClient,
  userId: string,
  item: OwnedItem,
  patch: Record<string, unknown>,
) {
  const payload = { ...(item.payload ?? {}), ...patch };
  await sb.from("desk_items").update({ payload }).eq("id", item.id).eq("user_id", userId);
  return payload;
}
