import { NextRequest, NextResponse } from "next/server";
import { parseAndRetrieveThinEvent, STRIPE_THIN_WEBHOOK_SECRET, getStripeClient } from "@/lib/stripe-connect";
import { createServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/connect/webhooks/thin
 *
 * Stripe Connect V2 Thin Event Webhook Receiver.
 *
 * Thin events contain minimal payload data:
 * - `id`: The event ID (e.g. evt_2...)
 * - `type`: The event type string
 * - `created`: ISO timestamp
 * - `object`: "v2.core.event"
 *
 * Handling Flow:
 * 1. Verify the signature against the raw body using `STRIPE_THIN_WEBHOOK_SECRET`.
 * 2. Parse the thin event.
 * 3. Retrieve the full event object via `stripeClient.v2.core.events.retrieve(thinEvent.id)`.
 * 4. Dispatch to specialized handlers for requirement & capability status updates.
 *
 * Stripe CLI Command for Local Testing:
 * ```bash
 * stripe listen --thin-events 'v2.core.account[requirements].updated,v2.core.account[.recipient].capability_status_updated,v2.core.account[configuration.merchant].capability_status_updated,v2.core.account[configuration.customer].capability_status_updated' --forward-thin-to http://localhost:3000/api/connect/webhooks/thin
 * ```
 */
export async function POST(req: NextRequest) {
  const stripe = getStripeClient();
  const secret = STRIPE_THIN_WEBHOOK_SECRET;

  if (!stripe || !secret) {
    console.warn(
      "[connect/webhooks/thin] STRIPE_THIN_WEBHOOK_SECRET or STRIPE_SECRET_KEY is not configured.",
    );
    return NextResponse.json(
      { error: "Thin webhook endpoint is not configured with signing secret." },
      { status: 400 },
    );
  }

  // 1. Read the RAW body string before any JSON parsing
  const rawBody = await req.text();
  const sigHeader = req.headers.get("stripe-signature") || "";

  let thinEvent;
  let fullEvent;

  try {
    // 2. Parse thin event & retrieve full event from Stripe V2 Core API
    const result = await parseAndRetrieveThinEvent(rawBody, sigHeader, secret);
    thinEvent = result.thinEvent;
    fullEvent = result.fullEvent;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Invalid thin webhook signature";
    console.error("[connect/webhooks/thin] Signature / Retrieval error:", msg);
    return NextResponse.json({ error: "Invalid signature or failed event retrieval." }, { status: 400 });
  }

  // 3. Idempotency check in Supabase stripe_events ledger
  const sb = createServiceClient();
  try {
    const { error: idemError } = await sb
      .from("stripe_events")
      .insert({ event_id: thinEvent.id, type: thinEvent.type });

    if (idemError && idemError.code === "23505") {
      // Event was already processed
      console.log(`[connect/webhooks/thin] Duplicate thin event ${thinEvent.id} — skipping.`);
      return NextResponse.json({ received: true, duplicate: true });
    }
  } catch (dbErr) {
    console.warn("[connect/webhooks/thin] Idempotency record warning:", dbErr);
  }

  // 4. Handle V2 event types
  console.log(`[connect/webhooks/thin] Processing ${thinEvent.type} (ID: ${thinEvent.id})`);

  try {
    const relatedAccountId =
      fullEvent?.related_object?.id ||
      fullEvent?.context ||
      thinEvent.related_object?.id;

    switch (thinEvent.type) {
      // ----------------------------------------------------------------------
      // Account Requirements Updated
      // ----------------------------------------------------------------------
      case "v2.core.account[requirements].updated": {
        const requirements = fullEvent?.data?.requirements || fullEvent?.requirements;
        console.log(
          `[connect/webhooks/thin] Requirements updated for account: ${relatedAccountId}`,
          requirements?.summary,
        );

        // Action: Check if any new documents, identity info, or bank details are required
        const deadlineStatus = requirements?.summary?.minimum_deadline?.status;
        const currentlyDue = requirements?.currently_due || [];
        const pastDue = requirements?.past_due || [];

        if (currentlyDue.length > 0 || pastDue.length > 0) {
          console.warn(
            `[connect/webhooks/thin] Account ${relatedAccountId} has pending requirements:`,
            { currentlyDue, pastDue, deadlineStatus },
          );
          // TODO: Send notification / email to the creator to complete verification on their dashboard
        }
        break;
      }

      // ----------------------------------------------------------------------
      // Merchant Capability Status Updated (e.g. card_payments: active / inactive)
      // ----------------------------------------------------------------------
      case "v2.core.account[configuration.merchant].capability_status_updated": {
        const merchantConfig = fullEvent?.data?.configuration?.merchant || fullEvent?.configuration?.merchant;
        const cardPaymentsStatus = merchantConfig?.capabilities?.card_payments?.status;
        console.log(
          `[connect/webhooks/thin] Merchant capability updated for ${relatedAccountId}: card_payments = ${cardPaymentsStatus}`,
        );

        if (cardPaymentsStatus === "active") {
          console.log(`[connect/webhooks/thin] Account ${relatedAccountId} is now READY to process charges!`);
        } else {
          console.warn(`[connect/webhooks/thin] Account ${relatedAccountId} card_payments is ${cardPaymentsStatus}`);
        }
        break;
      }

      // ----------------------------------------------------------------------
      // Customer Capability Status Updated
      // ----------------------------------------------------------------------
      case "v2.core.account[configuration.customer].capability_status_updated": {
        const customerConfig = fullEvent?.data?.configuration?.customer || fullEvent?.configuration?.customer;
        console.log(
          `[connect/webhooks/thin] Customer capability updated for ${relatedAccountId}:`,
          customerConfig,
        );
        break;
      }

      // ----------------------------------------------------------------------
      // Recipient Capability Status Updated (e.g. transfers / payouts)
      // ----------------------------------------------------------------------
      case "v2.core.account[.recipient].capability_status_updated": {
        const recipientConfig = fullEvent?.data?.configuration?.recipient || fullEvent?.configuration?.recipient;
        console.log(
          `[connect/webhooks/thin] Recipient/payout capability updated for ${relatedAccountId}:`,
          recipientConfig,
        );
        break;
      }

      default:
        console.log(`[connect/webhooks/thin] Unhandled V2 thin event type: ${thinEvent.type}`);
    }
  } catch (err) {
    // Fail closed with 200 after valid signature to prevent endless Stripe retries
    console.error(
      `[connect/webhooks/thin] Error handling thin event ${thinEvent.id}:`,
      err instanceof Error ? err.message : "unknown error",
    );
  }

  return NextResponse.json({ received: true });
}
