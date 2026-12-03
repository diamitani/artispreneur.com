import type { Metadata } from "next";
import { getStripeClient } from "@/lib/stripe-connect";
import { createServiceClient } from "@/lib/supabase/server";
import { isCheckoutSessionId, verifyCheckoutSession, type CheckoutVerification } from "@/lib/checkout-verification";
import { CheckoutResult } from "@/components/billing/CheckoutResult";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Order — Artispreneur", robots: { index: false, follow: false } };

/**
 * Service booking return. The booking is a direct charge on the seller's
 * connected account; the seller account comes from our own service_orders
 * row (never from the URL), then Stripe confirms the session there.
 */
async function verifyOrder(sessionId: string | undefined): Promise<CheckoutVerification> {
  if (!isCheckoutSessionId(sessionId)) return { state: "not_found" };
  let sellerAccount: string | null = null;
  try {
    const { data, error } = await createServiceClient()
      .from("service_orders")
      .select("seller_stripe_account_id")
      .eq("stripe_session_id", sessionId)
      .maybeSingle();
    if (error) return { state: "unavailable" };
    sellerAccount = (data?.seller_stripe_account_id as string | undefined) ?? null;
  } catch {
    return { state: "unavailable" };
  }
  if (!sellerAccount) return { state: "not_found" };
  return verifyCheckoutSession(getStripeClient(), sessionId, sellerAccount);
}

export default async function OrderConfirmedPage({
  searchParams,
}: {
  searchParams: { session_id?: string };
}) {
  const verification = await verifyOrder(searchParams.session_id);
  return (
    <CheckoutResult
      verification={verification}
      paidTitle="Booking paid"
      paidBody="Stripe confirmed your payment to the artist. They have your brief and will follow up by email within the turnaround on the listing."
      primary={{ href: "/marketplace", label: "Browse more services" }}
    />
  );
}
