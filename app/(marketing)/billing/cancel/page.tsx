import Link from "next/link";
import { pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "Checkout canceled — Artispreneur",
  absoluteTitle: true,
  description: "Your checkout was canceled. No charge was made.",
  path: "/billing/cancel",
  noindex: true,
});

/**
 * /billing/cancel — Stripe Checkout landing page after the buyer backs out.
 * Nothing was charged; keep it welcoming and point back at pricing.
 */
export default function BillingCancelPage() {
  return (
    <section className="bg-bg">
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <div className="rounded-ap border border-line bg-card p-10 text-center shadow-ap">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-elevated">
            <svg
              className="h-7 w-7 text-ink-soft"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </div>
          <h1 className="mt-6 font-display text-3xl font-bold text-ink sm:text-4xl">
            No worries — nothing was charged
          </h1>
          <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-ink-soft">
            You left checkout before paying, so your card was never touched.
            Whenever you&apos;re ready, the packages are right where you left them.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/pricing"
              className="rounded-ap bg-brand px-8 py-3 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
            >
              Back to pricing
            </Link>
            <Link
              href="/services"
              className="rounded-ap border border-brand px-8 py-3 font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
            >
              Browse services
            </Link>
          </div>
          <p className="mt-6 text-sm text-ink-faint">
            Still deciding? The free Business Registration package is always
            free —{" "}
            <Link href="/free" className="font-semibold text-brand hover:underline">
              start there
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
