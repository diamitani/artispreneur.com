import {qaSessionMessageLimit} from "./qa-allowance";
/** Free-plan message counter storage (migration 031). Server-only. */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getTier } from "@/lib/entitlements";
import { messageLimitFor, usageFrom, type ChatUsage } from "./usage";

export type MessageReservation =
  | { ok: true; used: number; day: string }
  | { ok: false; reason: "limit"; used: number }
  | { ok: false; reason: "store_error" };

export async function reserveChatMessage(sb: SupabaseClient, userId: string, limit: number): Promise<MessageReservation> {
  const { data, error } = await sb.rpc("chat_reserve_message", { p_user_id: userId, p_limit: limit });
  const row = Array.isArray(data) ? data[0] : data;
  if (error || !row || typeof row.allowed !== "boolean") return { ok: false, reason: "store_error" };
  const used = Number(row.used_count) || 0;
  return row.allowed ? { ok: true, used, day: String(row.usage_day) } : { ok: false, reason: "limit", used };
}

/** The request failed: give the message back. Best effort; never throws. */
export async function refundChatMessage(sb: SupabaseClient, userId: string, day: string): Promise<void> {
  try {
    await sb.rpc("chat_refund_message", { p_user_id: userId, p_day: day });
  } catch {
    /* the count stays one high until midnight; never block the reply */
  }
}

/** Today's usage for the composer. Null when it can't be read (UI then shows nothing). */
export async function getChatUsage(sb: SupabaseClient, userId: string, now = new Date()): Promise<ChatUsage | null> {
  const limit = qaSessionMessageLimit(userId, messageLimitFor(await getTier(sb, userId)), now);
  if (!limit) return { limited: false, limit: 0, used: 0, remaining: 0, resetsAt: usageFrom(1, 0, now).resetsAt };
  const { data, error } = await sb.from("chat_message_usage").select("used")
    .eq("user_id", userId).eq("usage_date", now.toISOString().slice(0, 10)).maybeSingle();
  if (error) return null;
  return usageFrom(limit, Number((data as { used?: number } | null)?.used) || 0, now);
}
