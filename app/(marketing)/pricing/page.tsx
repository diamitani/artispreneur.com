import { CONTACT_EMAIL } from "@/lib/contact";
import Link from "next/link";
import { CheckCircle, Minus } from "@phosphor-icons/react/dist/ssr";
import { CheckoutButton } from "@/components/billing/CheckoutButton";
import { formatPrice } from "@/components/billing/format";
import {
  ALL_ACCESS_SLUG,
  ALL_ACCESS_PRICE_CENTS,
  PRO_SLUG,
  PRO_PRICE_CENTS,
  LABEL_PRICE_CENTS,
  DIRECTORY_DOWNLOAD_SLUG,
  DIRECTORY_DOWNLOAD_PRICE_CENTS,
  MARKETPLACE_SKILL_COUNT,
  getMarketplaceSkillProducts,
} from "@/lib/products";
import { getCourses } from "@/lib/content";
import { LIBRARY_CENTS } from "@/lib/downloads/catalog";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { VsChatGptMatrix } from "@/components/marketing/VsChatGptMatrix";
import { labelCheckoutEnabled, rosterEnabled } from "@/lib/roster/flags";
import { LABEL_MIN_SEATS, PILOT_SEATS } from "@/lib/roster/model";
import { pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "Pricing · Free, All-Access & Enterprise Label",
  description:
    "Simple pricing: start free, go All-Access at $20/month or Pro at $200/month (cancel anytime), or run your roster on Label & Enterprise at $25/mo per artist seat (planned).",
  path: "/pricing",
});

function allAccessIncludes(courseCount: number) {
  return [
    "All 7 team agents: Home Base, Business, Press, Release, Booking, Outreach and Content",
    "Every skill and every download included while you are a member",
    "AI on your own key is free; or use credits at model cost plus 30%",
    `${DIRECTORY_TOTAL_LABEL}-contact industry directory with CSV export`,
    `Full Academy (${courseCount} courses), 30 contracts and PRO setup`,
    "Connected apps with approval before sharing",
    "Cancel anytime, keep access until the end of your billing period",
  ];
}

// What a Label seat gives today, and nothing it doesn't. Artists keep their own
// accounts and plans: a seat does not upgrade them.
const LABEL_INCLUDES = [
  "One list of what every artist needs to fix, most urgent first",
  "Each artist keeps their own account and chooses what you see",
  "Copy-ready messages, a spreadsheet export and answers from Ask Artie",
  "Every playbook and the full directory on your own account",
];

const COMPARE_ROWS: Array<{
  feature: string;
  free: string | boolean;
  // NOTE: the "pro" field is the All-Access ($20) column — a legacy name.
  // "proTier" is the real Pro ($200) column. Do not rename "pro" without
  // updating the header + render below in the same edit.
  pro: string | boolean;
  proTier: string | boolean;
  enterprise: string | boolean;
}> = [
  { feature: "Artist record & private workspace", free: true, pro: true, proTier: true, enterprise: "Multi-artist" },
  { feature: "Business registration wizard (EIN, LLC, PRO)", free: true, pro: true, proTier: true, enterprise: true },
  { feature: "Music business playbooks & activation", free: "1 preview / playbook", pro: "Unlimited", proTier: "Unlimited", enterprise: "Unlimited + Custom" },
  { feature: "7 Specialist AI Teams & Artie", free: "Limited", pro: "Full 5x budget", proTier: "Full 20x budget", enterprise: "Planned team access" },
  { feature: "Daily token budget", free: "100,000", pro: "500,000 (5x)", proTier: "2,000,000 (20x)", enterprise: "1,000,000 (10x)" },
  { feature: "Industry directory CSV export", free: false, pro: true, proTier: true, enterprise: true },
  { feature: "Connected-app actions", free: "Connect apps", pro: "Read + Approvals", proTier: "Read + Approvals", enterprise: "Planned" },
  rosterEnabled()
    ? { feature: "Artists on your roster", free: `${PILOT_SEATS} (pilot)`, pro: `${PILOT_SEATS} (pilot)`, proTier: `${PILOT_SEATS} (pilot)`, enterprise: "1 per seat" }
    : { feature: "Artists on your roster", free: false, pro: false, proTier: false, enterprise: "Planned" },
];

const FAQS = [
  {
    q: "What happens after I pay?",
    a: "Checkout is handled by Stripe. The moment payment succeeds you are sent back to your workspace with everything unlocked. Subscriptions activate immediately and you receive an email receipt.",
  },
  {
    q: "What are token costs?",
    a: "Bring your own AI key and model usage is free to us: you pay your provider directly. Or use Artispreneur credits, billed at the model's real cost plus 30%. You see the balance before every run."
  },
  {
    q: "Can I get a refund?",
    a: "Every skill and download is included with All-Access. The one-time directory download is refundable within 7 days of purchase before export. Subscriptions can be canceled anytime.",
  },
  {
    q: "How does Label & Enterprise per-artist billing work?",
    a: labelCheckoutEnabled()
      ? `Label is $25/month for each artist on your roster, from ${LABEL_MIN_SEATS} seats. You buy seats from your roster page and change the number in the Stripe billing portal.`
      : "Label is planned at $25/month per artist seat and is waitlist-only. Seat billing is not active yet.",
  },
  {
    q: "Can I cancel All-Access anytime?",
    a: "Yes. All-Access is $20 a month with no contract. Cancel from settings and your saved Vault work stays safe in your workspace.",
  },
  {
    q: "Can I buy just the directory export?",
    a: "Yes. Directory download is a one-time purchase for full contact CSV export without a subscription.",
  },
];

export default function PricingPage() {
  const courseCount = getCourses().length;
  const oneTimeProducts = getMarketplaceSkillProducts();
  const allAccessIncludesList = allAccessIncludes(courseCount);
  const allAccessPrice = formatPrice(ALL_ACCESS_PRICE_CENTS);
  const libraryPrice = formatPrice(LIBRARY_CENTS);
  const proPrice = formatPrice(PRO_PRICE_CENTS);
  const labelPrice = formatPrice(LABEL_PRICE_CENTS);
  const directoryPrice = formatPrice(DIRECTORY_DOWNLOAD_PRICE_CENTS);

  return (
    <div className="ap-aurora bg-white text-ink">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="ap-eyebrow">Pricing</p>
          <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-6xl">
            Simple pricing for music entrepreneurs.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-ink-soft sm:text-lg">
            Start free. Upgrade to All-Access when you are ready to move faster, or ask about the upcoming Label &amp; Enterprise plan.
          </p>
          <p className="mt-3 text-xs text-ink-faint">
            Guided Business Registration on{" "}
            <Link href="/free" className="font-semibold text-brand hover:underline">
              /free
            </Link>{" "}
            is free. Full under-$100 startup checklist at{" "}
            <Link href="/start" className="font-semibold text-brand hover:underline">
              /start
            </Link>
            .
          </p>
        </div>

        {/* Tier Cards */}
        <section className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {/* Free */}
          <article className="flex h-full flex-col rounded-[24px] border border-line bg-white p-8 shadow-ap transition-shadow hover:shadow-ap-xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-faint">
              Starter · Artist ID
            </p>
            <h2 className="mt-3 font-display text-2xl font-bold text-ink">Free</h2>
            <p className="mt-3 font-display text-5xl font-bold text-ink">
              $0
              <span className="text-lg font-medium text-ink-soft"> / month</span>
            </p>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              Everything you need to set up your artist profile and start official registration.
            </p>
            <ul className="mt-6 flex-1 space-y-3 text-sm text-ink-soft">
              {[
                "Public artist profile & handle",
                "Business registration wizard (EIN, LLC, bank checklist)",
                "Directory browsing & Academy previews",
                "Every Artist Shop playbook, including the EPK Builder",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-success" weight="fill" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/signup?next=/free"
              className="mt-8 rounded-full border border-line bg-white px-6 py-3 text-center text-sm font-semibold text-ink transition-colors hover:border-ink"
            >
              Start free
            </Link>
          </article>

          {/* All-Access */}
          <article
            id="pricing-all-access"
            className="relative flex h-full flex-col overflow-hidden rounded-[24px] border border-amber-300 bg-white p-8 shadow-ap-xl ring-1 ring-amber-500/10 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-brand before:to-gold"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">
                Pro Indie
              </p>
              <span className="rounded-full bg-brand px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                Most popular
              </span>
            </div>
            <h2 className="mt-3 font-display text-2xl font-bold text-ink">
              All-Access Agent
            </h2>
            <p className="mt-3 font-display text-5xl font-bold text-ink">
              {allAccessPrice}
              <span className="text-lg font-medium text-ink-soft"> / month</span>
            </p>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              The full AI music business operating system: all 7 teams, every playbook, and directory CSV access.
            </p>
            <ul className="mt-6 flex-1 space-y-3 text-sm text-ink-soft">
              {allAccessIncludesList.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" weight="fill" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <CheckoutButton
              slug={ALL_ACCESS_SLUG}
              label="Go All-Access"
              className="mt-8 w-full rounded-full bg-brand px-6 py-3.5 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
            />
            <p className="mt-3 text-center text-xs text-ink-faint">
              Cancel anytime via Stripe Customer Portal
            </p>
          </article>

          {/* Pro */}
          <article className="flex h-full flex-col rounded-[24px] border border-line bg-white p-8 shadow-ap transition-shadow hover:shadow-ap-xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-faint">
              Advanced · Single artist
            </p>
            <h2 className="mt-3 font-display text-2xl font-bold text-ink">Pro</h2>
            <p className="mt-3 font-display text-5xl font-bold text-ink">
              {proPrice}
              <span className="text-lg font-medium text-ink-soft"> / month</span>
            </p>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              Everything in All-Access, with higher limits for heavy AI use: 20x token capacity, priority processing, and expanded allowances.
            </p>
            <ul className="mt-6 flex-1 space-y-3 text-sm text-ink-soft">
              {[
                "Everything in All-Access",
                "2,000,000 daily tokens — 20x capacity (up from 5x)",
                "Priority processing",
                "Expanded allowances",
                "Cancel anytime, keep access until the end of your billing period",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-success" weight="fill" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <CheckoutButton
              slug={PRO_SLUG}
              label="Go Pro"
              className="mt-8 w-full rounded-full bg-ink px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand"
            />
            <p className="mt-3 text-center text-xs text-ink-faint">
              Cancel anytime via Stripe Customer Portal
            </p>
          </article>

          {/* Label / Enterprise */}
          <article className="flex h-full flex-col rounded-[24px] border border-line bg-parchment p-8 shadow-ap">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold-ink">
              Enterprise &amp; Agency
            </p>
            <h2 className="mt-3 font-display text-2xl font-bold text-ink">
              {labelCheckoutEnabled() ? "Label Roster" : "Label Roster (planned)"}
            </h2>
            <p className="mt-3 font-display text-5xl font-bold text-ink">
              {labelPrice}
              <span className="text-lg font-medium text-ink-soft"> / mo / artist</span>
            </p>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              For independent labels, management companies, and agencies running multiple artists.
            </p>
            <ul className="mt-6 flex-1 space-y-3 text-sm text-ink-soft">
              {LABEL_INCLUDES.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-ink" weight="fill" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <a
              href={rosterEnabled() ? "/for-managers" : `mailto:${CONTACT_EMAIL}?subject=Label%20plan%20interest`}
              className="mt-8 block w-full rounded-full bg-ink px-6 py-3.5 text-center text-sm font-semibold text-white transition-colors hover:bg-black"
            >
              {rosterEnabled() ? "See the roster workspace" : "Ask about the Label launch"}
            </a>
            <p className="mt-3 text-center text-xs text-ink-faint">
              {labelCheckoutEnabled() ? `From ${LABEL_MIN_SEATS} seats. Cancel anytime.` : "Planned pricing. Label billing is not active."}
            </p>
          </article>
        </section>

        {/* Directory one-time download */}
        <section className="mt-10">
          <article className="flex flex-col gap-6 rounded-[22px] border border-line bg-muted/35 p-7 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">
                One-time · No subscription
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold text-ink">
                Directory download ({directoryPrice} once)
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Full contact export of the industry directory (CSV). Unlock contacts and bulk export without a monthly subscription.
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
              <CheckoutButton
                slug={DIRECTORY_DOWNLOAD_SLUG}
                label={`Buy directory download · ${directoryPrice}`}
                className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand"
              />
              <p className="text-xs text-ink-faint sm:text-right">
                Or included with{" "}
                <Link href="#pricing-all-access" className="font-semibold text-brand hover:underline">
                  All-Access
                </Link>
              </p>
            </div>
          </article>
        </section>

        {/* Lifetime library */}
        <section className="mt-6">
          <article className="flex flex-col gap-6 rounded-[22px] border border-line bg-muted/35 p-7 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">
                One-time · Yours to keep
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold text-ink">
                Complete library ({libraryPrice} once)
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Every agent and skill as a download for Claude, ChatGPT, Cursor, Codex and Grok. Use them anywhere, forever. Running them inside Artispreneur is what All-Access ({allAccessPrice}/month) covers.
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
              <Link
                href="/marketplace?tab=downloads&buy=bundle:complete-library"
                className="rounded-full bg-ink px-6 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-brand"
              >
                Get the library · {libraryPrice}
              </Link>
              <p className="text-xs text-ink-faint sm:text-right">Included free while you are an All-Access member</p>
            </div>
          </article>
        </section>

        {/* Plan Comparison Table */}
        <section className="mt-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">
              Find the plan that fits.
            </h2>
          </div>

          <div className="mt-8 overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-muted/40 text-xs font-bold uppercase tracking-[0.1em] text-ink-faint">
                  <th className="px-5 py-4">Capability</th>
                  <th className="px-5 py-4">Starter ($0)</th>
                  <th className="px-5 py-4 text-brand">All-Access ({allAccessPrice})</th>
                  <th className="px-5 py-4">Pro ({proPrice})</th>
                  <th className="px-5 py-4">Label ({labelPrice}/seat)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {COMPARE_ROWS.map((row) => (
                  <tr key={row.feature} className="hover:bg-muted/20">
                    <td className="px-5 py-3.5 font-medium text-ink">{row.feature}</td>
                    {[row.free, row.pro, row.proTier, row.enterprise].map((val, idx) => (
                      <td key={idx} className="px-5 py-3.5 text-ink-soft">
                        {val === true ? (
                          <CheckCircle className="h-4 w-4 text-success" weight="fill" />
                        ) : val === false ? (
                          <Minus className="h-4 w-4 text-ink-faint" />
                        ) : (
                          <span className="text-xs font-semibold text-ink">{val}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Artist Shop Skills */}
        <section className="mt-20">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">
              {MARKETPLACE_SKILL_COUNT} Artist Shop playbooks, free for members.
            </h2>
            <p className="mt-3 text-base text-ink-soft">
              Sign in and run any playbook directly in your workspace or Artist tools.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {oneTimeProducts.slice(0, 9).map((p) => (
              <article
                key={p.slug}
                className="flex h-full flex-col justify-between rounded-2xl border border-line bg-white p-6 shadow-ap"
              >
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">
                    {p.group}
                  </p>
                  <h3 className="mt-2 font-display text-xl font-bold text-ink">{p.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{p.blurb}</p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                  <span className="font-display text-xl font-bold text-ink">Free</span>
                  <Link
                    href={`/services/${p.slug}`}
                    className="rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand"
                  >
                    Run playbook
                  </Link>
                </div>
              </article>
            ))}
          </div>
          <div className="mt-6 text-center">
            <Link href="/services" className="text-sm font-bold text-brand hover:underline">
              View all {MARKETPLACE_SKILL_COUNT} playbooks
            </Link>
          </div>
        </section>

        <div className="mt-20">
          <VsChatGptMatrix />
        </div>

        {/* FAQ */}
        <section className="mt-20">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">
              Questions, answered.
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {FAQS.map((f) => (
              <div key={f.q} className="rounded-2xl border border-line bg-muted/30 p-6">
                <h3 className="font-display text-lg font-bold text-ink">{f.q}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{f.a}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 text-center text-xs text-ink-soft">
            Legal policies:{" "}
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
    </div>
  );
}
