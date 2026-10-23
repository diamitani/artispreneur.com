/**
 * Referral (WS4b): personal referral links that pay account credit.
 *
 * Rules (Patrick, 2026-10-23):
 * - Link format: /ref/CODE, a route handler that sets a first touch
 *   cookie and redirects to /pricing. A ?ref=CODE param on auth matched
 *   paths (signup, login, app) is also captured by middleware into the
 *   same cookie.
 * - Cookie: ap_ref, first touch wins, 90 days. 90 days matches the
 *   annual plan consideration cycle better than 30: artists share
 *   links in bios and posts that convert weeks later, and first touch
 *   attribution with a single cookie cannot be refreshed by later
 *   touches, so the longer window costs nothing in fairness.
 * - The referrer earns 20 percent of the amount ACTUALLY PAID (after
 *   any points discount) as account credit. No cash payout wiring.
 * - No self referral. No earning on refunded or chargebacked payments:
 *   refund and lost dispute webhook events reverse the earning,
 *   idempotently, keyed by the Stripe session id.
 * - Stacking is independent: points discount applies first, then the
 *   20 percent is computed on the paid amount. Example: 9645 full price,
 *   max points discount pays 4823, referrer earns 965 (20 percent of
 *   4823, rounded). No points: referrer earns 1929.
 *
 * Storage is fail graceful: without migration 034 every storage helper
 * returns null or false and callers proceed without referral state.
 */
import { createHash } from "node:crypto";

export const REFERRAL_COOKIE_NAME = "ap_ref";
export const REFERRAL_COOKIE_MAX_AGE_DAYS = 90;
export const REFERRAL_COOKIE_MAX_AGE_SECONDS = REFERRAL_COOKIE_MAX_AGE_DAYS * 24 * 60 * 60;
export const REFERRAL_RATE = 0.2;

/** Deterministic per user code: AP plus 8 base36 chars from a sha256 of the user id. Stored on first use so it stays stable even if this scheme changes. */
export function referralCodeForUser(userId: string): string {
  const digest = createHash("sha256").update(`artispreneur-ref:${userId}`).digest();
  // 48 bits of hash, safely inside a JS number, rendered in base 34.
  let n = parseInt(digest.subarray(0, 6).toString("hex"), 16);
  const alphabet = "0123456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let out = "";
  for (let i = 0; i < 8; i++) {
    out = alphabet[n % 34] + out;
    n = Math.floor(n / 34);
  }
  return `AP${out}`;
}

export function isValidReferralCode(code: unknown): code is string {
  return typeof code === "string" && /^AP[0-9A-HJ-NP-Z]{8}$/.test(code);
}

/** Canonical referral link path for a code. */
export function referralPathForCode(code: string): string {
  return `/ref/${code}`;
}

export function referralLinkForCode(code: string, origin: string): string {
  return `${origin.replace(/\/$/, "")}${referralPathForCode(code)}`;
}

/** First touch wins: set the cookie only when none is present and the incoming code is valid. */
export function shouldCaptureReferral(existingCookie: string | null | undefined, incomingCode: string | null | undefined): boolean {
  if (existingCookie) return false;
  return isValidReferralCode(incomingCode);
}

/** 20 percent of the amount actually paid, rounded to the nearest cent. */
export function referralEarningCents(amountPaidCents: number): number {
  if (!Number.isFinite(amountPaidCents) || amountPaidCents <= 0) return 0;
  return Math.round(amountPaidCents * REFERRAL_RATE);
}

export interface ReferralEarningInput {
  referrerUserId: string | null | undefined;
  referredUserId: string | null | undefined;
  amountPaidCents: number;
  /** True when the payment was refunded or successfully disputed before earning. */
  refunded?: boolean;
}

export type ReferralEarningDecision =
  | { ok: true; earningCents: number }
  | { ok: false; reason: "missing_referrer" | "missing_referred" | "self_referral" | "no_payment" | "refunded" };

/** Anti abuse gate for creating an earning. Self referrals and refunded payments earn nothing. */
export function decideReferralEarning(input: ReferralEarningInput): ReferralEarningDecision {
  if (!input.referrerUserId) return { ok: false, reason: "missing_referrer" };
  if (!input.referredUserId) return { ok: false, reason: "missing_referred" };
  if (input.referrerUserId === input.referredUserId) return { ok: false, reason: "self_referral" };
  if (input.refunded) return { ok: false, reason: "refunded" };
  const earningCents = referralEarningCents(input.amountPaidCents);
  if (earningCents <= 0) return { ok: false, reason: "no_payment" };
  return { ok: true, earningCents };
}

/* ------------------------------------------------------------------ */
/* Earnings ledger math (pure)                                         */
/* ------------------------------------------------------------------ */

export type ReferralEarningReason = "earn" | "reversal";

export interface ReferralEarningEntry {
  referrerUserId: string;
  referredUserId: string;
  /** Signed cents: earn positive, reversal negative. */
  deltaCents: number;
  reason: ReferralEarningReason;
  /** Idempotency key: the Stripe checkout session id. */
  ref: string;
  paymentIntent?: string | null;
  status: "available";
}

/** Account credit balance from ledger entries. */
export function computeReferralCreditBalance(entries: Pick<ReferralEarningEntry, "deltaCents">[]): number {
  return entries.reduce((sum, e) => sum + (Number.isFinite(e.deltaCents) ? e.deltaCents : 0), 0);
}

/**
 * Reversal entry for an existing earn entry, or null when there is
 * nothing to reverse or a reversal for the same ref already exists.
 * Idempotent: applying it twice changes the balance once.
 */
export function reversalForEarning(
  earn: ReferralEarningEntry | null | undefined,
  existing: Pick<ReferralEarningEntry, "reason" | "ref">[],
): ReferralEarningEntry | null {
  if (!earn || earn.reason !== "earn" || earn.deltaCents <= 0) return null;
  if (existing.some((e) => e.reason === "reversal" && e.ref === earn.ref)) return null;
  return {
    referrerUserId: earn.referrerUserId,
    referredUserId: earn.referredUserId,
    deltaCents: -earn.deltaCents,
    reason: "reversal",
    ref: earn.ref,
    paymentIntent: earn.paymentIntent ?? null,
    status: "available",
  };
}

/* ------------------------------------------------------------------ */
/* Storage layer (server only callers; fail graceful)                  */
/* ------------------------------------------------------------------ */

async function serviceClient() {
  const { createServiceClient, isSupabaseConfigured } = await import("./supabase/server");
  if (!isSupabaseConfigured()) return null;
  return createServiceClient();
}

/** The user's referral code, created and stored on first use. Null when storage is absent. */
export async function ensureReferralCode(userId: string): Promise<string | null> {
  const code = referralCodeForUser(userId);
  try {
    const sb = await serviceClient();
    if (!sb) return null;
    const { error } = await sb.from("referral_codes").upsert({ user_id: userId, code }, { onConflict: "user_id" });
    if (error) return null;
    return code;
  } catch {
    return null;
  }
}

/** Resolve a code to its owner. Null for unknown codes or absent storage. */
export async function resolveReferralCode(code: string): Promise<string | null> {
  if (!isValidReferralCode(code)) return null;
  try {
    const sb = await serviceClient();
    if (!sb) return null;
    const { data, error } = await sb.from("referral_codes").select("user_id").eq("code", code).maybeSingle();
    if (error || !data) return null;
    return (data as { user_id: string }).user_id;
  } catch {
    return null;
  }
}

/**
 * Record first touch attribution for a referred user. First stored
 * referrer wins (unique referred_user_id, insert ignored on conflict),
 * self referral records nothing, and the referrer is also stamped onto
 * the profile row fail gracefully when migration 034 added the column.
 * Returns the stored referrer id, or null.
 */
export async function recordReferralAttribution(params: {
  referredUserId: string;
  referralCode: string;
  source?: string;
}): Promise<string | null> {
  const referrerUserId = await resolveReferralCode(params.referralCode);
  if (!referrerUserId) return null;
  if (referrerUserId === params.referredUserId) return null;
  try {
    const sb = await serviceClient();
    if (!sb) return null;
    const { error } = await sb.from("referrals").insert({
      referrer_user_id: referrerUserId,
      referred_user_id: params.referredUserId,
      referral_code: params.referralCode,
      source: params.source ?? "link",
    });
    if (error && error.code !== "23505") return null;
    // Minimal profile stamp (migration 034 column). Fail graceful when absent.
    await sb.from("profiles").update({ referred_by_user_id: referrerUserId, referral_code: params.referralCode }).eq("user_id", params.referredUserId);
    return referrerUserId;
  } catch {
    return null;
  }
}

/** Stored referrer for a user, if attribution exists. */
export async function getStoredReferrer(referredUserId: string): Promise<string | null> {
  try {
    const sb = await serviceClient();
    if (!sb) return null;
    const { data, error } = await sb.from("referrals").select("referrer_user_id").eq("referred_user_id", referredUserId).maybeSingle();
    if (error || !data) return null;
    const referrer = (data as { referrer_user_id: string }).referrer_user_id;
    return referrer && referrer !== referredUserId ? referrer : null;
  } catch {
    return null;
  }
}

/**
 * Credit the referrer at checkout completion. Idempotent per Stripe
 * session id. Returns the earning entry written (or already present),
 * or null when the earning is not allowed or storage is absent.
 */
export async function recordReferralEarning(params: {
  referrerUserId: string;
  referredUserId: string;
  amountPaidCents: number;
  sessionId: string;
  paymentIntent?: string | null;
}): Promise<ReferralEarningEntry | null> {
  const decision = decideReferralEarning(params);
  if (!decision.ok || !params.sessionId) return null;
  const entry: ReferralEarningEntry = {
    referrerUserId: params.referrerUserId,
    referredUserId: params.referredUserId,
    deltaCents: decision.earningCents,
    reason: "earn",
    ref: params.sessionId,
    paymentIntent: params.paymentIntent ?? null,
    status: "available",
  };
  try {
    const sb = await serviceClient();
    if (!sb) return null;
    const { error } = await sb.from("referral_earnings").insert({
      referrer_user_id: entry.referrerUserId,
      referred_user_id: entry.referredUserId,
      delta_cents: entry.deltaCents,
      reason: entry.reason,
      ref: entry.ref,
      payment_intent: entry.paymentIntent,
      status: entry.status,
    });
    if (error && error.code !== "23505") return null;
    return entry;
  } catch {
    return null;
  }
}

/**
 * Reverse the earning tied to a payment intent (refund or lost dispute).
 * Idempotent: a second call for the same payment writes nothing.
 * Returns true when a reversal was written or already existed.
 */
export async function reverseReferralEarningForPayment(paymentIntent: string | null | undefined): Promise<boolean> {
  if (!paymentIntent) return false;
  try {
    const sb = await serviceClient();
    if (!sb) return false;
    const { data, error } = await sb
      .from("referral_earnings")
      .select("referrer_user_id,referred_user_id,delta_cents,reason,ref,payment_intent,status")
      .eq("payment_intent", paymentIntent);
    if (error || !data) return false;
    const rows = (data as Record<string, unknown>[]).map((r) => ({
      referrerUserId: r.referrer_user_id as string,
      referredUserId: r.referred_user_id as string,
      deltaCents: Number(r.delta_cents),
      reason: r.reason as ReferralEarningReason,
      ref: r.ref as string,
      paymentIntent: (r.payment_intent as string) ?? null,
      status: "available" as const,
    }));
    const earn = rows.find((r) => r.reason === "earn");
    const reversal = reversalForEarning(earn, rows);
    if (!reversal) return Boolean(earn); // already reversed (or nothing earned): idempotent no-op
    const { error: insertError } = await sb.from("referral_earnings").insert({
      referrer_user_id: reversal.referrerUserId,
      referred_user_id: reversal.referredUserId,
      delta_cents: reversal.deltaCents,
      reason: reversal.reason,
      ref: reversal.ref,
      payment_intent: reversal.paymentIntent,
      status: reversal.status,
    });
    if (insertError && insertError.code !== "23505") return false;
    return true;
  } catch {
    return false;
  }
}

/** Referral credit balance for settings display. Null when storage is absent. */
export async function getReferralCreditBalance(userId: string): Promise<number | null> {
  try {
    const sb = await serviceClient();
    if (!sb) return null;
    const { data, error } = await sb.from("referral_earnings").select("delta_cents").eq("referrer_user_id", userId);
    if (error) return null;
    return computeReferralCreditBalance((data ?? []).map((r: { delta_cents: number }) => ({ deltaCents: Number(r.delta_cents) })));
  } catch {
    return null;
  }
}
