import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { BRAND } from "@/lib/brand";
import { CONTACT_EMAIL } from "@/lib/contact";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Investors · Art Means Business",
  description:
    "Artispreneur for investors: what the product is, how it makes money, and how to reach the team.",
  path: "/investors",
});

export default function InvestorsPage() {
  return (
    <div className="bg-white text-ink">
      <section className="border-b border-line bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="ap-eyebrow">Investors</p>
            <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-6xl">
              {BRAND.headline}
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-ink-soft">
              {BRAND.positioning}
            </p>
          </div>
        </div>
      </section>

      <section className="border-b border-line py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-ink">What the product is</h2>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-ink-soft">
            {BRAND.promise.body} Independent musicians and labels get one workspace where
            a team of AI agents manages the business: contracts, press kits, catalog
            splits, PRO registration, outreach, and a live industry directory.
          </p>
        </div>
      </section>

      <section className="border-b border-line py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-ink">How it makes money</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            <div className="rounded-2xl border border-line bg-white p-6">
              <h3 className="font-display text-xl text-ink">Subscriptions</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Free to start, then monthly memberships that unlock the full agent team
                and higher capacity. Current tiers are public on the pricing page.
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-6">
              <h3 className="font-display text-xl text-ink">Marketplace</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Artists can book vetted music professionals for hands-on work, paid
                through Stripe.
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-6">
              <h3 className="font-display text-xl text-ink">Teams and labels</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Per-seat plans for managers, rosters, and labels are planned and listed
                as such — nothing is sold before it exists.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h2 className="font-display text-3xl font-bold text-ink">Talk to us</h2>
            <p className="mt-4 text-base leading-relaxed text-ink-soft">
              For investor conversations, email{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-brand hover:underline">
                {CONTACT_EMAIL}
              </a>{" "}
              with the subject line &ldquo;Investor inquiry&rdquo;. It reaches the founder directly.
            </p>
            <Link
              href="/about"
              className="mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-deep"
            >
              More about Artispreneur <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
