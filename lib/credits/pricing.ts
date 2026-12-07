/**
 * Credit pricing. Pure functions and constants; no I/O.
 *
 * 1 credit = $0.01 to the artist. A run is charged its real Vercel AI Gateway
 * cost (list price, no gateway markup) times MARGIN, rounded up. Patrick's
 * pricing (2026-12-07, supersedes the 2026-11-18 30% gross margin): model
 * cost plus a 30% markup. Artists can skip credits entirely with their own key.
 *
 * Buckets (see supabase/migrations/028_credit_wallet.sql): plan credits come
 * with a subscription and top up monthly; free credits are a one-time starter
 * grant whose spend is capped globally per day; paid credits are packs.
 */
import type { Tier } from "@/lib/tiers";

export const CREDIT_USD = 0.01;
export const MARGIN = 1.3;

/** Credits to charge for a real gateway cost in USD. Never less than 1 for a paid call. */
export function creditsForCost(costUsd: number): number {
  if (!Number.isFinite(costUsd) || costUsd <= 0) return 0;
  // Round to micro-dollars first so float noise (0.1 * 3) can't add a credit.
  const charged = Math.round(costUsd * MARGIN * 1e6) / 1e6;
  return Math.max(1, Math.ceil(charged / CREDIT_USD - 1e-9));
}

/** What a balance is worth to the artist, for display. */
export function creditsToUsd(credits: number): number {
  return Math.round(credits * CREDIT_USD * 100) / 100;
}

/** One-time grant for every new account: about 10 short agent runs on the default model. */
export const STARTER_CREDITS = 100;

/**
 * Monthly credits included with a plan. Topped up (not stacked) each month.
 * Pro grant derivation (WS3, 2026-10-28, coordinator follow-up): Pro token
 * capacity is 20x vs 5x on All-Access, a 4x ratio, so Pro gets 4x the
 * All-Access grant: 1000 x 4 = 4000 credits. That figure is derived from
 * the spec ratio, not a separately approved credit figure, so the
 * coordinator should confirm it before Pro goes live. Label stays 3000;
 * its grant was not in the Pro spec and is not changed here. Without a
 * Pro entry this Record would fail typecheck and Pro subscribers would
 * silently receive no monthly plan grant.
 */
export const PLAN_MONTHLY_CREDITS: Record<Tier, number> = {
  free: 0,
  all_access: 1000,
  pro: 4000,
  label: 3000,
};

/** Reservation bounds for one agent turn. Settles down to the real cost. */
export const RUN_RESERVE_MIN = 3;
export const RUN_RESERVE_MAX = 40;

/** Default global cap on free-credit spend per UTC day (3,000 credits = $23 of model cost at a 30% markup). */
export const DEFAULT_FREE_POOL_DAILY_CREDITS = 3000;

export function freePoolDailyCredits(env: Record<string, string | undefined> = process.env): number {
  const n = Number(env.ARTISPRENEUR_FREE_POOL_DAILY_CREDITS);
  return Number.isSafeInteger(n) && n >= 0 ? n : DEFAULT_FREE_POOL_DAILY_CREDITS;
}

export interface CreditPack {
  id: "pack-5" | "pack-20" | "pack-50";
  name: string;
  priceCents: number;
  credits: number;
  /** Stripe price lookup key; scripts/stripe/sync-products.ts creates it. */
  lookupKey: string;
}

export const CREDIT_PACKS: readonly CreditPack[] = [
  { id: "pack-5", name: "500 credits", priceCents: 500, credits: 500, lookupKey: "credits_500" },
  { id: "pack-20", name: "2,000 credits", priceCents: 2000, credits: 2000, lookupKey: "credits_2000" },
  { id: "pack-50", name: "5,000 credits", priceCents: 5000, credits: 5000, lookupKey: "credits_5000" },
];

export function getCreditPack(id: unknown): CreditPack | undefined {
  return CREDIT_PACKS.find((p) => p.id === id);
}

/** Month key for plan grants, e.g. "2026-10" (UTC). */
export function planMonth(date = new Date()): string {
  return date.toISOString().slice(0, 7);
}
