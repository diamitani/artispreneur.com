import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe, getWebhookSecret } from "@/lib/stripe";
import { isAiPlan } from "@/lib/ai/plans";
import { resolveSubscriptionTier } from "@/lib/stripe-tiers";
import { tierForProductSlug } from "@/lib/tiers";
import { createServiceClient } from "@/lib/supabase/server";

/**
 * POST /api/billing/webhook — Stripe event receiver.
 *
 * Contract:
 * - Raw body via req.text(); NO JSON parsing before signature verification.
 * - Missing webhook secret or bad signature -> 400.
 * - Idempotency: insert event.id into stripe_events first; unique-conflict
 *   -> 200 immediately (Stripe retried, already processed).
 * - Handler logic wrapped in try/catch; ALWAYS return 200 for
 *   signature-valid events (even unknown types). Never throw after the
 *   signature check (fail closed).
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
        const { error } = await createServiceClient().from("user_ai_subscriptions").upsert({
          user_id: userId, plan, status: sub.status, stripe_subscription_id: sub.id,
          stripe_customer_id: asStringId(sub.customer), updated_at: new Date().toISOString(),
        }, { onConflict: "user_id" });
        if (error) return NextResponse.json({ error: "ai_subscription_sync_failed" }, { status: 500 });
        return NextResponse.json({ received: true });
      }
    }
  } catch { return NextResponse.json({ error: "subscription_sync_unavailable" }, { status: 500 }); }

  // --- Idempotency: record the event first ---
  const sb = createServiceClient();
  const { error: idemError } = await sb
    .from("stripe_events")
    .insert({ event_id: event.id, type: event.type });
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
          if (error) {
            console.error(
              `[billing/webhook] purchases upsert failed for session ${session.id}:`,
              error.message,
            );
          }
        } else if (session.mode === "subscription") {
          const customerId = asStringId(session.customer);
          const subscriptionId = asStringId(session.subscription);
          // product_slug was allowlist-validated at checkout time.
          const tier = tierForProductSlug(productSlug) ?? "all_access";
          if (!tierForProductSlug(productSlug)) {
            console.error(
              `[billing/webhook] subscription checkout for user ${userId} has unknown product_slug "${productSlug}" — defaulting tier to all_access.`,
            );
          }
          const { error } = await sb
            .from("profiles")
            .update({
              stripe_customer_id: customerId,
              stripe_subscription_id: subscriptionId,
              subscription_status: "active",
              tier,
              // Label starts at 1 seat; the roster dashboard syncs the
              // Stripe quantity (and this column) on every add/remove.
              subscription_seats: 1,
            })
            .eq("user_id", userId);
          if (error) {
            console.error(
              `[billing/webhook] profiles update failed for user ${userId}:`,
              error.message,
            );
          }
        }
        break;
      }

      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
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
        if (error) {
          console.error(
            `[billing/webhook] subscription.updated sync failed for ${sub.id}:`,
            error.message,
          );
        }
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
        if (error) {
          console.error(
            `[billing/webhook] subscription.deleted sync failed for ${sub.id}:`,
            error.message,
          );
        }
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
        if (error) {
          console.error(
            `[billing/webhook] invoice.payment_failed sync failed for ${invoice.id}:`,
            error.message,
          );
        }
        break;
      }

      default:
        console.log(`[billing/webhook] unhandled event type: ${event.type}`);
    }
  } catch (err) {
    // Fail closed: signature was valid, so acknowledge — never throw here.
    console.error(
      `[billing/webhook] handler error for event ${event.id} (${event.type}):`,
      err instanceof Error ? err.message : "unknown error",
    );
  }

  return NextResponse.json({ received: true });
}
