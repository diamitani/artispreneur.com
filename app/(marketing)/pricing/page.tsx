import Link from "next/link";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { CheckoutButton } from "@/components/billing/CheckoutButton";
import { formatPrice } from "@/components/billing/format";
import {
  LABEL_PASS_SLUG,
  LABEL_PASS_PRICE_CENTS,
  getOneTimeProducts,
} from "@/lib/products";

export const metadata = {
  title: "Pricing — Label Pass & Artist Services",
  description:
    "Simple pricing: the Label Pass for unlimited runs of every service, one-time services priced per job, and a free tier to start. No hidden fees.",
};

const PASS_INCLUDES = [
  "Unlimited runs of every service — EPKs, bios, releases, royalty tracking, all of it",
  "Every new service we ship, included automatically",
  "Priority runs — Label Pass members skip the queue",
  "Cancel anytime — keep access until the end of your billing period",
];

const FAQS = [
  {
    q: "What happens after I pay?",
    a: "Checkout is handled by Stripe. The moment payment succeeds you're sent back to your workspace with the service unlocked — one-time purchases unlock that service immediately, and the Label Pass activates unlimited runs on your account. You'll get an email receipt either way.",
  },
  {
    q: "Can I get a refund?",
    a: "One-time services are refundable within 7 days of purchase as long as you haven't run the service yet. The Label Pass can be canceled anytime — you keep full access until the end of your billing period, but we don't issue prorated refunds for partial months. See the full refund policy for details.",
  },
  {
    q: "Can I cancel the Label Pass anytime?",
    a: "Yes. Cancel from the billing portal in one click — no calls, no retention gauntlet. You keep unlimited runs until the end of the month you've paid for.",
  },
  {
    q: "Do I need an account for the free stuff?",
    a: "Royalty registration help is free for everyone. Free previews (one per service) need a free account so we can count them — sign up takes a minute and costs nothing.",
  },
];

export default function PricingPage() {
  const oneTimeProducts = getOneTimeProducts();
  const passPrice = formatPrice(LABEL_PASS_PRICE_CENTS);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeading
        eyebrow="Pricing"
        title="Pay for outcomes, not hours."
        sub="The Label Pass for unlimited everything, one-time prices for single jobs, and a free tier to get you moving. No hidden fees, no fine-print traps."
        align="center"
        className="mb-12"
      />

      {/* (a) Label Pass — featured */}
      <section className="relative overflow-hidden rounded-ap border-2 border-brand bg-card p-8 shadow-ap sm:p-10">
        <p className="inline-block rounded-full bg-brand px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-white">
          Founding member pricing
        </p>
        <div className="mt-6 grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">
              The Label Pass
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-ink-soft">
              Unlimited runs of every service. The whole Artist Shop — EPK
              builder, bio writer, release engine, royalty tracking, merch,
              outreach — run as many times as you want, whenever you want.
              One subscription, the entire label machine.
            </p>
            <ul className="mt-6 space-y-3 text-ink-soft">
              {PASS_INCLUDES.map((item) => (
                <li key={item} className="flex gap-3">
                  <span className="font-bold text-brand">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-ap border border-line bg-elevated p-8 text-center shadow-ap">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
              Monthly · cancel anytime
            </p>
            <p className="mt-3 font-display text-6xl font-bold text-ink">
              {passPrice}
              <span className="text-2xl font-semibold text-ink-soft">/mo</span>
            </p>
            <p className="mt-2 text-sm text-ink-faint">
              One subscription. Every service. Unlimited runs.
            </p>
            <CheckoutButton
              slug={LABEL_PASS_SLUG}
              label="Get the Label Pass"
              className="mt-6 w-full rounded-ap bg-brand px-6 py-3.5 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
            />
            <p className="mt-4 text-xs text-ink-faint">
              Secure checkout via Stripe · cancel from your settings anytime
            </p>
          </div>
        </div>
      </section>

      {/* (b) One-time services */}
      <section className="mt-16">
        <SectionHeading
          eyebrow="One-time services"
          title="Need one job done? Buy it once."
          sub="Every service priced per job — no subscription required. Signed in? Your first preview of each service is free."
          align="center"
          className="mb-10"
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {oneTimeProducts.map((p) => (
            <article
              key={p.slug}
              className="flex h-full flex-col rounded-ap border border-line bg-card p-6 shadow-ap"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
                {p.group}
              </p>
              <h3 className="mt-2 font-display text-xl font-bold text-ink">
                {p.name}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">
                {p.blurb}
              </p>
              <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                <span className="font-display text-2xl font-bold text-ink">
                  {formatPrice(p.amountCents, p.currency)}
                </span>
                <CheckoutButton
                  slug={p.slug}
                  label={`Buy ${formatPrice(p.amountCents, p.currency)}`}
                  className="rounded-ap bg-ink px-4 py-2 text-sm font-semibold text-bg transition-colors hover:bg-brand"
                />
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* (c) Free tier */}
      <section className="mt-16 rounded-ap border border-line bg-muted p-8 sm:p-10">
        <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
              Free tier · the wedge
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
              Start free. Stay free if you want.
            </h2>
            <ul className="mt-4 space-y-3 text-ink-soft">
              <li className="flex gap-3">
                <span className="font-bold text-brand">✓</span>
                <span>
                  <strong className="text-ink">Royalty registration</strong> —
                  PRO setup and track registration help, always free.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-brand">✓</span>
                <span>
                  <strong className="text-ink">One free preview per service</strong> —
                  run anything once with a free account before you spend a dime.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-brand">✓</span>
                <span>
                  <strong className="text-ink">Business Registration Setup</strong> —
                  EIN, LLC, bank checklist, PRO accounts — guided and
                  agent-assisted, free.
                </span>
              </li>
            </ul>
          </div>
          <Link
            href="/free"
            className="shrink-0 rounded-ap bg-ink px-8 py-3.5 text-center font-semibold text-bg transition-colors hover:bg-brand"
          >
            Start my free setup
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
