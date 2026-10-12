import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import { checkAndReserveBudget, settleTokenUsage } from "@/lib/budgets";
import { aiAllowance } from "./entitlement";
export async function reservePaidAi(userId: string, tokens: number) {
  if (process.env.ARTISPRENEUR_BYOK_ENABLED !== "true") { const result = await checkAndReserveBudget(userId, tokens); return { ...result, needsKey: false }; }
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
