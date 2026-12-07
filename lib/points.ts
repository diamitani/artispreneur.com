/**
 * Points (WS4b, monthly adaptation WS1 2026-10-28): profile completion
 * points for paid monthly tiers.
 *
 * Mapping: 1 point = 1 cent of discount. This is the simplest defensible
 * mapping because the balance a user sees in settings is exactly the
 * dollar discount they can apply, with no conversion step to explain or
 * drift. Points are earned once per completed profile action, recorded
 * in the points_ledger (migration 034), and redeemed only at monthly
 * checkout.
 *
 * Invariants (pinned by tests/ws4b-points-referral.test.ts, updated for
 * the monthly ladder by the coordinator when WS4 lands):
 * - Discount never exceeds 50 percent of the canonical monthly price:
 *   on All-Access that is a max discount of 1000 cents on 2000, so the
 *   checkout floor is ALL_ACCESS_MINIMUM_CHECKOUT_CENTS = 1000.
 *   The same 50 percent rule applies to every monthly tier; see
 *   POINTS_MONTHLY_FLOORS_CENTS for the draft floors.
 * - Balance is always computed from ledger entries, never stored as a
 *   mutable counter.
 * - Completing the same action twice earns once: the earn path is
 *   idempotent per (user, action), enforced in SQL by a unique index
 *   and in this module by dedupe.
 * - Points are consumed only when a discount actually lands: the
 *   redemption ledger entry is written by the Stripe webhook on
 *   checkout.session.completed, keyed by the Stripe session id. An
 *   abandoned checkout consumes nothing.
 *
 * Storage is fail graceful: when migration 034 is not applied yet (or
 * Supabase is unavailable) every storage helper returns null and callers
 * hide the feature instead of showing a fake balance.
 */
import {
  ALL_ACCESS_MINIMUM_CHECKOUT_CENTS,
  ALL_ACCESS_PRICE_CENTS,
} from "./products";
import { LINK_KEYS, type ArtistLinks } from "./artist-listing-shared";
import type { IntakeAnswers } from "./intake";

/** 1 point = 1 cent of All-Access discount. */
export const POINTS_PER_CENT = 1;

/** Largest points discount allowed on All-Access: 50 percent of the monthly price, rounded down so the floor holds (1000 on 2000 once WS4 lands). */
export const MAX_POINTS_DISCOUNT_CENTS = Math.floor(ALL_ACCESS_PRICE_CENTS / 2);

/**
 * Draft monthly floors for points redemption, 50 percent off each
 * monthly payment: All-Access $10, Pro $100, Label $12.50 per seat.
 * These are WS1 draft values from the 2026-10-28 ladder decision, not
 * Stripe prices; WS4 owns the canonical prices in lib/products.ts and
 * the coordinator should confirm these floors still equal half of the
 * canonical monthly price for each tier when it lands.
 */
export const POINTS_MONTHLY_FLOORS_CENTS = {
  "all-access": 1000,
  pro: 10000,
  label: 1250,
} as const;

export type PointsTierSlug = keyof typeof POINTS_MONTHLY_FLOORS_CENTS;

/** Draft floor in cents for a monthly payment on a tier (50 percent off). */
export function pointsMonthlyFloorCents(tier: PointsTierSlug): number {
  return POINTS_MONTHLY_FLOORS_CENTS[tier];
}

export interface PointAction {
  id: string;
  label: string;
  points: number;
  hint: string;
}

/**
 * The earn table, defined from REAL profile fields found in the repo:
 * - Public artist page: artist_listings (migration 022), edited in
 *   components/profile/PublicPageEditor.tsx: name, image_url (photo),
 *   bio, genre, city, website_url, booking_email, links jsonb with the
 *   six LINK_KEYS from lib/artist-listing-shared.ts.
 * - Private agent profile: profiles.intake (migration 013), fields from
 *   lib/intake.ts INTAKE_FIELDS: careerStage, primaryGoal, proStatus
 *   (PRO registration state), epkStatus.
 * Registration checklist items use the server persisted intake states
 * (proStatus, epkStatus) because the WS3 royalty audit answers
 * (lib/activation/audit-gate.ts AuditAnswers) live only in browser
 * localStorage today and cannot be verified server side.
 */
export const POINT_ACTIONS: PointAction[] = [
  { id: "listing_name", label: "Artist name on your public page", points: 200, hint: "Add your artist name in Profile, public page." },
  { id: "listing_photo", label: "Profile photo", points: 600, hint: "Add a photo link to your public page." },
  { id: "listing_bio", label: "Bio (80+ characters)", points: 800, hint: "Write a real bio on your public page." },
  { id: "listing_genre", label: "Genre", points: 200, hint: "Add your genre on your public page." },
  { id: "listing_city", label: "City", points: 200, hint: "Add your city on your public page." },
  { id: "listing_website", label: "Website link", points: 300, hint: "Add your website on your public page." },
  { id: "listing_booking_email", label: "Booking email", points: 300, hint: "Add a public booking email." },
  ...LINK_KEYS.map((key) => ({
    id: `listing_link_${key}`,
    label: `${key[0].toUpperCase()}${key.slice(1)} link`,
    points: 200,
    hint: `Add your ${key} link on your public page.`,
  })),
  { id: "intake_career_stage", label: "Career stage", points: 200, hint: "Set your career stage in your artist profile." },
  { id: "intake_primary_goal", label: "Number one goal", points: 200, hint: "Set your number one goal in your artist profile." },
  { id: "registration_pro", label: "PRO registration stated", points: 600, hint: "Tell us your PRO registration in your artist profile (ASCAP, BMI, SESAC and others)." },
  { id: "epk_status", label: "EPK status stated", points: 500, hint: "Tell us your EPK status in your artist profile." },
];

/** Total points available if every action is completed: 5300, above the All-Access monthly cap, so the full monthly discount is reachable. */
export const MAX_EARNABLE_POINTS = POINT_ACTIONS.reduce((sum, a) => sum + a.points, 0);

const ACTION_BY_ID = new Map(POINT_ACTIONS.map((a) => [a.id, a]));

/** Plain shapes the completion check reads. No database types leak in here. */
export interface ProfileCompletionSnapshot {
  listing: {
    name?: string | null;
    bio?: string | null;
    imageUrl?: string | null;
    genre?: string | null;
    city?: string | null;
    websiteUrl?: string | null;
    bookingEmail?: string | null;
    links?: ArtistLinks | null;
  } | null;
  intake: Partial<IntakeAnswers> | null;
}

function filled(value: string | null | undefined): boolean {
  return Boolean(value && value.trim().length > 0);
}

/** True when a free text PRO status states an actual registration (not none, not unsure). */
export function statesProRegistration(value: string | null | undefined): boolean {
  if (!filled(value)) return false;
  const v = (value as string).toLowerCase();
  if (v.includes("not registered") || v.includes("none") || v.includes("unsure") || v.includes("not sure") || v.trim() === "no") return false;
  return ["ascap", "bmi", "sesac", "gmr", "prs", "socan", "registered", "member"].some((k) => v.includes(k));
}

/** True when a free text EPK status states an EPK exists (not none, not planned only). */
export function statesEpkReady(value: string | null | undefined): boolean {
  if (!filled(value)) return false;
  const v = (value as string).toLowerCase();
  if (v.includes("none") || v.includes("no epk") || v.includes("not yet") || v.trim() === "no") return false;
  return ["ready", "complete", "have", "yes", "live", "built", "done"].some((k) => v.includes(k));
}

/** Which earn actions a profile snapshot has completed. Pure and deterministic. */
export function completedActionIds(snapshot: ProfileCompletionSnapshot): string[] {
  const done: string[] = [];
  const listing = snapshot.listing;
  if (listing) {
    if (filled(listing.name)) done.push("listing_name");
    if (filled(listing.imageUrl)) done.push("listing_photo");
    if (listing.bio && listing.bio.trim().length >= 80) done.push("listing_bio");
    if (filled(listing.genre)) done.push("listing_genre");
    if (filled(listing.city)) done.push("listing_city");
    if (filled(listing.websiteUrl)) done.push("listing_website");
    if (filled(listing.bookingEmail)) done.push("listing_booking_email");
    for (const key of LINK_KEYS) {
      if (listing.links && filled(listing.links[key])) done.push(`listing_link_${key}`);
    }
  }
  const intake = snapshot.intake;
  if (intake) {
    if (filled(intake.careerStage)) done.push("intake_career_stage");
    if (filled(intake.primaryGoal)) done.push("intake_primary_goal");
    if (statesProRegistration(intake.proStatus)) done.push("registration_pro");
    if (statesEpkReady(intake.epkStatus)) done.push("epk_status");
  }
  return done;
}

/** Points for a set of action ids. Unknown ids earn nothing; duplicates count once. */
export function pointsForActions(actionIds: Iterable<string>): number {
  let total = 0;
  for (const id of Array.from(new Set(actionIds))) total += ACTION_BY_ID.get(id)?.points ?? 0;
  return total;
}

/* ------------------------------------------------------------------ */
/* Ledger math (pure)                                                  */
/* ------------------------------------------------------------------ */

export type PointsLedgerReason = "earn" | "redeem" | "redeem_reversal" | "redeem_reserve" | "redeem_reserve_release";

export interface PointsLedgerEntry {
  userId: string;
  /** Signed: earn and redeem_reversal are positive, redeem is negative. */
  delta: number;
  reason: PointsLedgerReason;
  /** Earn only: the POINT_ACTIONS id. */
  action?: string | null;
  /** Idempotency key: Stripe session id for redeem, action scoped key for earn. */
  ref?: string | null;
}

/** Balance is the sum of ledger deltas, never a stored counter. */
export function computePointsBalance(entries: Pick<PointsLedgerEntry, "delta">[]): number {
  return entries.reduce((sum, e) => sum + (Number.isFinite(e.delta) ? e.delta : 0), 0);
}

/** Earn entries to write for newly completed actions, skipping actions already earned. Idempotent. */
export function pendingEarnEntries(
  userId: string,
  completed: Iterable<string>,
  alreadyEarnedActions: Iterable<string>,
): PointsLedgerEntry[] {
  const earned = new Set(alreadyEarnedActions);
  const out: PointsLedgerEntry[] = [];
  for (const id of Array.from(new Set(completed))) {
    const action = ACTION_BY_ID.get(id);
    if (!action || earned.has(id)) continue;
    out.push({ userId, delta: action.points, reason: "earn", action: id, ref: `earn:${userId}:${id}` });
  }
  return out;
}

/**
 * Discount in cents for a points balance against a monthly checkout
 * amount. Never more than the balance, never more than 50 percent of
 * the checkout amount, never enough to push the amount below the floor.
 * The 50 percent cap is computed from the amount itself (not from the
 * All-Access constant alone) so the same function serves Pro and Label
 * monthly payments: pass the tier floor from
 * POINTS_MONTHLY_FLOORS_CENTS as floorCents for non All-Access tiers.
 * For All-Access the per amount cap equals MAX_POINTS_DISCOUNT_CENTS.
 */
export function discountCentsForBalance(balance: number, amountCents: number, floorCents: number = ALL_ACCESS_MINIMUM_CHECKOUT_CENTS): number {
  if (balance <= 0 || amountCents <= floorCents) return 0;
  return Math.max(0, Math.min(balance, Math.floor(amountCents / 2), amountCents - floorCents));
}

export interface PointsDiscountPlan {
  /** Amount to charge after the discount. */
  amountCents: number;
  discountCents: number;
  /** Points to redeem when the discounted checkout completes (1 point = 1 cent). */
  pointsToRedeem: number;
  discounted: boolean;
}

/**
 * Wrap a resolveCheckoutPrice() result with the points discount.
 * The caller charges amountCents; when discounted, the Stripe price id
 * no longer matches the amount, so the caller must use inline price
 * data at amountCents (a mechanism the checkout route already supports
 * as its legacy fallback) instead of the canonical price id.
 */
export function applyPointsDiscount(
  resolved: { amountCents: number },
  balance: number,
  floorCents: number = ALL_ACCESS_MINIMUM_CHECKOUT_CENTS,
): PointsDiscountPlan {
  const discountCents = discountCentsForBalance(balance, resolved.amountCents, floorCents);
  return {
    amountCents: resolved.amountCents - discountCents,
    discountCents,
    pointsToRedeem: discountCents * POINTS_PER_CENT,
    discounted: discountCents > 0,
  };
}

/** Redemption entry for a completed discounted checkout. Idempotent per Stripe session id. */
export function redemptionEntry(userId: string, points: number, sessionId: string): PointsLedgerEntry | null {
  if (!userId || !sessionId || points <= 0) return null;
  return { userId, delta: -points, reason: "redeem", action: null, ref: sessionId };
}

/* ------------------------------------------------------------------ */
/* Checkout reservations (coordinator fix, Codex integration review)   */
/*                                                                     */
/* A discount computed from the live balance can be double-spent by    */
/* opening two discounted checkouts before either webhook lands. The  */
/* checkout route therefore RESERVES the points first (negative        */
/* ledger entry keyed by a reservation id): available balance drops    */
/* immediately, so a second checkout sees only what is left. The       */
/* webhook settles a reservation at completion (redeem + release),     */
/* an expired session releases it, and a reservation older than the    */
/* TTL stops counting even if its release never arrived, so points     */
/* can never be locked away permanently.                             */
/* ------------------------------------------------------------------ */

export const RESERVATION_TTL_MS = 24 * 60 * 60 * 1000;

export interface BalanceEntry {
  delta: number;
  reason?: string | null;
  ref?: string | null;
  created_at?: string | null;
}

/**
 * Spendable balance: raw ledger sum excluding the reservation system,
 * plus the deltas of reservations still active (unreleased and inside
 * the TTL). Pure, so the race logic is unit-testable.
 */
export function computeAvailablePointsBalance(entries: BalanceEntry[], now: Date = new Date()): number {
  const releasedRefs = new Set(
    entries.filter((e) => e.reason === "redeem_reserve_release" && e.ref).map((e) => e.ref as string),
  );
  let sum = 0;
  for (const e of entries) {
    const delta = Number.isFinite(e.delta) ? e.delta : 0;
    if (e.reason === "redeem_reserve") {
      if (e.ref && releasedRefs.has(e.ref)) continue; // already settled or released
      const created = e.created_at ? Date.parse(e.created_at) : NaN;
      if (Number.isFinite(created) && now.getTime() - created > RESERVATION_TTL_MS) continue; // stale: stops counting
      sum += delta;
    } else if (e.reason === "redeem_reserve_release") {
      continue; // counted through its reservation, never on its own
    } else {
      sum += delta;
    }
  }
  return sum;
}

/** Reservation entry written when a discounted checkout is created. Idempotent per reservation id. */
export function reservationEntry(userId: string, points: number, reservationId: string): PointsLedgerEntry | null {
  if (!userId || !reservationId || points <= 0) return null;
  return { userId, delta: -points, reason: "redeem_reserve", action: null, ref: reservationId };
}

/** Release entry that neutralizes a reservation. Idempotent per reservation id. */
export function reservationReleaseEntry(userId: string, points: number, reservationId: string): PointsLedgerEntry | null {
  if (!userId || !reservationId || points <= 0) return null;
  return { userId, delta: points, reason: "redeem_reserve_release", action: null, ref: reservationId };
}

/* ------------------------------------------------------------------ */
/* Storage layer (server only callers; fail graceful)                  */
/* ------------------------------------------------------------------ */

export interface PointsSummary {
  balance: number;
  completedActionIds: string[];
  actions: { id: string; label: string; points: number; hint: string; done: boolean }[];
}

async function serviceClient() {
  const { createServiceClient, isSupabaseConfigured } = await import("./supabase/server");
  if (!isSupabaseConfigured()) return null;
  return createServiceClient();
}

/** Build the completion snapshot from the real profile stores. Null when storage is unavailable. */
export async function loadProfileSnapshot(userId: string): Promise<ProfileCompletionSnapshot | null> {
  try {
    const sb = await serviceClient();
    if (!sb) return null;
    const [listingRes, profileRes] = await Promise.all([
      sb.from("artist_listings").select("name,bio,image_url,genre,city,website_url,booking_email,links").eq("owner_user_id", userId).maybeSingle(),
      sb.from("profiles").select("intake").eq("user_id", userId).maybeSingle(),
    ]);
    if (listingRes.error && profileRes.error) return null;
    const row = listingRes.data as Record<string, unknown> | null;
    const intakeRaw = (profileRes.data as { intake?: unknown } | null)?.intake;
    const intake = intakeRaw && typeof intakeRaw === "object" ? (intakeRaw as Partial<IntakeAnswers>) : null;
    return {
      listing: row
        ? {
            name: (row.name as string) ?? null,
            bio: (row.bio as string) ?? null,
            imageUrl: (row.image_url as string) ?? null,
            genre: (row.genre as string) ?? null,
            city: (row.city as string) ?? null,
            websiteUrl: (row.website_url as string) ?? null,
            bookingEmail: (row.booking_email as string) ?? null,
            links: (row.links as ArtistLinks) ?? null,
          }
        : null,
      intake,
    };
  } catch {
    return null;
  }
}

/**
 * Earn points for everything the profile currently completes, then read
 * the balance from the ledger. Returns null when the points tables are
 * absent (migration 034 unapplied) so callers hide the feature.
 */
export async function syncPointsAndBalance(userId: string): Promise<PointsSummary | null> {
  try {
    const sb = await serviceClient();
    if (!sb) return null;
    const snapshot = await loadProfileSnapshot(userId);
    if (!snapshot) return null;
    const completed = completedActionIds(snapshot);

    const existing = await sb.from("points_ledger").select("action").eq("user_id", userId).eq("reason", "earn");
    if (existing.error) return null; // table absent: hide, never fake a balance
    const already = (existing.data ?? []).map((r: { action?: string | null }) => r.action).filter(Boolean) as string[];

    const pending = pendingEarnEntries(userId, completed, already);
    if (pending.length > 0) {
      const { error } = await sb.from("points_ledger").insert(
        pending.map((e) => ({ user_id: e.userId, delta: e.delta, reason: e.reason, action: e.action, ref: e.ref })),
      );
      if (error) return null;
    }

    const ledger = await sb.from("points_ledger").select("delta").eq("user_id", userId);
    if (ledger.error) return null;
    const balance = computePointsBalance((ledger.data ?? []) as { delta: number }[]);
    const doneSet = new Set([...already, ...completed]);
    return {
      balance,
      completedActionIds: completed,
      actions: POINT_ACTIONS.map((a) => ({ ...a, done: doneSet.has(a.id) })),
    };
  } catch {
    return null;
  }
}

/** Balance only, without syncing earns. Null when storage is absent. */
export async function getPointsBalance(userId: string): Promise<number | null> {
  try {
    const sb = await serviceClient();
    if (!sb) return null;
    const { data, error } = await sb.from("points_ledger").select("delta").eq("user_id", userId);
    if (error) return null;
    return computePointsBalance((data ?? []) as { delta: number }[]);
  } catch {
    return null;
  }
}

/** Spendable balance (raw balance minus active checkout reservations). Null when storage is absent. */
export async function getAvailablePointsBalance(userId: string): Promise<number | null> {
  try {
    const sb = await serviceClient();
    if (!sb) return null;
    const { data, error } = await sb.from("points_ledger").select("delta, reason, ref, created_at").eq("user_id", userId);
    if (error) return null;
    return computeAvailablePointsBalance((data ?? []) as BalanceEntry[]);
  } catch {
    return null;
  }
}

async function insertLedgerEntry(entry: PointsLedgerEntry): Promise<boolean> {
  try {
    const sb = await serviceClient();
    if (!sb) return false;
    const { error } = await sb.from("points_ledger").insert({
      user_id: entry.userId, delta: entry.delta, reason: entry.reason, action: null, ref: entry.ref,
    });
    if (error && error.code !== "23505") return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Reserve points for a discounted checkout BEFORE the Stripe session is
 * created, so a second concurrent checkout cannot spend the same balance.
 * Fails (returns false) when the available balance no longer covers the
 * reservation; the caller then falls back to a full-price checkout.
 */
export async function reservePointsForCheckout(userId: string, points: number, reservationId: string): Promise<boolean> {
  const entry = reservationEntry(userId, points, reservationId);
  if (!entry) return false;
  const available = await getAvailablePointsBalance(userId);
  if (available === null || available < points) return false;
  return insertLedgerEntry(entry);
}

/** Release a reservation (session expired, or session creation failed). Idempotent. */
export async function releasePointsReservation(userId: string, points: number, reservationId: string): Promise<boolean> {
  const entry = reservationReleaseEntry(userId, points, reservationId);
  if (!entry) return false;
  return insertLedgerEntry(entry);
}

/**
 * Settle a reservation at checkout completion: record the redemption
 * (idempotent per session id) and release the reservation (idempotent
 * per reservation id). Net ledger effect is exactly one redemption.
 */
export async function settlePointsReservation(userId: string, points: number, sessionId: string, reservationId: string): Promise<boolean> {
  const redeem = redemptionEntry(userId, points, sessionId);
  if (!redeem) return false;
  const okRedeem = await insertLedgerEntry(redeem);
  const okRelease = await releasePointsReservation(userId, points, reservationId);
  return okRedeem && okRelease;
}

/**
 * Record a redemption at checkout completion (webhook path).
 * Idempotent per Stripe session id via the unique (reason, ref) index.
 * Returns false when storage is absent; the caller logs and moves on:
 * the discount already landed in Stripe, and no second redemption can
 * happen for the same session.
 */
export async function redeemPointsForSession(userId: string, points: number, sessionId: string): Promise<boolean> {
  const entry = redemptionEntry(userId, points, sessionId);
  if (!entry) return false;
  try {
    const sb = await serviceClient();
    if (!sb) return false;
    const { error } = await sb.from("points_ledger").insert({
      user_id: entry.userId, delta: entry.delta, reason: entry.reason, action: null, ref: entry.ref,
    });
    if (error && error.code !== "23505") return false;
    return true;
  } catch {
    return false;
  }
}
