import Link from "next/link";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { CheckoutButton } from "@/components/billing/CheckoutButton";
import { formatPrice } from "@/components/billing/format";
import {
  ALL_ACCESS_SLUG,
  ALL_ACCESS_PRICE_CENTS,
  LABEL_SLUG,
  LABEL_PRICE_CENTS,
} from "@/lib/products";

export const metadata = {
  title: "Pricing — Free, All-Access & Label",
  description:
    "Simple pricing: start free with all 33 Artist Shop skills included, go All-Access at $9.99/mo for a bigger token budget and CSV export, or run your roster on Label at $99/mo per artist. Token usage billed separately on top. No hidden fees.",
};

const ALL_ACCESS_INCLUDES = [
  "All 33 Artist Shop skills — free with your account, unlimited runs",
  "5x token budget for AI-powered runs",
  "78K-contact industry directory with CSV export",
  "The full 19-course Academy + unlimited contracts + PRO/royalty setup + EPK builder",
  "Every new service we ship, included automatically",
  "Cancel anytime — keep access until the end of your billing period",
];

const LABEL_INCLUDES = [
  "Everything in All-Access, for every artist on your roster",
  "Multi-artist roster dashboard — see every artist's business at a glance",
  "Team seats with roles for managers and staff",
  "Consolidated royalty analytics across the whole roster",
  "$99/mo per artist seat — add or remove artists anytime, billing adjusts automatically",
];

const FAQS = [
  {
    q: "What happens after I pay?",
    a: "Checkout is handled by Stripe. The moment payment succeeds you're sent back to your workspace with your subscription active on your account. You'll get an email receipt either way.",
  },
  {
    q: "What are token costs?",
    a: "Running AI costs tokens, and that usage is billed on top of your subscription — itemized on your invoice. Your subscription covers the platform; the tokens your runs actually burn are billed separately. Typical artist usage runs a few dollars a month.",
  },
  {
    q: "Can I get a refund?",
    a: "Subscriptions can be canceled anytime — you keep full access until the end of your billing period, but we don't issue prorated refunds for partial months. See the full refund policy for details.",
  },
  {
    q: "How does Label per-artist billing work?",
    a: "Label is $99/month per artist seat. Invite artists to your roster from the dashboard — each seat added raises your Stripe subscription quantity, each seat removed lowers it, prorated automatically. No contracts, no seat minimums.",
  },
  {
    q: "Can I cancel anytime?",
    a: "Yes. Cancel from the billing portal in one click — no calls, no retention gauntlet. You keep your tier until the end of the month you've paid for.",
  },
  {
    q: "Do I need an account for the free stuff?",
    a: "Artist profiles, the business-registration wizard, directory browsing, and Academy previews are free. All 33 Artist Shop skills are free too — you just need a free account so we know it's you. Sign up takes a minute and costs nothing.",
  },
];

export default function PricingPage() {
  const allAccessPrice = formatPrice(ALL_ACCESS_PRICE_CENTS);
  const labelPrice = formatPrice(LABEL_PRICE_CENTS);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeading
        eyebrow="Pricing"
        title="Pay for outcomes, not hours."
        sub="Start free — all 33 skills included. Go All-Access for a bigger token budget and CSV export. Run your roster on Label. Token usage billed separately on top. No hidden fees, no fine-print traps."
        align="center"
        className="mb-12"
      />

      {/* Tiers */}
      <section className="grid gap-6 lg:grid-cols-3">
        {/* Free */}
        <article className="flex h-full flex-col rounded-ap border border-line bg-card p-8 shadow-ap">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
            Free · your artist ID
          </p>
          <p className="mt-4 font-display text-5xl font-bold text-ink">
            $0
            <span className="text-xl font-semibold text-ink-soft"> forever</span>
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            Everything you need to legally register your business and get your
            artist profile live.
          </p>
          <ul className="mt-6 flex-1 space-y-3 text-sm text-ink-soft">
            {[
              "Public artist profile & handle",
              "Business-registration wizard (EIN, LLC, bank checklist)",
              "Directory browsing + Academy previews",
              "All 33 Artist Shop skills, free with your account",
            ].map((item) => (
              <li key={item} className="flex gap-3">
                <span className="font-bold text-brand">✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <Link
            href="/free"
            className="mt-8 rounded-ap border border-brand px-6 py-3 text-center font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
          >
            Create free profile
          </Link>
        </article>

        {/* All-Access — featured */}
        <article className="relative flex h-full flex-col overflow-hidden rounded-ap border-2 border-brand bg-card p-8 shadow-ap">
          <p className="inline-block self-start rounded-full bg-brand px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-white">
            Most popular
          </p>
          <h2 className="mt-4 font-display text-2xl font-bold text-ink">
            All-Access
          </h2>
          <p className="mt-4 font-display text-5xl font-bold text-ink">
            {allAccessPrice}
            <span className="text-xl font-semibold text-ink-soft">/mo</span>
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            The whole label machine, unlimited. Plus token costs at our cost.
          </p>
          <ul className="mt-6 flex-1 space-y-3 text-sm text-ink-soft">
            {ALL_ACCESS_INCLUDES.map((item) => (
              <li key={item} className="flex gap-3">
                <span className="font-bold text-brand">✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <CheckoutButton
            slug={ALL_ACCESS_SLUG}
            label="Go All-Access"
            className="mt-8 w-full rounded-ap bg-brand px-6 py-3.5 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
          />
          <p className="mt-4 text-xs text-ink-faint">
            Secure checkout via Stripe · cancel from your settings anytime
          </p>
        </article>

        {/* Label */}
        <article className="flex h-full flex-col rounded-ap border border-line bg-card p-8 shadow-ap">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
            Label · build your own label
          </p>
          <h2 className="mt-4 font-display text-2xl font-bold text-ink">
            Label
          </h2>
          <p className="mt-4 font-display text-5xl font-bold text-ink">
            {labelPrice}
            <span className="text-xl font-semibold text-ink-soft">
              /mo per artist
            </span>
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            For indie labels, management companies, and producers running
            multiple artists.
          </p>
          <ul className="mt-6 flex-1 space-y-3 text-sm text-ink-soft">
            {LABEL_INCLUDES.map((item) => (
              <li key={item} className="flex gap-3">
                <span className="font-bold text-brand">✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <CheckoutButton
            slug={LABEL_SLUG}
            label="Start your label"
            className="mt-8 w-full rounded-ap bg-ink px-6 py-3.5 font-semibold text-bg transition-colors hover:bg-brand"
          />
          <p className="mt-4 text-xs text-ink-faint">
            First seat included · add artists from your roster dashboard
          </p>
        </article>
      </section>

      {/* (b) Artist Shop — all skills free for members */}
      <section className="mt-16">
        <div className="rounded-ap border border-brand/40 bg-card p-8 text-center shadow-ap sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
            The Artist Shop
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold text-ink">
            All 33 skills. Free for members.
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">
            EPKs, bios, release plans, royalty tracking, merch, outreach — every
            skill in the shop is free with your account. Sign in, pick a skill,
            and the agent runs it in your workspace.
          </p>
          <Link
            href="/services"
            className="mt-6 inline-block rounded-ap bg-ink px-6 py-3 font-semibold text-bg transition-colors hover:bg-brand"
          >
            Browse the Artist Shop
          </Link>
        </div>
      </section>

      {/* FAQ strip */}
      <section className="mt-16">
        <SectionHeading
          eyebrow="Questions"
          title="The fine print, in plain English."
          align="center"
          className="mb-10"
        />
        <div className="grid gap-5 md:grid-cols-2">
          {FAQS.map((f) => (
            <div
              key={f.q}
              className="rounded-ap border border-line bg-card p-6 shadow-ap"
            >
              <h3 className="font-display text-lg font-bold text-ink">{f.q}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{f.a}</p>
            </div>
          ))}
        </div>
        <p className="mt-8 text-center text-sm text-ink-soft">
          The full legal versions:{" "}
          <Link href="/legal/terms" className="font-semibold text-brand hover:underline">
            Terms of Sale
          </Link>
          {" · "}
          <Link href="/legal/refunds" className="font-semibold text-brand hover:underline">
            Refund Policy
          </Link>
          {" · "}
          <Link href="/legal/privacy" className="font-semibold text-brand hover:underline">
            Privacy Policy
          </Link>
        </p>
      </section>
    </div>
  );
}
