import type { Metadata } from "next";
import { getStripeClient } from "@/lib/stripe-connect";
import { verifyCheckoutSession } from "@/lib/checkout-verification";
import { CheckoutResult } from "@/components/billing/CheckoutResult";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout — Artispreneur", robots: { index: false, follow: false } };

/**
 * Storefront checkout return. Direct charges live on the creator's connected
 * account, so the session is verified there. "Payment successful" renders
 * only when Stripe says the session is complete and paid.
 */
export default async function StorefrontCheckoutSuccessPage({
  params,
  searchParams,
}: {
  params: { accountId: string };
  searchParams: { session_id?: string };
}) {
  const accountId = params.accountId;
  const verification = await verifyCheckoutSession(getStripeClient(), searchParams.session_id, accountId);
  const storefront = `/connect/storefront/${encodeURIComponent(accountId)}`;
  return (
    <CheckoutResult
      verification={verification}
      paidTitle="Payment successful"
      paidBody="Thank you for supporting the artist. The purchase was processed on the artist's own Stripe account, and Stripe emailed your receipt."
      primary={{ href: storefront, label: "Back to storefront" }}
    />
  );
}
