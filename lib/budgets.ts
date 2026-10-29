/**
 * Per-user daily token budgets (server-only, Supabase-persisted).
 *
 * Phase 0 hardening for /api/chat and /api/services/run: every request
 * reserves an estimate up front; when the day's budget is exhausted the
 * handler returns 429 instead of burning gateway spend.
 *
 * Two-phase accounting (reservation + settle):
 *  1. Top of handler: `checkAndReserveBudget(userId, ESTIMATE)` — 429 when
 *     the reserve would exceed today's limit, otherwise `tokens_used`
 *     increases by the estimate immediately (prevents parallel-burst
 *     overruns racing a check-only gate).
 *  2. End of handler: `settleTokenUsage(userId, ESTIMATE, actualTokens, reservationId)` —
 *     adjusts the reservation to the measured usage so typical cheap
 *     requests don't eat a worst-case reserve all day. This is the hook
 *     the cost-logging worker (Phase 0 item 1, end-of-handler wiring)
 *     should call once actual token counts are known. If it doesn't,
 *     the conservative reserve stands — the product degrades toward
 *     early 429s, never toward unbounded spend.
 *
 * Reservation RPCs serialize updates and bind settlement to a unique receipt.
 * Replayed settlements are no-ops, and crossing UTC midnight settles the original day.
 * Deploy 026_legacy_atomic_budget.sql before enabling this code.
 *
 * Storage: public.token_budgets (supabase/migrations/006_token_budgets.sql),
 * one row per (user_id, UTC date). Service-role access only — same pattern
 * as the other server-only lib modules.
 *
 * Failure policy (P0, 2026-09-30): fail CLOSED when Supabase is configured
 * but the budget store errors. An unreadable budget table means spend cannot
 * be accounted, so handlers return 503 instead of allowing unbudgeted spend.
 * Fail open only when Supabase is entirely unconfigured (dev / honest-mock
 * mode), where no real gateway spend exists.
 */
import "server-only";
import {
  createServiceClient,
  isSupabaseConfigured,
} from "./supabase/server";
import { getTier } from "./entitlements";

export const TOKEN_BUDGETS_TABLE = "token_budgets";

/** Daily token allowance for a standard signed-in user. */
export const DEFAULT_DAILY_TOKEN_BUDGET = 100_000;
/** All-Access subscribers get a 5x daily allowance. */
export const ALL_ACCESS_DAILY_TOKEN_BUDGET = 500_000;
/**
 * Pro subscribers get a 20x daily allowance (pricing page: "20x token
 * capacity, up from 5x on All-Access"; base is DEFAULT_DAILY_TOKEN_BUDGET).
 * Pro exceeds Label here, as it already does on monthly credits
 * (4000 vs 3000, WS3): Label is a per-seat roster product, not a
 * higher-token single-artist tier.
 */
export const PRO_DAILY_TOKEN_BUDGET = 2_000_000;
/** Label tier (multi-artist) gets a 10x daily allowance. */
export const LABEL_DAILY_TOKEN_BUDGET = 1_000_000;

/**
 * Worst-case token reservation taken at the top of each handler, before the
 * real usage is known. Tuned for gpt-4o-mini-class pricing: a 6-step
 * agentic chat loop with directory tools can reach ~20k tokens; a single
 * service run ~10k. The settle step trues these up to actuals.
 */
export const CHAT_RESERVE_TOKENS = 20_000;
export const SERVICE_RUN_RESERVE_TOKENS = 10_000;

export interface BudgetDecision {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
  /** True when the budget store could not be read; handlers must 503, not 429. */
  storeError?: boolean;
  reservationId?: string;
}

let warnedNoSupabase = false;
function warnOnce(message: string): void {
  if (!warnedNoSupabase) {
    warnedNoSupabase = true;
    console.warn(`[budgets] ${message}`);
  }
}

/** Usage ratio at which a budget_warning spend alert fires. */
const BUDGET_WARNING_RATIO = 0.8;

/**
 * Best-effort PostHog spend signal. Never throws and never affects the
 * budget decision; the dynamic import keeps analytics out of the hot path
 * when it is not configured.
 */
async function emitSpendEvent(
  userId: string,
  event: "budget_exhausted" | "budget_store_error" | "budget_warning",
  properties: Record<string, unknown>,
): Promise<void> {
  try {
    const { trackAndFlush } = await import("./analytics/posthog-server");
    await trackAndFlush(userId, event, properties);
  } catch {
    // Analytics must never change a budget outcome.
  }
}

async function dailyLimit(userId: string): Promise<number> {
  try {
    const tier = await getTier(createServiceClient(), userId);
    if (tier === "pro") return PRO_DAILY_TOKEN_BUDGET;
    if (tier === "label") return LABEL_DAILY_TOKEN_BUDGET;
    if (tier === "all_access") return ALL_ACCESS_DAILY_TOKEN_BUDGET;
  } catch {
    // Fail open to the standard budget.
  }
  return DEFAULT_DAILY_TOKEN_BUDGET;
}

/**
 * Check today's remaining budget and, when enough is left, reserve
 * `reserveTokens` immediately. Call at the TOP of the handler.
 *
 * Returns { allowed: false } when the reserve would exceed the daily limit
 * (caller responds 429). Fails closed with { allowed: false, storeError:
 * true } (caller responds 503) when Supabase is configured but the budget
 * store errors - unaccounted spend is worse than a paused request. Fails
 * open only when Supabase is entirely unconfigured (dev / honest-mock).
 */
export async function checkAndReserveBudget(
  userId: string,
  reserveTokens: number,
  /** Raise the day's cap for this call (free chat: see FREE_CHAT_TOKEN_BACKSTOP). */
  opts: { minLimit?: number } = {},
): Promise<BudgetDecision> {
  if (!isSupabaseConfigured()) {
    warnOnce("Supabase not configured — budget checks disabled (fail open).");
    return {
      allowed: true,
      used: 0,
      limit: DEFAULT_DAILY_TOKEN_BUDGET,
      remaining: DEFAULT_DAILY_TOKEN_BUDGET,
    };
  }

  try {
    if (!Number.isSafeInteger(reserveTokens) || reserveTokens < 0) throw new Error("invalid token reserve");
    const limit = Math.max(await dailyLimit(userId), opts.minLimit ?? 0);
    const { data, error } = await createServiceClient().rpc("legacy_reserve_tokens", {
      p_user_id: userId, p_tokens: reserveTokens, p_cap: limit,
    });
    if (error || !data || typeof data.allowed !== "boolean") throw new Error("budget reserve unavailable");
    const used = Number(data.used);
    if (!Number.isSafeInteger(used) || used < 0) throw new Error("invalid budget result");
    const remaining = Math.max(0, limit - used);
    if (!data.allowed) await emitSpendEvent(userId, "budget_exhausted", { used, limit, reserve_tokens: reserveTokens });
    else if (remaining <= limit * (1 - BUDGET_WARNING_RATIO)) await emitSpendEvent(userId, "budget_warning", { used, limit, remaining });
    return { allowed: data.allowed, used, limit, remaining, reservationId: data.reservation_id ?? undefined };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[budgets] check/reserve failed (fail closed):", message);
    await emitSpendEvent(userId, "budget_store_error", {
      reserve_tokens: reserveTokens, error: message.slice(0, 200),
    });
    return {
      allowed: false,
      storeError: true,
      used: 0,
      limit: 0,
      remaining: 0,
    };
  }
}

/**
 * True-up a reservation to measured usage. Call at the END of the handler
 * once actual input/output token counts are known. Pass the reservationId from
 * checkAndReserveBudget. The receipt, not reservedTokens, determines the
 * adjustment and original budget date. Unknown usage retains its reserve.
 */
export async function settleTokenUsage(
  userId: string,
  reservedTokens: number,
  actualTokens: number,
  reservationId?: string,
): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    if (!reservationId || !Number.isSafeInteger(actualTokens) || actualTokens < 0) return;
    const { error } = await createServiceClient().rpc("legacy_settle_tokens", {
      p_user_id: userId, p_reservation_id: reservationId, p_actual: actualTokens,
    });
    if (error) throw error;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[budgets] settle failed (non-fatal):", message);
  }
}
