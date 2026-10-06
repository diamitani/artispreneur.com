import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { SEED_MARKETPLACE_SERVICES, calculateServiceEconomics, ArtistServiceItem } from "@/lib/artist-economy";
import { createDirectChargeCheckoutSession, getStripeClient } from "@/lib/stripe-connect";
import { createServiceClient, getRequestUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteParams {
  params: {
    id: string;
  };
}

const BookServiceSchema = z.object({
  buyerEmail: z.string().email(),
  buyerName: z.string().min(1).optional(),
  units: z.number().int().positive().default(1), // Hours for studio, verses for features, 1 for fixed beats
  projectBpm: z.string().optional(),
  projectKey: z.string().optional(),
  audioReferenceUrl: z.string().url().optional(),
  briefNotes: z.string().min(10, "Please provide brief notes/instructions for the artist"),
  acceptSplitTerms: z.boolean().default(true),
});

/**
 * POST /api/economy/services/[id]/book
 *
 * Books an artist service by creating a Direct Charge Stripe Hosted Checkout Session.
 * Directs funds to the artist's Stripe Connect account while collecting a platform application fee (10%).
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = params;
    const user = await getRequestUser();
    const buyerUserId = user?.id || null;

    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = BookServiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 422 },
      );
    }

    const {
      buyerEmail,
      buyerName,
      units,
      projectBpm,
      projectKey,
      audioReferenceUrl,
      briefNotes,
      acceptSplitTerms,
    } = parsed.data;

    // 1. Locate the service in live DB or seed catalog
    let service: ArtistServiceItem | null = null;

    try {
      const sb = createServiceClient();
      const { data } = await sb.from("artist_services").select("*").eq("id", id).single();
      if (data) {
        service = {
          id: data.id,
          userId: data.user_id,
          stripeAccountId: data.stripe_account_id,
          artistName: data.title.split(" - ")[0] || "Artispreneur Pro",
          title: data.title,
          category: data.category,
          subcategory: data.subcategory,
          description: data.description,
          priceCents: data.price_cents,
          currency: data.currency,
          pricingUnit: data.pricing_unit,
          turnaroundDays: data.turnaround_days,
          revisionsIncluded: data.revisions_included,
          deliverables: data.deliverables || [],
          requirementsPrompt: data.requirements_prompt,
          splitSheetPercentage: data.split_sheet_percentage ? Number(data.split_sheet_percentage) : 0,
          location: data.location,
          isActive: data.is_active,
          createdAt: data.created_at,
        };
      }
    } catch (dbErr) {
      // Fallback to seed catalog
    }

    if (!service) {
      service = SEED_MARKETPLACE_SERVICES.find((s) => s.id === id) || null;
    }

    if (!service) {
      return NextResponse.json({ error: `Service with ID ${id} not found.` }, { status: 404 });
    }

    // 2. Calculate Economics (Total Price & 10% Platform Fee)
    const totalAmountCents = service.priceCents * units;
    const { applicationFeeCents, sellerPayoutCents } = calculateServiceEconomics(totalAmountCents, 10);

    const stripe = getStripeClient();
    const origin = req.nextUrl.origin;
    const successUrl = `${origin}/economy/orders/confirmed?service_id=${service.id}&session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${origin}/marketplace`;

    if (!stripe) {
      // Return demo checkout URL when running in offline dev mode
      return NextResponse.json({
        sessionId: "cs_mock_economy_" + Date.now(),
        url: `${origin}/economy/orders/confirmed?service_id=${service.id}&session_id=cs_mock_economy_${Date.now()}&demo=true`,
        totalAmountCents,
        applicationFeeCents,
        sellerPayoutCents,
        serviceTitle: service.title,
      });
    }

    // 3. Create Direct Charge Checkout Session on Connected Account
    const session = await createDirectChargeCheckoutSession({
      accountId: service.stripeAccountId,
      productName: `${service.title} (${units} ${service.pricingUnit})`,
      unitAmountCents: totalAmountCents,
      currency: service.currency,
      quantity: 1,
      applicationFeeAmountCents: applicationFeeCents,
      customerEmail: buyerEmail,
      successUrl,
      cancelUrl,
    });

    // 4. Record order draft in database
    try {
      const sb = createServiceClient();
      await sb.from("service_orders").insert({
        service_id: service.id.startsWith("srv_local_") || service.id.startsWith("srv_feature_") ? null : service.id,
        seller_user_id: service.userId,
        seller_stripe_account_id: service.stripeAccountId,
        buyer_user_id: buyerUserId,
        buyer_email: buyerEmail,
        buyer_name: buyerName || "Client",
        stripe_session_id: session.id,
        amount_cents: totalAmountCents,
        platform_fee_cents: applicationFeeCents,
        currency: service.currency,
        status: "pending_brief",
        project_brief: {
          bpm: projectBpm,
          key: projectKey,
          referenceUrl: audioReferenceUrl,
          instructions: briefNotes,
        },
        split_sheet_agreed: acceptSplitTerms,
      });
    } catch (orderErr) {
      console.warn("[api/economy/services/book] Could not record draft order in DB:", orderErr);
    }

    return NextResponse.json({
      sessionId: session.id,
      url: session.url,
      totalAmountCents,
      applicationFeeCents,
      sellerPayoutCents,
      sellerAccountId: service.stripeAccountId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to book service";
    console.error("[api/economy/services/book] Error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
