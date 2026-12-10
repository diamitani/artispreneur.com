/**
 * Credit wallet (server-only). Wraps the 028 RPCs.
 *
 * Flow for one agent turn:
 *   1. reserveRunCredits()  before the model call. Grants the starter and
 *      monthly plan credits lazily, then reserves 3–40 credits.
 *   2. settleRunCredits()   after the stream ends, at the real Vercel AI
 *      Gateway cost (looked up by generation id) times the margin.
 * If the real cost can't be read, the reservation stands: the artist is
 * charged the reserve, never more, and the gap is logged.
 */
import "server-only";
import { createGateway } from "@ai-sdk/gateway";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { getTier } from "@/lib/entitlements";
import {
  PLAN_MONTHLY_CREDITS,
  RUN_RESERVE_MAX,
  RUN_RESERVE_MIN,
  STARTER_CREDITS,
  creditsForCost,
  freePoolDailyCredits,
  planMonth,
  type CreditPack,
} from "./pricing";

export function creditsEnabled(): boolean {
  return process.env.ARTISPRENEUR_CREDITS_ENABLED === "true";
}

export interface Wallet {
  plan: number;
  free: number;
  paid: number;
  total: number;
}

export type ReserveResult =
  | { allowed: true; reservationId: string; reserved: number; balance: number }
  | { allowed: false; reason: "insufficient_credits" | "free_pool_exhausted" | "store_error"; balance?: number };

/** Lazy grants: the starter grant once, and the plan's monthly top-up. Both are idempotent in SQL. */
export async function ensureGrants(userId: string): Promise<void> {
  const sb = createServiceClient();
  const starter = await sb.rpc("credits_grant", {
    p_user_id: userId, p_bucket: "free", p_credits: STARTER_CREDITS,
    p_reason: "starter_grant", p_ref: `starter:${userId}`,
  });
  if (starter.error) throw new Error("credit_grant_unavailable");
  const monthly = PLAN_MONTHLY_CREDITS[await getTier(sb, userId)];
  if (monthly > 0) {
    const plan = await sb.rpc("credits_grant", {
      p_user_id: userId, p_bucket: "plan", p_credits: monthly,
      p_reason: "plan_grant", p_ref: `plan:${userId}:${planMonth()}`,
    });
    if (plan.error) throw new Error("credit_grant_unavailable");
  }
}

export async function getWallet(userId: string): Promise<Wallet> {
  const { data, error } = await createServiceClient()
    .from("credit_wallets").select("plan_credits,free_credits,paid_credits")
    .eq("user_id", userId).maybeSingle();
  if (error) throw new Error("credit_wallet_unavailable");
  const plan = Number(data?.plan_credits ?? 0), free = Number(data?.free_credits ?? 0), paid = Number(data?.paid_credits ?? 0);
  return { plan, free, paid, total: plan + free + paid };
}

export interface LedgerRow {
  bucket: "plan" | "free" | "paid";
  delta: number;
  reason: string;
  model: string | null;
  createdAt: string;
}

export async function recentLedger(userId: string, limit = 20): Promise<LedgerRow[]> {
  const { data, error } = await createServiceClient()
    .from("credit_ledger").select("bucket,delta,reason,model,created_at")
    .eq("user_id", userId).order("created_at", { ascending: false }).limit(Math.min(limit, 100));
  if (error) throw new Error("credit_ledger_unavailable");
  return (data ?? []).map((r) => ({
    bucket: r.bucket, delta: Number(r.delta), reason: r.reason, model: r.model ?? null, createdAt: r.created_at,
  }));
}

export async function reserveRunCredits(userId: string): Promise<ReserveResult> {
  if (!isSupabaseConfigured()) return { allowed: false, reason: "store_error" };
  try {
    await ensureGrants(userId);
    const { data, error } = await createServiceClient().rpc("credits_reserve", {
      p_user_id: userId, p_min: RUN_RESERVE_MIN, p_max: RUN_RESERVE_MAX,
      p_free_pool_cap: freePoolDailyCredits(),
    });
    if (error || !data || typeof data.allowed !== "boolean") throw new Error("credit_reserve_unavailable");
    if (!data.allowed) {
      const reason = data.reason === "free_pool_exhausted" ? "free_pool_exhausted" : "insufficient_credits";
      return { allowed: false, reason, balance: Number(data.balance ?? 0) };
    }
    return {
      allowed: true, reservationId: String(data.reservation_id),
      reserved: Number(data.reserved), balance: Number(data.balance),
    };
  } catch {
    return { allowed: false, reason: "store_error" };
  }
}

/** Sum the real cost of every gateway generation in a run. Undefined when any lookup fails. */
export async function gatewayCostUsd(generationIds: readonly string[]): Promise<number | undefined> {
  const apiKey = process.env.AI_GATEWAY_API_KEY;
  if (!apiKey || generationIds.length === 0) return undefined;
  const gateway = createGateway({ apiKey });
  let total = 0;
  for (const id of Array.from(new Set(generationIds))) {
    let cost: number | undefined;
    // Generation records can land a moment after the stream closes.
    for (let attempt = 0; attempt < 3 && cost === undefined; attempt++) {
      try {
        const info = await gateway.getGenerationInfo({ id });
        if (Number.isFinite(info.totalCost) && info.totalCost >= 0) cost = info.totalCost;
      } catch {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    }
    if (cost === undefined) return undefined;
    total += cost;
  }
  return total;
}

/**
 * Settle at the real cost. Unknown cost keeps the reservation as the charge.
 * Never throws: a failed settle leaves the conservative reservation in place.
 */
export async function settleRunCredits(
  userId: string, reservationId: string, reserved: number, costUsd: number | undefined, model: string, options?: { capAtReserve?: boolean; requireSettlement?: boolean },
): Promise<void> {
  const actual = costUsd === undefined ? reserved : creditsForCost(costUsd);
  const charge = options?.capAtReserve ? Math.min(reserved, actual) : actual;
  try {
    const { data, error } = await createServiceClient().rpc("credits_settle", {
      p_user_id: userId, p_reservation_id: reservationId, p_charge: charge,
      p_cost_usd: costUsd ?? null, p_model: model.slice(0, 120),
    });
    if (error) throw error;
    if (costUsd === undefined) console.warn(`[credits] cost unknown for ${reservationId}; charged the reserve (${reserved}).`);
    if (Number(data?.uncovered ?? 0) > 0) console.warn(`[credits] ${reservationId} overran its reserve by ${data.uncovered} credits.`);
  } catch (err) {
    console.error("[credits] settle failed; reservation stands:", err instanceof Error ? err.message : err);
    if (options?.requireSettlement) throw new Error("credit_settlement_unavailable");
  }
}

/** Grant a purchased pack. Idempotent per Stripe checkout session; throws so the webhook can ask Stripe to retry. */
export async function grantCreditPack(userId: string, pack: CreditPack, sessionId: string): Promise<void> {
  const { error } = await createServiceClient().rpc("credits_grant", {
    p_user_id: userId, p_bucket: "paid", p_credits: pack.credits, p_reason: "purchase", p_ref: sessionId,
  });
  if (error) throw new Error("credit_purchase_grant_failed");
}
