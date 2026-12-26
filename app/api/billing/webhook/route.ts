import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe, getWebhookSecret } from "@/lib/stripe";
import { isAiPlan } from "@/lib/ai/plans";
import { resolveSubscriptionTier } from "@/lib/stripe-tiers";
import { tierForProductSlug } from "@/lib/tiers";
import { createServiceClient } from "@/lib/supabase/server";
import { getCreditPack } from "@/lib/credits/pricing";
import { grantCreditPack } from "@/lib/credits/server";
import { getDownload } from "@/lib/downloads/catalog";
import { fulfillDownload } from "@/lib/downloads/server";
import { grantStorageAddonFromCheckout, isStorageAddonMetadata, syncStorageAddonSubscription } from "@/lib/storage/addons-server";

/**
 * POST /api/billing/webhook — Stripe event receiver.
 *
 * Contract:
 * - Raw body via req.text(); NO JSON parsing before signature verification.
 * - Missing webhook secret or bad signature -> 400.
 * - Idempotency: insert event.id into stripe_events first; unique-conflict
 *   -> 200 immediately (Stripe retried, already processed).
 * - Handler logic wrapped in try/catch. Unknown or intentionally skipped
 *   events return 200. A failed database write (profile tier, purchase
 *   row, subscription status) releases the stripe_events claim and returns
 *   500, so Stripe retries instead of the dedupe swallowing the retry. Every
 *   write in the switch is an idempotent upsert or set-to-value update, so a
 *   retry is safe.
 *
 * Tables (migrations 007/008): stripe_events(event_id PK, type),
 * purchases(...), profiles(tier, subscription_status, subscription_seats,
 * stripe_customer_id, stripe_subscription_id).
 *
 * Tier model: checkout metadata carries product_slug -> tier. Portal-driven
 * changes (upgrade/downgrade, seat changes) arrive as
 * customer.subscription.updated with no checkout session, so the tier is
 * re-derived from the subscription's line items every time.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function asStringId(
  value: string | { id: string } | null | undefined,
): string | null {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") return value.id ?? null;
  return null;
}

/** A database write the event depends on failed; Stripe must retry. */
class WebhookWriteError extends Error {}

function failWrite(context: string, message: string | undefined): never {
  throw new WebhookWriteError(`${context}: ${message ?? "unknown error"}`);
}

const NON_PRODUCT_CHECKOUT_KINDS = new Set(["connect_direct_charge", "connect_platform_subscription"]);

/**
 * Checkouts that are not Artispreneur product entitlements. Card setup,
 * connected-account direct charges, and the creator platform subscription
 * do not carry product_slug. They must not be logged as broken product
 * checkouts, and they must not grant a tier.
 */
function isOutsideProductCheckout(event: Stripe.Event, session: Stripe.Checkout.Session): boolean {
  if (session.mode === "setup") return true;
  if (event.account) return true;
  const kind = session.metadata?.kind;
  if (typeof kind === "string" && NON_PRODUCT_CHECKOUT_KINDS.has(kind)) return true;
  if (session.metadata?.purpose === "artispreneur_saved_card") return true;
  return false;
}

export async function POST(req: NextRequest) {
  const stripe = getStripe();
  const secret = getWebhookSecret();
  if (!stripe || !secret) {
    console.error("[billing/webhook] STRIPE_WEBHOOK_SECRET is not configured.");
    return NextResponse.json(
      { error: "Webhook endpoint not configured." },
      { status: 400 },
    );
  }

  // --- Signature verification on the RAW body ---
  const rawBody = await req.text();
  const sigHeader = req.headers.get("stripe-signature") ?? "";
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, sigHeader, secret);
  } catch (err) {
    console.error(
      "[billing/webhook] signature verification failed:",
      err instanceof Error ? err.message : "unknown error",
    );
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  // New AI plans have their own durable entitlement. Re-read Stripe for
  // out-of-order events; retry on DB failure rather than losing grants.
  try {
    let aiSubscriptionId: string | null = null;
    if (event.type.startsWith("customer.subscription.")) aiSubscriptionId = (event.data.object as Stripe.Subscription).id;
    if (event.type === "checkout.session.completed") {
      const checkout = event.data.object as Stripe.Checkout.Session;
      if (isAiPlan(checkout.metadata?.product_slug)) aiSubscriptionId = asStringId(checkout.subscription);
    }
    if (aiSubscriptionId && process.env.ARTISPRENEUR_AI_PLANS_ENABLED === "true") {
      const sub = await stripe.subscriptions.retrieve(aiSubscriptionId);
      const plan = sub.metadata?.product_slug;
      const userId = sub.metadata?.user_id;
      if (isAiPlan(plan)) {
        if (!userId || !/^[0-9a-f-]{36}$/i.test(userId)) return NextResponse.json({ error: "ai_subscription_identity_missing" }, { status: 500 });
        const { error } = await createServiceClient().rpc("ai_sync_subscription", {
          p_user_id: userId, p_plan: plan, p_status: sub.status,
          p_subscription_id: sub.id, p_customer_id: asStringId(sub.customer),
          p_created: sub.created,
        });
        if (error) return NextResponse.json({ error: "ai_subscription_sync_failed" }, { status: 500 });
        return NextResponse.json({ received: true });
      }
    }
  } catch { return NextResponse.json({ error: "subscription_sync_unavailable" }, { status: 500 }); }

  // Storage add-ons (lib/storage/plans.ts) are their own subscriptions and
  // never touch profiles.tier. Handled before the stripe_events dedupe like
  // credit packs: the upsert is idempotent per subscription id, and a failed
  // write returns 500 so Stripe retries.
  if (event.type === "checkout.session.completed" && isStorageAddonMetadata((event.data.object as Stripe.Checkout.Session).metadata)) {
    const result = await grantStorageAddonFromCheckout(createServiceClient(), event.data.object as Stripe.Checkout.Session);
    if (!result.ok) {
      console.error("[billing/webhook] storage add-on grant failed:", result.error);
      return NextResponse.json({ error: "storage_addon_grant_failed" }, { status: 500 });
    }
    return NextResponse.json({ received: true, ...(result.skipped ? { skipped: result.skipped } : {}) });
  }
  if (event.type.startsWith("customer.subscription.") && isStorageAddonMetadata((event.data.object as Stripe.Subscription).metadata)) {
    const eventSub = event.data.object as Stripe.Subscription;
    const deleted = event.type === "customer.subscription.deleted";
    let sub = eventSub;
    if (!deleted) {
      // Re-read Stripe so an out-of-order event can't resurrect a canceled add-on.
      try { sub = await stripe.subscriptions.retrieve(eventSub.id); }
      catch { return NextResponse.json({ error: "storage_addon_sync_unavailable" }, { status: 500 }); }
    }
    const result = await syncStorageAddonSubscription(createServiceClient(), sub, deleted || sub.status === "canceled");
    if (!result.ok) {
      console.error("[billing/webhook] storage add-on sync failed:", result.error);
      return NextResponse.json({ error: "storage_addon_sync_failed" }, { status: 500 });
    }
    return NextResponse.json({ received: true });
  }

  // Credit packs are granted before the stripe_events dedupe: the grant is
  // idempotent per checkout session in SQL, and a failed grant returns 500 so
  // Stripe retries instead of the dedupe swallowing the retry.
  if (event.type === "checkout.session.completed") {
    const checkout = event.data.object as Stripe.Checkout.Session;
    if (checkout.metadata?.kind === "credit_pack") {
      const pack = getCreditPack(checkout.metadata.pack_id);
      const userId = checkout.metadata.user_id;
      if (!pack || !userId || !/^[0-9a-f-]{36}$/i.test(userId)) {
        console.error(`[billing/webhook] credit pack session ${checkout.id} has bad metadata.`);
        return NextResponse.json({ received: true });
      }
      if (checkout.payment_status !== "paid") return NextResponse.json({ received: true, pending: true });
      // A signed event still needs the approved amount/currency and environment.
      // Never grant production wallet credits from a test-mode checkout.
      const expectedLive = process.env.STRIPE_SECRET_KEY?.startsWith("sk_live_") || process.env.STRIPE_SECRET_KEY?.startsWith("rk_live_");
      if (checkout.amount_total !== pack.priceCents || checkout.currency !== "usd" || checkout.livemode !== Boolean(expectedLive)) {
        return NextResponse.json({ error: "credit_payment_mismatch" }, { status: 400 });
      }

      try {
        await grantCreditPack(userId, pack, checkout.id);
      } catch {
        return NextResponse.json({ error: "credit_grant_failed" }, { status: 500 });
      }
      return NextResponse.json({ received: true });
    }
    if (checkout.metadata?.kind === "download") {
      const item = getDownload(checkout.metadata.sku);
      const userId = checkout.metadata.user_id;
      if (!item || !userId || !/^[0-9a-f-]{36}$/i.test(userId)) {
        console.error(`[billing/webhook] download session ${checkout.id} has bad metadata.`);
        return NextResponse.json({ received: true });
      }
      if (checkout.payment_status !== "paid") return NextResponse.json({ received: true, pending: true });
      try {
        await fulfillDownload({
          userId, item, sessionId: checkout.id, amountCents: checkout.amount_total ?? item.priceCents,
          email: checkout.customer_details?.email ?? checkout.customer_email ?? null,
        });
      } catch {
        return NextResponse.json({ error: "download_fulfillment_failed" }, { status: 500 });
      }
      return NextResponse.json({ received: true });
    }
  }

  // --- Idempotency: record the event first ---
  const sb = createServiceClient();
  const { error: idemError } = await sb
    .from("stripe_events")
    .insert({ event_id: event.id, type: event.type });
  const claimed = !idemError;
  if (idemError) {
    if (idemError.code === "23505") {
      console.log(`[billing/webhook] duplicate event ${event.id} — skipping.`);
      return NextResponse.json({ received: true, duplicate: true });
    }
    // Non-conflict insert failure: log and continue — the event was
    // signature-valid, so process it once rather than silently dropping it.
    console.error(
      `[billing/webhook] stripe_events insert failed for ${event.id}:`,
      idemError.message,
    );
  }

  // --- Handle the event. Never throw after the signature check. ---
  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (isOutsideProductCheckout(event, session)) break;
        const userId = session.metadata?.user_id;
        const productSlug = session.metadata?.product_slug;
        if (!userId || !productSlug) {
          console.error(
            `[billing/webhook] checkout.session.completed ${session.id} missing metadata (user_id/product_slug).`,
          );
          break;
        }
        if (session.mode === "payment") {
          const { error } = await sb.from("purchases").upsert(
            {
              user_id: userId,
              product_slug: productSlug,
              stripe_session_id: session.id,
              stripe_payment_intent_id: asStringId(session.payment_intent),
              amount_cents: session.amount_total ?? 0,
              currency: (session.currency ?? "usd").toLowerCase(),
              status: "completed",
            },
            { onConflict: "stripe_session_id" },
          );
          if (error) failWrite(`purchases upsert for session ${session.id}`, error.message);
        } else if (session.mode === "subscription") {
          // Never grant a paid tier on an unpaid checkout session: a
          // subscription-mode session can complete with payment_status
          // "unpaid" (failed first payment, subscription incomplete).
          // The tier is granted when payment succeeds — this event with
          // payment_status "paid"/"no_payment_required", or a later
          // subscription.updated to active.
          if (session.payment_status === "unpaid") {
            console.error(
              `[billing/webhook] checkout.session.completed ${session.id} unpaid — tier grant withheld until payment succeeds.`,
            );
            break;
          }
          const customerId = asStringId(session.customer);
          const subscriptionId = asStringId(session.subscription);
          // product_slug was allowlist-validated at checkout time.
          const tier = tierForProductSlug(productSlug);
          if (!tier) {
            console.error("[billing/webhook] refusing subscription entitlement for unknown product_slug.");
            break;
          }
          const { error } = await sb
            .from("profiles")
            .update({
              stripe_customer_id: customerId,
              stripe_subscription_id: subscriptionId,
              subscription_status: "active",
              tier,
              // Label: the seats bought at checkout (metadata set by our own
              // checkout route). Later changes arrive as subscription.updated.
              subscription_seats: tier === "label" ? Math.max(1, Math.floor(Number(session.metadata?.seats)) || 1) : 1,
            })
            .eq("user_id", userId);
          if (error) failWrite(`profiles tier update for checkout ${session.id}`, error.message);
          // Record the subscription's initial checkout in purchases, the
          // same way one-time payments are recorded above and RevenueCat
          // records INITIAL_PURCHASE. Until this was added, a live
          // All-Access checkout set the tier but left no purchase row.
          // Renewals are Stripe invoice events, not checkout sessions, so
          // this fires exactly once per subscription signup.
          const { error: purchaseError } = await sb.from("purchases").upsert(
            {
              user_id: userId,
              product_slug: productSlug,
              stripe_session_id: session.id,
              stripe_payment_intent_id: asStringId(session.payment_intent),
              amount_cents: session.amount_total ?? 0,
              currency: (session.currency ?? "usd").toLowerCase(),
              status: "completed",
            },
            { onConflict: "stripe_session_id" },
          );
          if (purchaseError) failWrite(`purchases upsert for subscription session ${session.id}`, purchaseError.message);
        }
        // --- WS4b: points redemption + referral earning ---
        // Points are consumed only now, when the discounted checkout
        // actually completed, keyed by session id (idempotent). The
        // referrer earns 20 percent of amount_total, which is the
        // amount ACTUALLY PAID after the points discount. Both helpers
        // fail graceful when migration 034 is not applied yet.
        if (session.payment_status === "paid" || session.payment_status === "no_payment_required") {
          const pointsRedeemed = Number(session.metadata?.points_redeemed ?? 0);
          if (pointsRedeemed > 0) {
            const reservationId = session.metadata?.points_reservation_id;
            if (reservationId) {
              // Coordinator fix: settle the checkout-time reservation
              // (redeem + release, each idempotent) so the points are
              // consumed exactly once for this session.
              const { settlePointsReservation } = await import("@/lib/points");
              const ok = await settlePointsReservation(userId, pointsRedeemed, session.id, reservationId);
              if (!ok) console.error(`[billing/webhook] points reservation settle failed for session ${session.id} (storage unavailable or duplicate).`);
            } else {
              const { redeemPointsForSession } = await import("@/lib/points");
              const ok = await redeemPointsForSession(userId, pointsRedeemed, session.id);
              if (!ok) console.error(`[billing/webhook] points redemption not recorded for session ${session.id} (storage unavailable or duplicate).`);
            }
          }
          const referrerId = session.metadata?.referred_by_user_id;
          if (referrerId && (session.amount_total ?? 0) > 0) {
            const { recordReferralEarning } = await import("@/lib/referral");
            await recordReferralEarning({
              referrerUserId: referrerId,
              referredUserId: userId,
              amountPaidCents: session.amount_total ?? 0,
              sessionId: session.id,
              paymentIntent: asStringId(session.payment_intent),
            });
          }
        }
        break;
      }

      case "checkout.session.expired": {
        // Coordinator fix: an expired discounted checkout releases its
        // points reservation so the balance is spendable again. The
        // reservation TTL (24h) is the backstop if this event is missed.
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.user_id;
        const reservationId = session.metadata?.points_reservation_id;
        const pointsRedeemed = Number(session.metadata?.points_redeemed ?? 0);
        if (userId && reservationId && pointsRedeemed > 0) {
          const { releasePointsReservation } = await import("@/lib/points");
          await releasePointsReservation(userId, pointsRedeemed, reservationId);
        }
        break;
      }

      case "charge.refunded": {
        // WS4b: a refunded payment earns the referrer nothing; reverse
        // any earning recorded for this payment intent, idempotently.
        const charge = event.data.object as Stripe.Charge;
        if ((charge.amount_refunded ?? 0) > 0) {
          const { reverseReferralEarningForPayment } = await import("@/lib/referral");
          await reverseReferralEarningForPayment(asStringId(charge.payment_intent));
        }
        break;
      }

      case "charge.dispute.closed": {
        // WS4b: a lost dispute (chargeback) reverses the referral
        // earning like a refund. A won dispute changes nothing.
        const dispute = event.data.object as Stripe.Dispute;
        if (dispute.status === "lost") {
          const { reverseReferralEarningForPayment } = await import("@/lib/referral");
          await reverseReferralEarningForPayment(asStringId(dispute.payment_intent));
        }
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        // customer.subscription.created fires before first payment
        // (status incomplete for Checkout subscriptions), so it must
        // never grant a tier on its own. Only sync when already
        // active/trialing (trial, or a recovered event for an active
        // subscription whose checkout.session.completed was lost).
        // NOTE: the live Stripe endpoint must also subscribe to
        // customer.subscription.created for this case to ever fire;
        // until then this case is a backstop, not the granting path.
        if (
          event.type === "customer.subscription.created" &&
          sub.status !== "active" &&
          sub.status !== "trialing"
        ) {
          break;
        }
        const active = sub.status === "active" || sub.status === "trialing";
        // Re-derive tier + seats from the live subscription: this covers
        // portal-driven upgrades/downgrades and Label seat changes, which
        // arrive with no checkout session.
        const resolved = await resolveSubscriptionTier(stripe, sub.id);
        const update: Record<string, unknown> = {
          subscription_status: sub.status,
        };
        if (resolved.tier) {
          update.tier = active ? resolved.tier : "free";
          update.subscription_seats = resolved.seats;
        } else {
          console.error(
            `[billing/webhook] could not resolve tier for subscription ${sub.id} — keeping stored tier.`,
          );
          if (!active) update.tier = "free";
        }
        const { error } = await sb
          .from("profiles")
          .update(update)
          .eq("stripe_subscription_id", sub.id);
        if (error) failWrite(`subscription sync for ${sub.id}`, error.message);
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const { error } = await sb
          .from("profiles")
          .update({
            subscription_status: "canceled",
            tier: "free",
            subscription_seats: 1,
          })
          .eq("stripe_subscription_id", sub.id);
        if (error) failWrite(`subscription.deleted sync for ${sub.id}`, error.message);
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        // Stripe v22: the subscription that generated the invoice lives under
        // invoice.parent.subscription_details.subscription.
        const parentDetails =
          invoice.parent?.type === "subscription_details"
            ? invoice.parent.subscription_details
            : null;
        const subscriptionId = asStringId(parentDetails?.subscription ?? null);
        const customerId = asStringId(invoice.customer);
        const update = { subscription_status: "past_due" };
        let error: { message: string } | null = null;
        if (subscriptionId) {
          ({ error } = await sb
            .from("profiles")
            .update(update)
            .eq("stripe_subscription_id", subscriptionId));
        } else if (customerId) {
          ({ error } = await sb
            .from("profiles")
            .update(update)
            .eq("stripe_customer_id", customerId));
        } else {
          console.error(
            `[billing/webhook] invoice.payment_failed ${invoice.id} has no subscription/customer reference.`,
          );
        }
        if (error) failWrite(`invoice.payment_failed sync for ${invoice.id}`, error.message);
        break;
      }

      default:
        console.log(`[billing/webhook] unhandled event type: ${event.type}`);
    }
  } catch (err) {
    // A write the event depends on failed (or Stripe/DB was unreachable).
    // Release the dedupe claim and answer 500 so Stripe retries; answering
    // 200 here would record the event as processed and lose the update.
    console.error(
      `[billing/webhook] handler error for event ${event.id} (${event.type}):`,
      err instanceof Error ? err.message : "unknown error",
    );
    if (claimed) {
      const { error: releaseError } = await sb.from("stripe_events").delete().eq("event_id", event.id);
      if (releaseError) {
        console.error(
          `[billing/webhook] could not release stripe_events claim for ${event.id}; the retry will be skipped as a duplicate:`,
          releaseError.message,
        );
      }
    }
    return NextResponse.json({ error: "webhook_processing_failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
