import type Stripe from "stripe";

/**
 * Server-side truth for a Stripe Checkout return page.
 *
 * A success URL is just a URL: anyone can type ?session_id=anything. A page
 * may say "paid" only after Stripe confirms the session. Connect direct
 * charges live on the connected account, so pass its acct_ id.
 */
export type CheckoutState = "paid" | "pending" | "not_found" | "unavailable";

export interface CheckoutVerification {
  state: CheckoutState;
  amountTotal?: number | null;
  currency?: string | null;
}

const SESSION_ID_RE = /^cs_(test|live)_[A-Za-z0-9]+$/;
const ACCOUNT_ID_RE = /^acct_[A-Za-z0-9]+$/;

export function isCheckoutSessionId(value: unknown): value is string {
  return typeof value === "string" && value.length <= 255 && SESSION_ID_RE.test(value);
}

export async function verifyCheckoutSession(
  stripe: Pick<Stripe, "checkout"> | null,
  sessionId: string | null | undefined,
  stripeAccount?: string | null,
): Promise<CheckoutVerification> {
  if (!isCheckoutSessionId(sessionId)) return { state: "not_found" };
  if (stripeAccount != null && !ACCOUNT_ID_RE.test(stripeAccount)) return { state: "not_found" };
  if (!stripe) return { state: "unavailable" };

  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(
      sessionId,
      {},
      stripeAccount ? { stripeAccount } : undefined,
    );
  } catch {
    return { state: "not_found" };
  }

  const settled =
    session.status === "complete" &&
    (session.payment_status === "paid" || session.payment_status === "no_payment_required");
  return {
    state: settled ? "paid" : "pending",
    amountTotal: session.amount_total,
    currency: session.currency,
  };
}

export function formatAmount(amountCents: number | null | undefined, currency: string | null | undefined): string | null {
  if (typeof amountCents !== "number" || !currency) return null;
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() }).format(amountCents / 100);
  } catch {
    return null;
  }
}
