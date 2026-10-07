import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getRequestUser, createServiceClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/entitlements";
import { checkEndpointRateLimit } from "@/lib/rate-limit";

/**
 * POST /api/billing/portal — create a Stripe Billing Portal session so a
 * customer can manage their subscription (update card, cancel, invoices).
 *
 * Auth required (mirrors /api/services/run). 400 when the user has no
 * stripe_customer_id yet (nothing to manage).
 */

export async function POST(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required. Sign in to manage billing." },
      { status: 401 },
    );
  }
  const rate = await checkEndpointRateLimit(user.id, "billing-portal");
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit exceeded (${rate.window} window). Try again in ${rate.retryAfterSeconds}s.`,
      },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json(
      { error: "Payments not configured yet." },
      { status: 503 },
    );
  }

  const sb = createServiceClient();
  const profile = await getProfile(sb, user.id);
  let customer = profile?.stripe_customer_id;
  if (process.env.ARTISPRENEUR_AI_PLANS_ENABLED === "true") {
    const { data, error } = await sb.from("user_ai_subscriptions").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
    if (error) return NextResponse.json({ error: "Billing settings unavailable." }, { status: 503 });
    customer = data?.stripe_customer_id ?? customer;
  }
  if (!customer) {
    return NextResponse.json(
      { error: "No billing account yet" },
      { status: 400 },
    );
  }

  try {
    const session = await stripe.billingPortal.sessions.create({
      customer,
      return_url: `${req.nextUrl.origin}/app`,
    });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[billing/portal] portal session creation failed:", message);
    return NextResponse.json(
      { error: "Could not open the billing portal. Please try again." },
      { status: 502 },
    );
  }
}
