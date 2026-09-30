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
 *  2. End of handler: `settleTokenUsage(userId, ESTIMATE, actualTokens)` —
 *     adjusts the reservation to the measured usage so typical cheap
 *     requests don't eat a worst-case reserve all day. This is the hook
 *     the cost-logging worker (Phase 0 item 1, end-of-handler wiring)
 *     should call once actual token counts are known. If it doesn't,
 *     the conservative reserve stands — the product degrades toward
 *     early 429s, never toward unbounded spend.
 *
 * Read-modify-write races: under heavy parallel bursts two requests could
 * both read the same `tokens_used` before either writes. The in-memory rate
 * limiter (lib/rate-limit.ts) already caps per-user request velocity, so the
 * overshoot window is small and bounded; if exact accounting ever matters,
 * replace the upsert dance with a Postgres function doing the increment
 * atomically.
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
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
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
    if (tier === "label") return LABEL_DAILY_TOKEN_BUDGET;
    if (tier === "all_access") return ALL_ACCESS_DAILY_TOKEN_BUDGET;
  } catch {
    // Fail open to the standard budget.
  }
  return DEFAULT_DAILY_TOKEN_BUDGET;
}

/**
 * Read today's budget row for the user, creating it at zero when missing.
 * Returns the row plus the user's daily limit.
 */
async function readBudgetRow(userId: string): Promise<{
  used: number;
  limit: number;
}> {
  const sb = createServiceClient();
  const date = todayUtc();
  const limit = await dailyLimit(userId);

  const { data, error } = await sb
    .from(TOKEN_BUDGETS_TABLE)
    .select("tokens_used")
    .eq("user_id", userId)
    .eq("budget_date", date)
    .maybeSingle();

  if (error) throw error;
  if (data) return { used: Number(data.tokens_used ?? 0), limit };

  const { error: insertError } = await sb
    .from(TOKEN_BUDGETS_TABLE)
    .insert({ user_id: userId, budget_date: date, tokens_used: 0 });
  if (insertError) throw insertError;
  return { used: 0, limit };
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
    const { used, limit } = await readBudgetRow(userId);
    if (used + reserveTokens > limit) {
      await emitSpendEvent(userId, "budget_exhausted", {
        used, limit, reserve_tokens: reserveTokens,
      });
      return { allowed: false, used, limit, remaining: Math.max(limit - used, 0) };
    }
    const sb = createServiceClient();
    const { error } = await sb
      .from(TOKEN_BUDGETS_TABLE)
      .update({ tokens_used: used + reserveTokens, updated_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("budget_date", todayUtc());
    if (error) throw error;
    const remaining = limit - used - reserveTokens;
    if (remaining <= limit * (1 - BUDGET_WARNING_RATIO)) {
      await emitSpendEvent(userId, "budget_warning", {
        used: used + reserveTokens, limit, remaining,
      });
    }
    return {
      allowed: true,
      used: used + reserveTokens,
      limit,
      remaining,
    };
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
 * once actual input/output token counts are known (this is the hook for the
 * cost-logging worker). `reservedTokens` must be the same estimate passed to
 * checkAndReserveBudget. Never drives `tokens_used` below zero.
 */
export async function settleTokenUsage(
  userId: string,
  reservedTokens: number,
  actualTokens: number,
): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const sb = createServiceClient();
    const date = todayUtc();
    const { data, error } = await sb
      .from(TOKEN_BUDGETS_TABLE)
      .select("tokens_used")
      .eq("user_id", userId)
      .eq("budget_date", date)
      .maybeSingle();
    if (error || !data) return;
    const settled = Math.max(0, Number(data.tokens_used ?? 0) - reservedTokens + Math.max(0, Math.round(actualTokens)));
    const { error: updateError } = await sb
      .from(TOKEN_BUDGETS_TABLE)
      .update({ tokens_used: settled, updated_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("budget_date", date);
    if (updateError) throw updateError;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[budgets] settle failed (non-fatal):", message);
  }
}
