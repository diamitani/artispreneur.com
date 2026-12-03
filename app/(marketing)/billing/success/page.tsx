import { pageMetadata } from "@/lib/seo/site";
import { getStripe } from "@/lib/stripe";
import { verifyCheckoutSession } from "@/lib/checkout-verification";
import { CheckoutResult } from "@/components/billing/CheckoutResult";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "Checkout — Artispreneur",
  absoluteTitle: true,
  description: "Your Artispreneur checkout result.",
  path: "/billing/success",
  noindex: true,
});

/**
 * /billing/success — Stripe Checkout return page.
 *
 * Entitlements are granted by the Stripe webhook, never by this page. The
 * page says "confirmed" only after Stripe confirms the session server-side;
 * a typed or stale ?session_id gets an honest "not found".
 */
export default async function BillingSuccessPage({
  searchParams,
}: {
  searchParams: { session_id?: string };
}) {
  const verification = await verifyCheckoutSession(getStripe(), searchParams.session_id);
  return (
    <CheckoutResult
      verification={verification}
      paidTitle="Payment confirmed"
      paidBody="Stripe confirmed your payment. Your access activates automatically in the background; give it a minute, then head to your workspace. Stripe emailed your receipt."
      primary={{ href: "/app", label: "Go to your workspace" }}
      secondary={{ href: "/pricing", label: "Back to pricing" }}
    />
  );
}
