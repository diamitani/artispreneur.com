import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe, getWebhookSecret } from "@/lib/stripe";
import { createServiceClient } from "@/lib/supabase/server";

/**
 * POST /api/billing/webhook — Stripe event receiver (Phase 1).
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
 * Tables (migration 007, Worker A): stripe_events(event_id PK, type),
 * purchases(...), profiles(stripe_customer_id, stripe_subscription_id,
 * subscription_status, is_pro).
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
          const { error } = await sb
            .from("profiles")
            .update({
              stripe_customer_id: customerId,
              stripe_subscription_id: subscriptionId,
              subscription_status: "active",
              is_pro: true,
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
        const { error } = await sb
          .from("profiles")
          .update({ subscription_status: sub.status, is_pro: active })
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
          .update({ subscription_status: "canceled", is_pro: false })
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
