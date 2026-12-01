import Link from "next/link";
import { pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "Payment successful — Artispreneur",
  absoluteTitle: true,
  description:
    "Your payment went through. Your entitlements are being activated.",
  path: "/billing/success",
  noindex: true,
});

/**
 * /billing/success — Stripe Checkout landing page after a completed payment.
 *
 * IMPORTANT: never trust the query params here. Entitlements are granted by
 * the Stripe webhook (checkout.session.completed), not by this page. This
 * page only confirms and points the user at their workspace.
 */
export default function BillingSuccessPage() {
  return (
    <section className="bg-bg">
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <div className="rounded-ap border border-line bg-card p-10 text-center shadow-ap">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand/10">
            <svg
              className="h-7 w-7 text-brand"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </div>
          <h1 className="mt-6 font-display text-3xl font-bold text-ink sm:text-4xl">
            Payment confirmed
          </h1>
          <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-ink-soft">
            Your payment went through. Your access activates automatically in
            the background — give it a minute, then head to your workspace.
          </p>
          <div className="mt-8">
            <Link
              href="/app"
              className="inline-block rounded-ap bg-brand px-8 py-3 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
            >
              Go to your workspace →
            </Link>
          </div>
          <p className="mt-6 text-sm text-ink-faint">
            A receipt was emailed to you by Stripe. Need help? Reply to that
            receipt — it reaches us.
          </p>
        </div>
      </div>
    </section>
  );
}
