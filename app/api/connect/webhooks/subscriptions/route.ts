import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripeClient, STRIPE_CONNECT_WEBHOOK_SECRET } from "@/lib/stripe-connect";
import { createServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/connect/webhooks/subscriptions
 *
 * Standard (non-thin) Stripe Webhook Receiver for platform subscriptions charged to Connected Accounts.
 *
 * For Stripe Connect V2 accounts:
 * - Subscriptions use `subscription.customer_account` (returns shape `acct_...`) rather than `.customer`.
 * - This endpoint tracks lifecycle state for creator subscriptions and customer billing portal actions.
 *
 * Supported Events:
 * - customer.subscription.updated (upgrades, downgrades, quantity changes, pause_collection)
 * - customer.subscription.deleted (cancellations)
 * - payment_method.attached
 * - payment_method.detached
 * - customer.updated
 * - customer.tax_id.created
 * - customer.tax_id.deleted
 * - customer.tax_id.updated
 * - billing_portal.configuration.created
 * - billing_portal.configuration.updated
 * - billing_portal.session.created
 */
export async function POST(req: NextRequest) {
  const stripe = getStripeClient();
  const secret = STRIPE_CONNECT_WEBHOOK_SECRET;

  if (!stripe || !secret) {
    console.warn("[connect/webhooks/subscriptions] STRIPE_CONNECT_WEBHOOK_SECRET is not configured.");
    return NextResponse.json(
      { error: "Subscription webhook endpoint is not configured." },
      { status: 400 },
    );
  }

  // 1. Read the RAW body string
  const rawBody = await req.text();
  const sigHeader = req.headers.get("stripe-signature") || "";

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, sigHeader, secret);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Invalid signature";
    console.error("[connect/webhooks/subscriptions] Signature verification failed:", msg);
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  // 2. Idempotency ledger check
  const sb = createServiceClient();
  try {
    const { error: idemError } = await sb
      .from("stripe_events")
      .insert({ event_id: event.id, type: event.type });

    if (idemError && idemError.code === "23505") {
      console.log(`[connect/webhooks/subscriptions] Duplicate event ${event.id} — skipping.`);
      return NextResponse.json({ received: true, duplicate: true });
    }
  } catch (dbErr) {
    console.warn("[connect/webhooks/subscriptions] Idempotency record warning:", dbErr);
  }

  // 3. Process events
  console.log(`[connect/webhooks/subscriptions] Handling ${event.type} (${event.id})`);

  try {
    switch (event.type) {
      // ----------------------------------------------------------------------
      // Subscription Updated (Tier changes, seat quantities, pause/resume)
      // ----------------------------------------------------------------------
      case "customer.subscription.updated": {
        const sub = event.data.object as any;
        // In V2 Connect, extract the account ID from customer_account:
        const accountId = sub.customer_account || sub.customer;
        const status = sub.status; // 'active', 'past_due', 'trialing', 'paused', etc.
        const priceId = sub.items?.data?.[0]?.price?.id;
        const quantity = sub.items?.data?.[0]?.quantity ?? 1;
        const cancelAtPeriodEnd = sub.cancel_at_period_end;
        const pauseCollection = sub.pause_collection;

        console.log(`[connect/webhooks/subscriptions] Subscription updated for account ${accountId}:`, {
          status,
          priceId,
          quantity,
          cancelAtPeriodEnd,
          isPaused: Boolean(pauseCollection),
        });

        // Update database record for this connected account's subscription
        if (accountId && typeof accountId === "string" && accountId.startsWith("acct_")) {
          await sb
            .from("connect_accounts")
            .update({
              subscription_status: status,
              subscription_price_id: priceId,
              updated_at: new Date().toISOString(),
            })
            .eq("stripe_account_id", accountId);
        } else {
          // TODO: If using a custom database, persist subscription status here:
          // db.connect_accounts.update({ subscription_status: status, accountId })
        }
        break;
      }

      // ----------------------------------------------------------------------
      // Subscription Deleted / Canceled
      // ----------------------------------------------------------------------
      case "customer.subscription.deleted": {
        const sub = event.data.object as any;
        const accountId = sub.customer_account || sub.customer;

        console.log(`[connect/webhooks/subscriptions] Subscription deleted for account: ${accountId}`);

        if (accountId && typeof accountId === "string" && accountId.startsWith("acct_")) {
          await sb
            .from("connect_accounts")
            .update({
              subscription_status: "canceled",
              updated_at: new Date().toISOString(),
            })
            .eq("stripe_account_id", accountId);
        }
        break;
      }

      // ----------------------------------------------------------------------
      // Payment Method Attached
      // ----------------------------------------------------------------------
      case "payment_method.attached": {
        const pm = event.data.object as Stripe.PaymentMethod;
        console.log(`[connect/webhooks/subscriptions] Payment method ${pm.id} attached to customer/account ${pm.customer}`);
        break;
      }

      // ----------------------------------------------------------------------
      // Payment Method Detached
      // ----------------------------------------------------------------------
      case "payment_method.detached": {
        const pm = event.data.object as Stripe.PaymentMethod;
        console.log(`[connect/webhooks/subscriptions] Payment method ${pm.id} detached.`);
        break;
      }

      // ----------------------------------------------------------------------
      // Customer Updated
      // ----------------------------------------------------------------------
      case "customer.updated": {
        const customer = event.data.object as any;
        const defaultPaymentMethod = customer.invoice_settings?.default_payment_method;
        console.log(`[connect/webhooks/subscriptions] Customer updated: default PM = ${defaultPaymentMethod}`);
        break;
      }

      // ----------------------------------------------------------------------
      // Tax IDs
      // ----------------------------------------------------------------------
      case "customer.tax_id.created":
      case "customer.tax_id.updated":
      case "customer.tax_id.deleted": {
        const taxId = event.data.object as Stripe.TaxId;
        console.log(`[connect/webhooks/subscriptions] Tax ID event (${event.type}): ${taxId.id} for customer ${taxId.customer}`);
        break;
      }

      // ----------------------------------------------------------------------
      // Billing Portal Sessions & Configurations
      // ----------------------------------------------------------------------
      case "billing_portal.configuration.created":
      case "billing_portal.configuration.updated": {
        const config = event.data.object as Stripe.BillingPortal.Configuration;
        console.log(`[connect/webhooks/subscriptions] Billing portal configuration ${config.id} ${event.type}`);
        break;
      }

      case "billing_portal.session.created": {
        const session = event.data.object as any;
        const accountId = session.customer_account || session.customer;
        console.log(`[connect/webhooks/subscriptions] Billing portal session created for account: ${accountId}`);
        break;
      }

      default:
        console.log(`[connect/webhooks/subscriptions] Unhandled subscription event: ${event.type}`);
    }
  } catch (err) {
    // Fail closed: return 200 once signature is validated
    console.error(
      `[connect/webhooks/subscriptions] Error processing event ${event.id}:`,
      err instanceof Error ? err.message : "unknown error",
    );
  }

  return NextResponse.json({ received: true });
}
