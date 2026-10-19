import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import { checkAndReserveBudget, settleTokenUsage } from "@/lib/budgets";
import { creditsEnabled, reserveRunCredits } from "@/lib/credits/server";
import { aiAllowance } from "./entitlement";

export type PaidAiReservation = {
  allowed: boolean;
  storeError: boolean;
  needsKey: boolean;
  reservationId?: string;
  /** Set when the run is paid from the credit wallet (ARTISPRENEUR_CREDITS_ENABLED). */
  credits?: { reserved: number; balance: number };
  /** Why credits were refused, so the UI can offer the right fix. */
  creditReason?: "insufficient_credits" | "free_pool_exhausted";
};

export async function reservePaidAi(userId: string, tokens: number, opts: { minLimit?: number } = {}): Promise<PaidAiReservation> {
  if (creditsEnabled()) {
    const r = await reserveRunCredits(userId);
    if (r.allowed) {
      return { allowed: true, storeError: false, needsKey: false, reservationId: r.reservationId,
        credits: { reserved: r.reserved, balance: r.balance } };
    }
    if (r.reason === "store_error") return { allowed: false, storeError: true, needsKey: false };
    return { allowed: false, storeError: false, needsKey: false, creditReason: r.reason };
  }
  if (process.env.ARTISPRENEUR_BYOK_ENABLED !== "true") { const result = await checkAndReserveBudget(userId, tokens, opts); return { ...result, storeError: Boolean(result.storeError), needsKey: false }; }
  try {
    const cap = await aiAllowance(userId);
    if (!cap) return { allowed: false, storeError: false, needsKey: true };
    const { data, error } = await createServiceClient().rpc("ai_reserve_tokens", { p_user_id: userId, p_tokens: tokens, p_cap: cap });
    if (error) throw new Error();
    return { allowed: data === true, storeError: false, needsKey: false };
  } catch { return { allowed: false, storeError: true, needsKey: false }; }
}

export async function settlePaidAi(userId: string, reserved: number, actual: number, reservationId?: string) {
  if (process.env.ARTISPRENEUR_BYOK_ENABLED !== "true") return settleTokenUsage(userId,reserved,actual,reservationId);
  const { error } = await createServiceClient().rpc("ai_settle_tokens", {
    p_user_id: userId, p_delta: Math.round(actual)-reserved,
  });
  // On failure the conservative reservation remains, never refund by guessing.
  if (error) throw new Error("ai_budget_settlement_unavailable");
}
