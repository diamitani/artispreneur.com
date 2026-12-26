import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStripe, STRIPE_CONFIGURED } from "@/lib/stripe";
import { getProfile } from "@/lib/entitlements";
import { createServiceClient, getRequestUser } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { trackAndFlush } from "@/lib/analytics/posthog-server";
import { LABEL_SEAT_LOOKUP_KEY, isSyncedPriceOnlyTier, lookupKeyForSubscriptionSlug, priceIdForLookupKey, priceMatchesAmount } from "@/lib/stripe-prices";
// Product allowlist (Worker C owns lib/products.ts):
//   resolveProductSlug(slug) -> canonical slug (marketing slugs map to products)
//   getProduct(slug) -> Product | undefined
//   Product: { slug, name, billingModel: "one-time" | "subscription",
//              stripePriceId: string | null, amountCents, currency }
import { isAiPlan } from "@/lib/ai/plans";
import { labelCheckoutEnabled } from "@/lib/roster/flags";
import { LABEL_MAX_SEATS, LABEL_MIN_SEATS } from "@/lib/roster/model";
import { ALL_ACCESS_SLUG, DIRECTORY_DOWNLOAD_SLUG, LABEL_PRICE_CENTS, LABEL_SLUG, PRO_SLUG, getProduct, isFreeSkillProduct, isPurchasableProduct, resolveCheckoutPrice, resolveProductSlug } from "@/lib/products";

/**
 * POST /api/billing/checkout — create a Stripe Checkout Session for a product.
 *
 * Body: { slug, billingCadence? } — product slug, resolved through the
 * local allowlist. Ladder tiers (All-Access $20/mo, Pro $200/mo) accept
 * billingCadence "monthly" only (or no cadence, which defaults to
 * monthly); an "annual" request is rejected with 400 and never falls
 * back to any annual price, because no annual price exists.
 * Auth required (mirrors /api/services/run). Subscription products
 * use mode 'subscription'; everything else uses 'payment'.
 * Entitlements are granted by the webhook (/api/billing/webhook), never here.
 *
 * LADDER SAFETY: All-Access and Pro are synced-price-only. The route
 * charges the env Stripe price ID or the synced lookup-key price, and
 * when neither exists it returns 503 ("checkout unavailable for that
 * tier until its Stripe price exists") without calling Stripe — it
 * never falls back to inline price_data for these tiers. Inline
 * price_data survives only for non-ladder products (one-time items and
 * legacy AI plans) at their canonical amounts.
 */

const CheckoutSchema = z.object({
  slug: z.string().min(1, "slug is required").max(80),
  billingCadence: z.enum(["monthly", "annual"]).optional(),
  /** Label only: how many artist seats to buy. */
  seats: z.number().int().optional(),
});

export async function POST(req: NextRequest) {
  // --- Auth (mirrors /api/services/run) ---
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required. Sign in to check out." },
      { status: 401 },
    );
  }
  const rate = await checkEndpointRateLimit(user.id, "billing-checkout");
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit exceeded (${rate.window} window). Try again in ${rate.retryAfterSeconds}s.`,
      },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  let parsed;
  try {
    parsed = CheckoutSchema.safeParse(await req.json());
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  // --- Resolve the product through the allowlist ---
  const slug = resolveProductSlug(parsed.data.slug);
  const product = getProduct(slug);
  if (!product) {
    return NextResponse.json(
      { error: `Unknown product: ${parsed.data.slug}` },
      { status: 404 },
    );
  }

  if (slug === DIRECTORY_DOWNLOAD_SLUG) {
    return NextResponse.json({ error: "Directory contacts and CSV are free for signed-in artists. Open the directory from your workspace." }, { status: 400 });
  }
  if (slug === LABEL_SLUG) {
    if (!labelCheckoutEnabled()) return NextResponse.json({ error: "Label roster features are not available for purchase yet." }, { status: 503 });
    return labelSeatCheckout(req, user, parsed.data.seats);
  }

  // Planned products (Label above, per-release campaign, any future
  // waitlist entry) never reach Stripe.
  if (!isPurchasableProduct(product)) {
    return NextResponse.json({ error: `${product.name} is not available for purchase yet.` }, { status: 503 });
  }

  // --- Free marketplace skills: no checkout — run from the workspace ---
  if (isFreeSkillProduct(product)) {
    return NextResponse.json(
      { error: "This skill is free for members — run it from your workspace." },
      { status: 400 },
    );
  }

  // --- Fail safe when Stripe is not configured ---
  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json(
      { error: "Payments not configured yet." },
      { status: 503 },
    );
  }

  if (isAiPlan(slug) && process.env.ARTISPRENEUR_AI_PLANS_ENABLED !== "true") return NextResponse.json({ error: "New AI subscriptions are not enabled yet." }, { status: 503 });
  const isSubscription = product.billingModel === "subscription";
  const mode = isSubscription ? "subscription" : "payment";

  // Ladder tiers are monthly only: an annual cadence request has no
  // variant and is rejected outright — never silently remapped to a
  // monthly price and never resolved to any annual price (none exists).
  if ((slug === ALL_ACCESS_SLUG || slug === PRO_SLUG) && parsed.data.billingCadence === "annual") {
    return NextResponse.json(
      { error: `${product.name} is billed monthly. There is no annual ${product.name} plan.` },
      { status: 400 },
    );
  }

  // Single checkout amount resolution (lib/products.ts). WS4b wraps this
  // helper for points and referral discounts; nothing else may compute
  // a checkout amount for a product.
  const resolved = resolveCheckoutPrice(product, parsed.data.billingCadence);
  if (!resolved) {
    return NextResponse.json(
      { error: "That billing option is not available for this product." },
      { status: 400 },
    );
  }

  // Prices synced by `npm run stripe:sync` carry product metadata.slug, which
  // lets the webhook resolve the tier from the subscription itself.
  // Resolution order for every product: env Stripe price ID, then the
  // synced lookup-key price (ladder tiers only). Ladder tiers are
  // synced-price-only: when neither exists, checkout is UNAVAILABLE
  // for that tier (503, no Stripe call, no charge) until its Stripe
  // price is created — see .sprint/STRIPE-PRICES-TO-CREATE.md. The
  // inline price_data fallback below runs ONLY for non-ladder
  // products, at their canonical amounts.
  const ladderLookupKey = lookupKeyForSubscriptionSlug(slug);
  const syncedPrice = resolved.stripePriceId ?? (
    ladderLookupKey ? await priceIdForLookupKey(stripe, ladderLookupKey) : null
  );
  if (isSyncedPriceOnlyTier(slug) && !syncedPrice) {
    return NextResponse.json(
      { error: `${product.name} checkout is not available yet: its Stripe price has not been created. Please try again later.` },
      { status: 503 },
    );
  }
  // Display == checkout: a ladder tier is only sold when its Stripe price is
  // exactly the amount we advertise (a stale price after a price change waits
  // for `npm run stripe:sync` instead of charging the wrong amount).
  if (isSyncedPriceOnlyTier(slug) && syncedPrice && !(await priceMatchesAmount(stripe, syncedPrice, resolved.amountCents))) {
    return NextResponse.json(
      { error: `${product.name} checkout is being updated to the new price. Please try again shortly.` },
      { status: 503 },
    );
  }
  const recurringInterval = resolved.interval ?? "month";
  let lineItem = syncedPrice
    ? { price: syncedPrice, quantity: 1 }
    : {
        price_data: {
          currency: (product.currency ?? "usd").toLowerCase(),
          product_data: { name: product.name },
          unit_amount: resolved.amountCents,
          ...(isSubscription ? { recurring: { interval: recurringInterval } } : {}),
        },
        quantity: 1,
      };

  // --- WS4b points discount + referral attribution (All-Access only) ---
  // Points wrap resolveCheckoutPrice: the discount is computed on the
  // resolved amount, never below ALL_ACCESS_MINIMUM_CHECKOUT_CENTS
  // ($10.00, half the $20/mo price). When a discount lands, the line
  // item switches to inline price data at the discounted amount; this
  // is the ONLY inline path for a ladder tier, it runs only after the
  // synced-price gate above passed (so the tier is live), and its
  // amount derives from the resolved monthly amount — never from a
  // retired price. No Stripe coupon object is needed. Points are NOT consumed here:
  // the webhook records the redemption on checkout completion, keyed
  // by session id, so an abandoned checkout consumes nothing. When
  // points storage is absent (migration 034 unapplied), the checkout
  // proceeds at full price with no points metadata.
  let effectiveAmountCents = resolved.amountCents;
  const ws4bMetadata: Record<string, string> = {};
  // Coordinator fix (Codex integration review): a discounted checkout
  // RESERVES its points before the Stripe session exists, so opening a
  // second discounted checkout cannot spend the same balance twice. The
  // webhook settles the reservation; expiry or a failed session creation
  // releases it. Held here so the session-creation catch can release.
  let pointsReservationId: string | null = null;
  let pointsReservationPoints = 0;
  if (slug === ALL_ACCESS_SLUG) {
    try {
      const { syncPointsAndBalance, applyPointsDiscount, getAvailablePointsBalance, reservePointsForCheckout } = await import("@/lib/points");
      const summary = await syncPointsAndBalance(user.id);
      if (summary && summary.balance > 0) {
        const available = (await getAvailablePointsBalance(user.id)) ?? summary.balance;
        const plan = applyPointsDiscount(resolved, available);
        if (plan.discounted) {
          const reservationId = crypto.randomUUID();
          const reserved = await reservePointsForCheckout(user.id, plan.pointsToRedeem, reservationId);
          if (reserved) {
            pointsReservationId = reservationId;
            pointsReservationPoints = plan.pointsToRedeem;
            effectiveAmountCents = plan.amountCents;
            lineItem = {
              price_data: {
                currency: (product.currency ?? "usd").toLowerCase(),
                product_data: { name: product.name },
                unit_amount: plan.amountCents,
                recurring: { interval: recurringInterval },
              },
              quantity: 1,
            };
            ws4bMetadata.points_redeemed = String(plan.pointsToRedeem);
            ws4bMetadata.points_discount_cents = String(plan.discountCents);
            ws4bMetadata.points_reservation_id = reservationId;
          }
          // Not reserved (a concurrent checkout holds the balance): fall
          // through at full price. The artist keeps their points.
        }
      }
    } catch {
      // Points unavailable: full price checkout, points untouched.
    }
    try {
      const { REFERRAL_COOKIE_NAME, getStoredReferrer, recordReferralAttribution } = await import("@/lib/referral");
      let referrerId = await getStoredReferrer(user.id);
      const refCookie = req.cookies.get(REFERRAL_COOKIE_NAME)?.value;
      if (!referrerId && refCookie) {
        referrerId = await recordReferralAttribution({ referredUserId: user.id, referralCode: refCookie, source: "checkout" });
      }
      if (referrerId && referrerId !== user.id) {
        ws4bMetadata.referred_by_user_id = referrerId;
      }
    } catch {
      // Referral unavailable: checkout proceeds without attribution.
    }
  }

  const origin = req.nextUrl.origin;

  try {
    const session = await stripe.checkout.sessions.create({
      mode,
      line_items: [lineItem],
      // Redeem Stripe-validated codes only for the supported All-Access plan.
      // A fully discounted subscription needs no card; ordinary totals still do.
      // Promotion codes are disabled when a WS4b points discount already
      // applied: stacking a promo on the discounted inline price could push
      // the total below the ALL_ACCESS_MINIMUM_CHECKOUT_CENTS floor ($10.00).
      ...(slug === ALL_ACCESS_SLUG ? {
        allow_promotion_codes: effectiveAmountCents >= resolved.amountCents,
        payment_method_collection: "if_required" as const,
      } : {}),
      metadata: { user_id: user.id, product_slug: product.slug, ...(resolved.cadence ? { billing_cadence: resolved.cadence } : {}), ...ws4bMetadata },
      ...(isSubscription ? { subscription_data: { metadata: { user_id: user.id, product_slug: product.slug, ...(resolved.cadence ? { billing_cadence: resolved.cadence } : {}), ...ws4bMetadata } } } : {}),
      ...(user.email ? { customer_email: user.email } : {}),
      success_url: `${origin}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/billing/cancel`,
    });
    await trackAndFlush(user.id, "checkout_started", {
      product_slug: product.slug,
      mode,
      amount_cents: effectiveAmountCents ?? null,
      billing_cadence: resolved.cadence ?? null,
      currency: (product.currency ?? "usd").toLowerCase(),
    });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[billing/checkout] session creation failed:", message);
    // The session never existed, so its points reservation must not stand.
    if (pointsReservationId) {
      try {
        const { releasePointsReservation } = await import("@/lib/points");
        await releasePointsReservation(user.id, pointsReservationPoints, pointsReservationId);
      } catch {
        // Release is best-effort here; the reservation TTL frees the
        // points within 24 hours even if this write fails.
      }
    }
    return NextResponse.json(
      { error: "Could not start checkout. Please try again." },
      { status: 502 },
    );
  }
}

/**
 * Label seats: a monthly subscription with one unit per artist seat. Off until
 * LABEL_CHECKOUT_ENABLED is set. Same safety policy as the other tiers: the
 * synced Stripe price must exist and equal the advertised amount, or nothing
 * is sold. The webhook records the seats; later changes come from Stripe.
 */
async function labelSeatCheckout(req: NextRequest, user: { id: string; email?: string }, seats: number | undefined) {
  if (seats === undefined || seats < LABEL_MIN_SEATS || seats > LABEL_MAX_SEATS) {
    return NextResponse.json({ error: `Choose between ${LABEL_MIN_SEATS} and ${LABEL_MAX_SEATS} artist seats.` }, { status: 422 });
  }
  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "Payments not configured yet." }, { status: 503 });

  // A second subscription would leave the first one billing. Fail closed: if the
  // current plan can't be read, don't sell.
  const profile = await getProfile(createServiceClient(), user.id);
  if (!profile) return NextResponse.json({ error: "Your plan couldn't be checked. Please try again." }, { status: 503 });
  if (profile.tier !== "free") {
    return NextResponse.json({ error: "You already have a paid plan. Email us and we'll move you to Label without charging you twice." }, { status: 409 });
  }

  const price = await priceIdForLookupKey(stripe, LABEL_SEAT_LOOKUP_KEY);
  if (!price || !(await priceMatchesAmount(stripe, price, LABEL_PRICE_CENTS))) {
    return NextResponse.json({ error: "Label checkout is not available yet. Please try again later." }, { status: 503 });
  }
  const metadata = { user_id: user.id, product_slug: LABEL_SLUG, billing_cadence: "monthly", seats: String(seats) };
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price, quantity: seats }],
      metadata,
      subscription_data: { metadata },
      ...(user.email ? { customer_email: user.email } : {}),
      success_url: `${req.nextUrl.origin}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.nextUrl.origin}/billing/cancel`,
    });
    await trackAndFlush(user.id, "checkout_started", { product_slug: LABEL_SLUG, mode: "subscription", amount_cents: seats * LABEL_PRICE_CENTS, billing_cadence: "monthly", currency: "usd" });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("[billing/checkout] label session creation failed:", err instanceof Error ? err.message : "Unknown error");
    return NextResponse.json({ error: "Could not start checkout. Please try again." }, { status: 502 });
  }
}
