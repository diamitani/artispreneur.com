/**
 * Chat quota facade (spec name) over the production counters.
 *
 * Signed-in artists: the message allowance lives in chat_message_usage with
 * the atomic reserve/refund RPCs from migration 031 (lib/agent/usage-server).
 * The free limit is FREE_DAILY_MESSAGES (20/day) from lib/agent/usage.
 * BYOK messages never touch this quota — they run on the artist's own key
 * and are unlimited.
 *
 * Anonymous visitors: a 3-message trial per hashed IP per day, counted in
 * chat_usage_daily (migration 032). Fails CLOSED when the store is missing:
 * an untracked trial would be an unbounded free-model faucet.
 */
import "server-only";
import { createHash } from "node:crypto";
import { createServiceClient, isSupabaseConfigured } from "./supabase/server";
import { FREE_DAILY_MESSAGES } from "./agent/usage";

export { FREE_DAILY_MESSAGES };
export const ANON_TRIAL_MESSAGES = 3;

/** Non-reversible per-day id for an anonymous visitor (IP + UA + day salt). */
export function anonIdFor(ip: string, ua: string): string {
  const day = new Date().toISOString().slice(0, 10);
  return createHash("sha256").update(`${ip}|${ua}|${day}`).digest("hex").slice(0, 32);
}

export interface AnonTrialState {
  allowed: boolean;
  used: number;
  limit: number;
  /** False when the counter store is unavailable (trial honestly unavailable). */
  storeOk: boolean;
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Reserve one anonymous-trial message. Only answered messages stay counted. */
export async function reserveAnonTrial(anonId: string): Promise<AnonTrialState> {
  if (!isSupabaseConfigured()) return { allowed: false, used: 0, limit: ANON_TRIAL_MESSAGES, storeOk: false };
  try {
    const sb = createServiceClient();
    const date = todayUtc();
    const { data, error } = await sb
      .from("chat_usage_daily")
      .select("messages_used")
      .eq("anon_id", anonId)
      .eq("usage_date", date)
      .maybeSingle();
    if (error) throw error;
    const used = Number(data?.messages_used ?? 0);
    if (used >= ANON_TRIAL_MESSAGES) {
      return { allowed: false, used, limit: ANON_TRIAL_MESSAGES, storeOk: true };
    }
    const { error: upErr } = await sb.from("chat_usage_daily").upsert(
      { anon_id: anonId, usage_date: date, messages_used: used + 1, updated_at: new Date().toISOString() },
      { onConflict: "anon_id,usage_date" },
    );
    if (upErr) throw upErr;
    return { allowed: true, used: used + 1, limit: ANON_TRIAL_MESSAGES, storeOk: true };
  } catch {
    return { allowed: false, used: 0, limit: ANON_TRIAL_MESSAGES, storeOk: false };
  }
}

/** Give an anonymous-trial message back (the request failed). Best effort. */
export async function refundAnonTrial(anonId: string): Promise<void> {
  try {
    const sb = createServiceClient();
    const date = todayUtc();
    const { data } = await sb
      .from("chat_usage_daily")
      .select("messages_used")
      .eq("anon_id", anonId)
      .eq("usage_date", date)
      .maybeSingle();
    if (!data) return;
    await sb
      .from("chat_usage_daily")
      .update({ messages_used: Math.max(0, Number(data.messages_used ?? 0) - 1), updated_at: new Date().toISOString() })
      .eq("anon_id", anonId)
      .eq("usage_date", date);
  } catch {
    /* best effort — the count stays one high until midnight */
  }
}
