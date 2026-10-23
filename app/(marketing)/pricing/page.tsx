import Link from "next/link";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { CheckoutButton } from "@/components/billing/CheckoutButton";
import { formatPrice } from "@/components/billing/format";
import {
  ALL_ACCESS_SLUG,
  ALL_ACCESS_PRICE_CENTS,
  getMarketplaceSkillProducts,
} from "@/lib/products";
import { getCourses } from "@/lib/content";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { MARKETPLACE_SKILL_COUNT } from "@/lib/products";
import { VsChatGptMatrix } from "@/components/marketing/VsChatGptMatrix";
import { FREE_DAILY_MESSAGES } from "@/lib/agent/usage";

export const metadata = {
  title: "Pricing — Free, All-Access & Label",
  description:
    "Start free with Directory contacts and CSV. All-Access is $9.99/month. Label roster features are planned, not available for purchase.",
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


const FAQS = [
  {
    q: "What happens after I pay?",
    a: "Checkout is handled by Stripe. The moment payment succeeds you're sent back to your workspace with everything unlocked — one-time purchases unlock that service immediately, subscriptions activate on your account. You'll get an email receipt either way.",
  },
  {
    q: "What are token costs?",
    a: "The free plan includes 20 assistant messages a day on free models, and it never touches a card. Add your own free AI key (Gemini, OpenRouter and others, see /free-ai-key) and chats are unlimited at no cost. On paid plans, your subscription covers the platform; any heavy assistant usage beyond your plan allowance is itemized in your account, so you always see it before anything is charged.",
  },
  {
    q: "Can I get a refund?",
    a: "Artist Shop skills are free, so there's nothing to refund there. Directory contacts and CSV are free for signed-in artists. Subscriptions can be canceled anytime — you keep full access until the end of your billing period, but we don't issue prorated refunds for partial periods. See the full refund policy for details.",
  },
  {
    q: "How does Label per-artist billing work?",
    a: "Multi-artist roster, team roles and consolidated analytics are planned. Label checkout is unavailable until these features are built and tested.",
  },
  {
    q: "Can I cancel All-Access anytime?",
    a: "Yes. All-Access is $9.99 a month with no contract. Cancel from your settings and you keep full access until the end of the month you've paid for. Your saved work stays in your workspace either way.",
  },
  {
    q: "Do I need an account for the free stuff?",
    a: "Directory contacts, CSV and Artist Shop skills need a free signed-in account. AI runs use your account allowance; missing facts and unavailable integrations remain labeled.",
  },

  {
    q: "Can I buy just the directory export?",
    a: "No purchase is needed. Directory contacts and CSV are free for signed-in artists.",
  },
];

export default function PricingPage() {
  const courseCount = getCourses().length;
  const oneTimeProducts = getMarketplaceSkillProducts();
  const allAccessIncludesList = allAccessIncludes(courseCount);
  const allAccessPrice = formatPrice(ALL_ACCESS_PRICE_CENTS);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeading
        eyebrow="Pricing"
        title="Pay for outcomes, not hours."
        sub="Start free. Directory contacts and CSV are free for signed-in artists. All-Access adds the listed workspace features. Label roster features are planned, not available for purchase."
        align="center"
        className="mb-6"
      />
      <p className="mx-auto mb-12 max-w-2xl text-center text-sm leading-relaxed text-ink-soft">
        Guided Business Registration Setup on{" "}
        <Link href="/free" className="font-semibold text-brand hover:underline">
          /free
        </Link>{" "}
        is free. Artist Shop skills are free for signed-in members within account allowances. Government and third-party fees are separate; no filing happens just by saving a draft. Music business ≤$100 checklist:{" "}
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
              "Directory contacts and CSV + Academy previews",
              "Artist Shop skills within your account allowance",
              `Ask Artie: ${FREE_DAILY_MESSAGES} AI messages a day (resets daily; failed requests don't count)`,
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
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            Planned: multi-artist context, team roles and roster analytics.
            These features are not available for purchase yet.
          </p>
          <Link href="/for-managers" className="mt-8 rounded-ap border border-line px-6 py-3 text-center font-semibold text-ink">
            View the label workflow
          </Link>
        </article>
      </section>

      <section className="mt-10">
        <article className="rounded-ap border border-line bg-card p-8 shadow-ap">
          <h2 className="font-display text-2xl font-bold text-ink">Directory contacts and CSV are free</h2>
          <p className="mt-2 text-sm text-ink-soft">Sign in to browse and export the industry directory. No directory purchase or All-Access subscription is required. Contact details are source-listed, not a promise that every contact is current.</p>
          <Link href="/app/shop/directory" className="mt-4 inline-block font-semibold text-brand hover:underline">Open the directory</Link>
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
