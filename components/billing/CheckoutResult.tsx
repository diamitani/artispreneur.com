import Link from "next/link";
import type { CheckoutVerification } from "@/lib/checkout-verification";
import { formatAmount } from "@/lib/checkout-verification";

interface Action {
  href: string;
  label: string;
}

interface CheckoutResultProps {
  verification: CheckoutVerification;
  /** Shown only when Stripe confirmed the payment. */
  paidTitle: string;
  paidBody: string;
  primary: Action;
  secondary?: Action;
}

const COPY: Record<Exclude<CheckoutVerification["state"], "paid">, { title: string; body: string }> = {
  pending: {
    title: "Payment not confirmed yet",
    body: "Stripe has not confirmed this payment. If you finished paying, it can take a minute; refresh this page. Nothing is charged twice.",
  },
  not_found: {
    title: "We couldn't find this payment",
    body: "This link doesn't match a completed checkout. If you were charged, your Stripe receipt email has the details, and replying to it reaches us.",
  },
  unavailable: {
    title: "We can't confirm payments right now",
    body: "Payment confirmation is temporarily unavailable. If you were charged, your Stripe receipt email is your record; your access is granted automatically when the payment settles.",
  },
};

/**
 * Checkout return panel. Renders "paid" only when the verification came back
 * paid from Stripe; every other state says plainly what is and isn't known.
 */
export function CheckoutResult({ verification, paidTitle, paidBody, primary, secondary }: CheckoutResultProps) {
  const state = verification.state;
  const paid = state === "paid";
  const copy = state === "paid" ? { title: paidTitle, body: paidBody } : COPY[state];
  const amount = paid ? formatAmount(verification.amountTotal, verification.currency) : null;

  return (
    <section className="bg-bg">
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <div className="rounded-ap border border-line bg-card p-10 text-center shadow-ap">
          <div
            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${paid ? "bg-brand/10 text-brand" : "bg-line/60 text-ink-soft"}`}
            aria-hidden="true"
          >
            <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              {paid ? <path d="M20 6 9 17l-5-5" /> : <><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></>}
            </svg>
          </div>
          <h1 className="mt-6 font-display text-3xl font-bold text-ink sm:text-4xl">{copy.title}</h1>
          <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-ink-soft">{copy.body}</p>
          {amount && <p className="mt-3 text-sm font-semibold text-ink">Amount paid: {amount}</p>}
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={primary.href}
              className="inline-block rounded-ap bg-brand px-8 py-3 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
            >
              {primary.label}
            </Link>
            {secondary && (
              <Link
                href={secondary.href}
                className="inline-block rounded-ap border border-line px-8 py-3 font-semibold text-ink transition-colors hover:bg-bg"
              >
                {secondary.label}
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
