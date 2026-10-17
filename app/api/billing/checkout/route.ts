import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStripe, STRIPE_CONFIGURED } from "@/lib/stripe";
import { getRequestUser } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { trackAndFlush } from "@/lib/analytics/posthog-server";
import { priceIdForLookupKey } from "@/lib/stripe-prices";
// Product allowlist (Worker C owns lib/products.ts):
//   resolveProductSlug(slug) -> canonical slug (marketing slugs map to products)
//   getProduct(slug) -> Product | undefined
//   Product: { slug, name, billingModel: "one-time" | "subscription",
//              stripePriceId: string | null, amountCents, currency }
import { isAiPlan } from "@/lib/ai/plans";
import { ALL_ACCESS_SLUG, DIRECTORY_DOWNLOAD_SLUG, LABEL_SLUG, getProduct, isFreeSkillProduct, resolveProductSlug } from "@/lib/products";

/**
 * POST /api/billing/checkout — create a Stripe Checkout Session for a product.
 *
 * Body: { slug } — product slug, resolved through the local allowlist.
 * Auth required (mirrors /api/services/run). Subscription products
 * (all-access, label) use mode 'subscription'; everything else uses 'payment'.
 * Entitlements are granted by the webhook (/api/billing/webhook), never here.
 */

const CheckoutSchema = z.object({
  slug: z.string().min(1, "slug is required").max(80),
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
    return NextResponse.json({ error: "Label roster features are not available for purchase yet." }, { status: 503 });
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
  // Every subscription bills monthly: All-Access $9.99/mo, Label $99/mo per seat.
  const recurringInterval = "month" as const;

  // Prices synced by `npm run stripe:sync` carry product metadata.slug, which
  // lets the webhook resolve the tier from the subscription itself.
  const syncedPrice = product.stripePriceId ?? (
    slug === ALL_ACCESS_SLUG ? await priceIdForLookupKey(stripe, "all_access_monthly") : null
  );
  const lineItem = syncedPrice
    ? { price: syncedPrice, quantity: 1 }
    : {
        price_data: {
          currency: (product.currency ?? "usd").toLowerCase(),
          product_data: { name: product.name },
          unit_amount: product.amountCents,
          ...(isSubscription ? { recurring: { interval: recurringInterval } } : {}),
        },
        quantity: 1,
      };

  const origin = req.nextUrl.origin;

  try {
    const session = await stripe.checkout.sessions.create({
      mode,
      line_items: [lineItem],
      // Redeem Stripe-validated codes only for the supported All-Access plan.
      // A fully discounted subscription needs no card; ordinary totals still do.
      ...(slug === ALL_ACCESS_SLUG ? {
        allow_promotion_codes: true,
        payment_method_collection: "if_required" as const,
      } : {}),
      metadata: { user_id: user.id, product_slug: product.slug },
      ...(isSubscription ? { subscription_data: { metadata: { user_id: user.id, product_slug: product.slug } } } : {}),
      ...(user.email ? { customer_email: user.email } : {}),
      success_url: `${origin}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/billing/cancel`,
    });
    await trackAndFlush(user.id, "checkout_started", {
      product_slug: product.slug,
      mode,
      amount_cents: product.amountCents ?? null,
      currency: (product.currency ?? "usd").toLowerCase(),
    });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[billing/checkout] session creation failed:", message);
    return NextResponse.json(
      { error: "Could not start checkout. Please try again." },
      { status: 502 },
    );
  }
}
