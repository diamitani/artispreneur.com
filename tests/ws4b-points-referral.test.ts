import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ALL_ACCESS_MINIMUM_CHECKOUT_CENTS,
  ALL_ACCESS_PRICE_CENTS,
  getProduct,
  ALL_ACCESS_SLUG,
  resolveCheckoutPrice,
} from "../lib/products";
import {
  MAX_EARNABLE_POINTS,
  MAX_POINTS_DISCOUNT_CENTS,
  POINT_ACTIONS,
  applyPointsDiscount,
  completedActionIds,
  computeAvailablePointsBalance,
  computePointsBalance,
  reservationEntry,
  reservationReleaseEntry,
  discountCentsForBalance,
  pendingEarnEntries,
  pointsForActions,
  pointsMonthlyFloorCents,
  redemptionEntry,
  statesEpkReady,
  statesProRegistration,
  type PointsLedgerEntry,
  type ProfileCompletionSnapshot,
} from "../lib/points";
import {
  REFERRAL_COOKIE_MAX_AGE_DAYS,
  computeReferralCreditBalance,
  decideReferralEarning,
  isValidReferralCode,
  referralCodeForUser,
  referralEarningCents,
  referralLinkForCode,
  referralPathForCode,
  reversalForEarning,
  shouldCaptureReferral,
  type ReferralEarningEntry,
} from "../lib/referral";

const FULL_LISTING = {
  name: "Jay Rivers",
  bio: "x".repeat(90),
  imageUrl: "https://example.com/photo.jpg",
  genre: "R&B",
  city: "Chicago",
  websiteUrl: "https://example.com",
  bookingEmail: "book@example.com",
  links: { instagram: "https://instagram.com/jay", spotify: "https://spotify.com/jay" },
};
const FULL_INTAKE = { careerStage: "Emerging", primaryGoal: "Release an EP", proStatus: "ASCAP", epkStatus: "EPK ready" };

/* ---------------- Points: earn table from real fields ---------------- */

test("points table is defined from real profile fields and can reach the cap", () => {
  const ids = POINT_ACTIONS.map((a) => a.id);
  for (const expected of ["listing_photo", "listing_bio", "listing_website", "listing_booking_email", "registration_pro", "epk_status"]) {
    assert.ok(ids.includes(expected), `missing action ${expected}`);
  }
  for (const key of ["instagram", "tiktok", "youtube", "spotify", "apple", "soundcloud"]) {
    assert.ok(ids.includes(`listing_link_${key}`), `missing link action ${key}`);
  }
  assert.ok(MAX_EARNABLE_POINTS >= MAX_POINTS_DISCOUNT_CENTS, "full discount must be reachable");
  assert.equal(MAX_POINTS_DISCOUNT_CENTS, 499);
});

test("completion detection reads listing and intake fields only", () => {
  const snapshot: ProfileCompletionSnapshot = { listing: FULL_LISTING, intake: FULL_INTAKE };
  const done = completedActionIds(snapshot);
  assert.ok(done.includes("listing_photo"));
  assert.ok(done.includes("listing_bio"));
  assert.ok(done.includes("listing_link_instagram"));
  assert.ok(done.includes("listing_link_spotify"));
  assert.ok(!done.includes("listing_link_tiktok"));
  assert.ok(done.includes("registration_pro"));
  assert.ok(done.includes("epk_status"));
  assert.equal(completedActionIds({ listing: null, intake: null }).length, 0);
  // Short bio does not earn the bio points.
  const shortBio = completedActionIds({ listing: { ...FULL_LISTING, bio: "too short" }, intake: null });
  assert.ok(!shortBio.includes("listing_bio"));
});

test("registration and EPK states reject none and unsure answers", () => {
  assert.equal(statesProRegistration("Not registered with a PRO"), false);
  assert.equal(statesProRegistration("unsure"), false);
  assert.equal(statesProRegistration("BMI"), true);
  assert.equal(statesProRegistration("Registered with ASCAP"), true);
  assert.equal(statesEpkReady("No EPK yet"), false);
  assert.equal(statesEpkReady("EPK complete"), true);
});

/* ---------------- Points: ledger idempotency ---------------- */

test("earn entries are idempotent per action per user", () => {
  const first = pendingEarnEntries("u1", ["listing_photo", "listing_bio"], []);
  assert.equal(first.length, 2);
  const second = pendingEarnEntries("u1", ["listing_photo", "listing_bio"], ["listing_photo", "listing_bio"]);
  assert.equal(second.length, 0);
  // Completing the same field twice in one pass earns once.
  const dup = pendingEarnEntries("u1", ["listing_photo", "listing_photo"], []);
  assert.equal(dup.length, 1);
  assert.equal(pointsForActions(["listing_photo", "listing_photo", "nope"]), 600);
});

test("balance is computed from ledger entries", () => {
  const entries: PointsLedgerEntry[] = [
    { userId: "u1", delta: 600, reason: "earn", action: "listing_photo" },
    { userId: "u1", delta: 800, reason: "earn", action: "listing_bio" },
    { userId: "u1", delta: -500, reason: "redeem", ref: "cs_1" },
  ];
  assert.equal(computePointsBalance(entries), 900);
  assert.equal(computePointsBalance([]), 0);
});

/* ---------------- Points: cap, floor, discount math ---------------- */

test("50 percent cap and 500 floor hold at every balance (monthly ladder)", () => {
  assert.equal(ALL_ACCESS_PRICE_CENTS, 999);
  assert.equal(ALL_ACCESS_MINIMUM_CHECKOUT_CENTS, 500);
  assert.equal(discountCentsForBalance(999999, 999), 499);
  assert.equal(discountCentsForBalance(1000, 999), 499);
  assert.equal(discountCentsForBalance(100, 999), 100);
  assert.equal(discountCentsForBalance(0, 999), 0);
  const plan = applyPointsDiscount({ amountCents: 999 }, 999999);
  assert.equal(plan.amountCents, 500);
  assert.equal(plan.discountCents, 499);
  assert.equal(plan.pointsToRedeem, 499);
  assert.ok(plan.amountCents >= ALL_ACCESS_MINIMUM_CHECKOUT_CENTS, "never below the floor");
});

test("monthly points floors hold per tier", () => {
  assert.equal(pointsMonthlyFloorCents("all-access"), 500);
  assert.equal(pointsMonthlyFloorCents("pro"), 10000);
  assert.equal(pointsMonthlyFloorCents("label"), 1250);
});

test("discount wraps resolveCheckoutPrice output, not the constants", () => {
  const resolved = resolveCheckoutPrice(getProduct(ALL_ACCESS_SLUG)!, "monthly")!;
  assert.equal(resolved.amountCents, 999);
  const plan = applyPointsDiscount(resolved, 2000);
  assert.equal(plan.amountCents, 500);
  assert.equal(plan.pointsToRedeem, 499);
});

test("redemption entry is keyed by session and rejects empty inputs", () => {
  assert.deepEqual(redemptionEntry("u1", 500, "cs_123"), {
    userId: "u1", delta: -500, reason: "redeem", action: null, ref: "cs_123",
  });
  assert.equal(redemptionEntry("u1", 0, "cs_123"), null);
  assert.equal(redemptionEntry("u1", 500, ""), null);
});

/* ---------------- Referral: codes, cookie, first touch ---------------- */

test("referral code is deterministic, valid, and per user", () => {
  const a = referralCodeForUser("user-a");
  assert.equal(a, referralCodeForUser("user-a"));
  assert.notEqual(a, referralCodeForUser("user-b"));
  assert.ok(isValidReferralCode(a));
  assert.ok(!isValidReferralCode("bogus"));
  assert.equal(referralPathForCode(a), `/ref/${a}`);
  assert.equal(referralLinkForCode(a, "https://www.artispreneur.com/"), `https://www.artispreneur.com/ref/${a}`);
});

test("first touch attribution wins over later touches", () => {
  assert.equal(REFERRAL_COOKIE_MAX_AGE_DAYS, 90);
  assert.equal(shouldCaptureReferral(null, referralCodeForUser("x")), true);
  assert.equal(shouldCaptureReferral(referralCodeForUser("first"), referralCodeForUser("second")), false);
  assert.equal(shouldCaptureReferral(null, "not-a-code"), false);
  assert.equal(shouldCaptureReferral(null, null), false);
});

/* ---------------- Referral: earning math and stacking ---------------- */

test("stacking: points discount first, then 20 percent on amount actually paid", () => {
  // Full price, no points: 999 -> referrer earns 200 ($2.00, 20% rounded).
  assert.equal(referralEarningCents(999), 200);
  // Max points: pays 500 -> referrer earns 100 ($1.00).
  const plan = applyPointsDiscount({ amountCents: 999 }, MAX_EARNABLE_POINTS);
  assert.equal(plan.amountCents, 500);
  assert.equal(referralEarningCents(plan.amountCents), 100);
  // Partial points stack independently of the referral rate.
  const partial = applyPointsDiscount({ amountCents: 999 }, 1000);
  assert.equal(referralEarningCents(partial.amountCents), 100);
});

test("self referral and refunded payments earn nothing", () => {
  assert.deepEqual(
    decideReferralEarning({ referrerUserId: "u1", referredUserId: "u1", amountPaidCents: 999 }),
    { ok: false, reason: "self_referral" },
  );
  assert.deepEqual(
    decideReferralEarning({ referrerUserId: "u1", referredUserId: "u2", amountPaidCents: 999, refunded: true }),
    { ok: false, reason: "refunded" },
  );
  assert.deepEqual(
    decideReferralEarning({ referrerUserId: "u1", referredUserId: "u2", amountPaidCents: 500 }),
    { ok: true, earningCents: 100 },
  );
  assert.equal(decideReferralEarning({ referrerUserId: null, referredUserId: "u2", amountPaidCents: 999 }).ok, false);
  assert.equal(decideReferralEarning({ referrerUserId: "u1", referredUserId: "u2", amountPaidCents: 0 }).ok, false);
});

/* ---------------- Referral: refund reversal ---------------- */

test("refund reversal negates the earning exactly once", () => {
  const earn: ReferralEarningEntry = {
    referrerUserId: "u1", referredUserId: "u2", deltaCents: 965,
    reason: "earn", ref: "cs_123", paymentIntent: "pi_123", status: "available",
  };
  const reversal = reversalForEarning(earn, [earn])!;
  assert.equal(reversal.deltaCents, -965);
  assert.equal(reversal.ref, "cs_123");
  assert.equal(computeReferralCreditBalance([earn, reversal]), 0);
  // Second reversal attempt is a no-op.
  assert.equal(reversalForEarning(earn, [earn, reversal]), null);
  // Nothing to reverse when there was no earning.
  assert.equal(reversalForEarning(null, []), null);
  assert.equal(reversalForEarning({ ...earn, deltaCents: 0 }, []), null);
});

/* ---------------- Graceful behavior and wiring ---------------- */

test("pure helpers never throw on missing or malformed storage shaped input", () => {
  assert.equal(computePointsBalance([{ delta: Number.NaN } as PointsLedgerEntry]), 0);
  assert.equal(computeReferralCreditBalance([{ deltaCents: Number.NaN } as ReferralEarningEntry]), 0);
  assert.equal(discountCentsForBalance(-50, 2000), 0);
  assert.equal(referralEarningCents(-1), 0);
});

test("migration 034 is service role only, idempotent, and matches the ledger design", () => {
  const sql = readFileSync(new URL("../supabase/migrations/034_points_referral.sql", import.meta.url), "utf8");
  for (const table of ["points_ledger", "referral_codes", "referrals", "referral_earnings"]) {
    assert.ok(sql.includes(`public.${table}`), `missing table ${table}`);
    assert.ok(sql.includes("if not exists"), "migration must be idempotent");
  }
  assert.ok(sql.includes("enable row level security"));
  assert.ok(sql.includes("revoke all"));
  assert.ok(sql.includes("to service_role"));
  assert.ok(sql.includes("points_ledger_earn_once"), "earn once unique index required");
  assert.ok(sql.includes("referral_earnings_ref_once"), "earn and reversal once unique index required");
  assert.ok(sql.includes("referrals_no_self"), "no self referral constraint required");
});

test("checkout and webhook carry the WS4b hooks", () => {
  const checkout = readFileSync(new URL("../app/api/billing/checkout/route.ts", import.meta.url), "utf8");
  assert.ok(checkout.includes("applyPointsDiscount"), "checkout must wrap the resolved price with points");
  assert.ok(checkout.includes("points_redeemed"), "checkout must pass points metadata to the webhook");
  assert.ok(checkout.includes("referred_by_user_id"), "checkout must pass referral metadata to the webhook");
  const webhook = readFileSync(new URL("../app/api/billing/webhook/route.ts", import.meta.url), "utf8");
  assert.ok(webhook.includes("redeemPointsForSession"), "webhook must consume points at completion");
  assert.ok(webhook.includes("recordReferralEarning"), "webhook must credit the referrer on amount paid");
  assert.ok(webhook.includes("charge.refunded"), "webhook must reverse on refund");
  assert.ok(webhook.includes("charge.dispute.closed"), "webhook must reverse on lost dispute");
  assert.ok(webhook.includes("reverseReferralEarningForPayment"), "reversal must go through the idempotent helper");
});

test("points reservations block the concurrent-checkout double-spend (coordinator fix)", () => {
  const now = new Date("2026-10-23T12:00:00Z");
  const fresh = new Date(now.getTime() - 60_000).toISOString();
  const stale = new Date(now.getTime() - 25 * 60 * 60 * 1000).toISOString();
  const earn = { delta: 1000, reason: "earn", ref: "earn:u1:x", created_at: fresh };

  // One active reservation: only the unreserved remainder is spendable,
  // so a second checkout cannot plan a discount on the same points.
  assert.equal(
    computeAvailablePointsBalance([earn, { delta: -500, reason: "redeem_reserve", ref: "r1", created_at: fresh }], now),
    500,
  );
  // Settled reservation (redeem + release pair): the redemption counts,
  // the release must not inflate the balance a second time.
  assert.equal(
    computeAvailablePointsBalance([
      earn,
      { delta: -500, reason: "redeem_reserve", ref: "r1", created_at: fresh },
      { delta: 500, reason: "redeem_reserve_release", ref: "r1", created_at: fresh },
      { delta: -500, reason: "redeem", ref: "cs_1", created_at: fresh },
    ], now),
    500,
  );
  // Released without purchase: full balance is spendable again.
  assert.equal(
    computeAvailablePointsBalance([
      earn,
      { delta: -500, reason: "redeem_reserve", ref: "r1", created_at: fresh },
      { delta: 500, reason: "redeem_reserve_release", ref: "r1", created_at: fresh },
    ], now),
    1000,
  );
  // Stale reservation (release never arrived): stops counting after the TTL.
  assert.equal(
    computeAvailablePointsBalance([earn, { delta: -500, reason: "redeem_reserve", ref: "r1", created_at: stale }], now),
    1000,
  );

  // Entry builders are signed, keyed, and refuse empty inputs.
  assert.deepEqual(reservationEntry("u1", 500, "r1"), {
    userId: "u1", delta: -500, reason: "redeem_reserve", action: null, ref: "r1",
  });
  assert.deepEqual(reservationReleaseEntry("u1", 500, "r1"), {
    userId: "u1", delta: 500, reason: "redeem_reserve_release", action: null, ref: "r1",
  });
  assert.equal(reservationEntry("u1", 0, "r1"), null);
  assert.equal(reservationReleaseEntry("u1", 500, ""), null);

  // Wiring: checkout reserves before creating the session and passes the
  // reservation id; the webhook settles on completion and releases on expiry.
  const checkout = readFileSync(new URL("../app/api/billing/checkout/route.ts", import.meta.url), "utf8");
  assert.ok(checkout.includes("reservePointsForCheckout"), "checkout must reserve points before session creation");
  assert.ok(checkout.includes("points_reservation_id"), "checkout must pass the reservation id in metadata");
  const webhook = readFileSync(new URL("../app/api/billing/webhook/route.ts", import.meta.url), "utf8");
  assert.ok(webhook.includes("settlePointsReservation"), "webhook must settle the reservation at completion");
  assert.ok(webhook.includes("checkout.session.expired"), "webhook must release reservations on session expiry");
});
