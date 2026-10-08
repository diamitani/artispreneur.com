import Link from "next/link";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { CheckoutButton } from "@/components/billing/CheckoutButton";
import { formatPrice } from "@/components/billing/format";
import {
  ALL_ACCESS_SLUG,
  ALL_ACCESS_PRICE_CENTS,
  LABEL_SLUG,
  LABEL_PRICE_CENTS,
  DIRECTORY_DOWNLOAD_SLUG,
  DIRECTORY_DOWNLOAD_PRICE_CENTS,
  getMarketplaceSkillProducts,
} from "@/lib/products";
import { getCourses } from "@/lib/content";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { MARKETPLACE_SKILL_COUNT } from "@/lib/products";
import { VsChatGptMatrix } from "@/components/marketing/VsChatGptMatrix";

export const metadata = {
  title: "Pricing — Free, All-Access & Label",
  description:
    "Simple pricing: start free, go All-Access at $9.99/month (cancel anytime) for unlimited everything, or run your roster on Label at $99/mo per artist. Token usage billed separately on top. No hidden fees.",
};

function allAccessIncludes(courseCount: number) {
  return [
    "All 7 team agents: Home Base, Business, Press, Release, Booking, Outreach and Content",
    "Every Artist Shop skill free for members — plus 5× token capacity",
    `${DIRECTORY_TOTAL_LABEL}-contact industry directory with CSV export`,
    `The full Academy (${courseCount} courses) + unlimited contracts + PRO/royalty setup + EPK builder`,
    "Every new service we ship, included automatically",
    "Cancel anytime — keep access until the end of your billing period",
  ];
}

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
    a: "Checkout is handled by Stripe. The moment payment succeeds you're sent back to your workspace with everything unlocked — one-time purchases unlock that service immediately, subscriptions activate on your account. You'll get an email receipt either way.",
  },
  {
    q: "What are token costs?",
    a: "Running AI costs tokens, and that usage is billed on top of your subscription — itemized on your invoice. Your subscription covers the platform; the tokens your runs actually burn are billed separately. Typical artist usage runs a few dollars a month.",
  },
  {
    q: "Can I get a refund?",
    a: "Artist Shop skills are free, so there's nothing to refund there. The one-time directory download is refundable within 7 days of purchase as long as you haven't exported yet. Subscriptions can be canceled anytime — you keep full access until the end of your billing period, but we don't issue prorated refunds for partial periods. See the full refund policy for details.",
  },
  {
    q: "How does Label per-artist billing work?",
    a: "Label is $99/month per artist seat. Invite artists to your roster from the dashboard — each seat added raises your Stripe subscription quantity, each seat removed lowers it, prorated automatically. No contracts, no seat minimums.",
  },
  {
    q: "Can I cancel All-Access anytime?",
    a: "Yes. All-Access is $9.99 a month with no contract. Cancel from your settings and you keep full access until the end of the month you've paid for. Your saved work stays in your workspace either way.",
  },
  {
    q: "Do I need an account for the free stuff?",
    a: "Artist profiles, the business-registration wizard, directory browsing, and Academy previews are free. Free previews (one per service) need a free account so we can count them — sign up takes a minute and costs nothing.",
  },

  {
    q: "Can I buy just the directory export?",
    a: "Yes. Directory download is a one-time purchase for full verified contact CSV export. All-Access also includes contacts and CSV; see the current plan card for its billing terms.",
  },
];

export default function PricingPage() {
  const courseCount = getCourses().length;
  const oneTimeProducts = getMarketplaceSkillProducts();
  const allAccessIncludesList = allAccessIncludes(courseCount);
  const allAccessPrice = formatPrice(ALL_ACCESS_PRICE_CENTS);
  const labelPrice = formatPrice(LABEL_PRICE_CENTS);
  const directoryPrice = formatPrice(DIRECTORY_DOWNLOAD_PRICE_CENTS);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeading
        eyebrow="Pricing"
        title="Pay for outcomes, not hours."
        sub="Start free. Choose All-Access for the included workspace features, or Label for a multi-artist roster. Token usage is billed separately."
        align="center"
        className="mb-6"
      />
      <p className="mx-auto mb-12 max-w-2xl text-center text-sm leading-relaxed text-ink-soft">
        Guided Business Registration Setup on{" "}
        <Link href="/free" className="font-semibold text-brand hover:underline">
          /free
        </Link>{" "}
        is free. Paid agent runs (EIN filing assist, LLC filing assist, PRO setup as a billed service) are labeled on each service card — or included with All-Access. Music business ≤$100 checklist:{" "}
        <Link href="/start" className="font-semibold text-brand hover:underline">
          /start
        </Link>
        .
      </p>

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
              "One free preview of every service",
            ].map((item) => (
              <li key={item} className="flex gap-3">
                <span className="font-bold text-brand">✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <Link
            href="/signup?next=/free"
            className="mt-8 rounded-ap border border-brand px-6 py-3 text-center font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
          >
            Create free profile
          </Link>
        </article>

        {/* All-Access — featured */}
        {/* id for directory-download cross-link */}
        <article
          id="pricing-all-access"
          className="relative flex h-full flex-col overflow-hidden rounded-ap border-2 border-brand bg-card p-8 shadow-ap"
        >
          <p className="inline-block self-start rounded-full bg-brand px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-white">
            Most popular
          </p>
          <h2 className="mt-4 font-display text-2xl font-bold text-ink">
            All-Access Agent
          </h2>
          <p className="mt-4 font-display text-5xl font-bold text-ink">
            {allAccessPrice}
            <span className="text-xl font-semibold text-ink-soft">/month</span>
          </p>
          <span className="inline-block mt-2 self-start rounded-full bg-brand/10 text-brand px-3 py-1 text-xs font-semibold">
            Monthly · Cancel anytime
          </span>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            The full music business operating system: all 7 teams, every skill, and directory access. Billed monthly, with no contract.
          </p>
          <ul className="mt-6 flex-1 space-y-3 text-sm text-ink-soft">
            {allAccessIncludesList.map((item) => (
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

      {/* Directory one-time download — alongside subscriptions */}
      <section className="mt-10">
        <article className="flex flex-col gap-6 rounded-ap border border-line bg-card p-8 shadow-ap sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
              One-time · no subscription
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink">
              Directory download — {directoryPrice} once
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Full verified contact export of the industry directory (CSV).
              Unlock contacts and bulk export without All-Access — or get the
              same access included with All-Access.
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
            <CheckoutButton
              slug={DIRECTORY_DOWNLOAD_SLUG}
              label={`Buy directory download · ${directoryPrice}`}
              className="rounded-ap bg-ink px-6 py-3.5 font-semibold text-bg transition-colors hover:bg-brand"
            />
            <p className="text-xs text-ink-faint sm:text-right">
              Or unlock with{" "}
              <Link href="#pricing-all-access" className="font-semibold text-brand hover:underline">
                All-Access
              </Link>{" "}
              on the All-Access plan
            </p>
          </div>
        </article>
      </section>

      {/* (b) Artist Shop skills — free for members */}
      <section className="mt-16">
        <SectionHeading
          eyebrow="Artist Shop skills"
          title="Every skill free for members."
          sub={`All ${MARKETPLACE_SKILL_COUNT} Artist Shop skills are free for signed-in members — no per-skill purchase, no preview limits. Sign in and run them from your workspace.`}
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
                  Free
                </span>
                <Link
                  href={`/services/${p.slug}`}
                  className="rounded-ap bg-ink px-4 py-2 text-sm font-semibold text-bg transition-colors hover:bg-brand"
                >
                  Run it free
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Artispreneur vs Generic ChatGPT Matrix */}
      <div className="mt-16">
        <VsChatGptMatrix />
      </div>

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
