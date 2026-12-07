import Link from "next/link";
import { START_PATH_LINE_ITEMS } from "@/lib/content";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { formatPriceCents, ALL_ACCESS_PRICE_CENTS } from "@/lib/products";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "Start a music business for $100 or less",
  description:
    "Honest checklist: EIN $0, state LLC fee called out separately, All-Access $9.99 per month, billed monthly. Software + federal EIN stays at or under $100. Start in Workspace.",
  path: "/start",
});

export default function StartHundredPathPage() {
  const allAccess = formatPriceCents(ALL_ACCESS_PRICE_CENTS);
  const softwareItems = START_PATH_LINE_ITEMS.filter((i) => i.inSoftwareCeiling);
  const stateItems = START_PATH_LINE_ITEMS.filter((i) => !i.inSoftwareCeiling);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeading
        as="h1"
        eyebrow="The $100 path"
        title="Start your music business for $100 or less."
        sub="Software + federal EIN stays under $100. State LLC filing is separate — you pay the state — so we never over-promise. Same numbers as Pricing."
        className="mb-6"
      />

      <p className="mb-10 max-w-2xl text-sm leading-relaxed text-ink-soft">
        Guided Business Registration Setup on{" "}
        <Link href="/free" className="font-semibold text-brand hover:underline">
          /free
        </Link>{" "}
        is free. Paid agent runs (EIN/LLC filing assist, PRO setup as a billed
        service) are labeled on{" "}
        <Link href="/services" className="font-semibold text-brand hover:underline">
          Services
        </Link>{" "}
        and included with All-Access on{" "}
        <Link href="/pricing" className="font-semibold text-brand hover:underline">
          Pricing
        </Link>
        . Free includes 20 assistant messages/day on free models. Bring
        your own free AI key for unlimited.
      </p>

      {/* Software + federal ceiling */}
      <section className="mb-8">
        <h2 className="font-display text-xl font-bold text-ink">
          Under $100 — software + federal EIN
        </h2>
        <p className="mt-2 text-sm text-ink-soft">
          Artispreneur All-Access ({allAccess} per month, billed monthly) plus a
          free IRS EIN keeps the Artispreneur + federal piece well under $100.
          Free includes 20 assistant messages/day on free models, and
          All-Access carries 5× token capacity.
        </p>
        <ul className="mt-6 space-y-4">
          {softwareItems.map((item) => (
            <li
              key={item.id}
              className="rounded-ap border border-line bg-card p-6 shadow-ap"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-ink">
                  {item.label}
                </h3>
                <span className="rounded-full bg-brand/10 px-3 py-1 text-sm font-bold text-brand">
                  {item.costLabel}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                {item.detail}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* State LLC called out */}
      <section className="mb-10">
        <h2 className="font-display text-xl font-bold text-ink">
          Separate — you pay the state
        </h2>
        <p className="mt-2 text-sm text-ink-soft">
          LLC formation fees are set by your state. We guide the filing; we do
          not pocket a formation markup. This line is{" "}
          <strong className="text-ink">not</strong> inside the $100 software
          ceiling.
        </p>
        <ul className="mt-6 space-y-4">
          {stateItems.map((item) => (
            <li
              key={item.id}
              className="rounded-ap border border-gold/40 bg-gold-soft/40 p-6 shadow-ap"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-ink">
                  {item.label}
                </h3>
                <span className="rounded-full bg-ink/10 px-3 py-1 text-sm font-bold text-ink">
                  {item.costLabel}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                {item.detail}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* What you get */}
      <section className="mb-10 rounded-ap border border-line bg-elevated p-8">
        <h2 className="font-display text-xl font-bold text-ink">
          What opens in Workspace
        </h2>
        <ul className="mt-4 space-y-3 text-sm text-ink-soft">
          {[
            "A 7-agent AI team: Manager, Business Manager, Publicist, Release Manager, Booking Agent, Content Director and Outreach Manager",
            "Free Package guided setup — EIN, LLC, bank checklist, PRO, track claiming",
            `${DIRECTORY_TOTAL_LABEL}-contact industry directory (browse free; contacts/CSV with All-Access)`,
            "Flagship team skills on All-Access — paid agent runs labeled; guided setup stays free",
            "First Session: pick EIN, EPK, or Release plan → Library artifact on the right team",
          ].map((line) => (
            <li key={line} className="flex gap-3">
              <span className="font-bold text-brand">✓</span>
              <span>{line}</span>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm leading-relaxed text-ink-soft">
          Path C is Workspace-first: teams + Library/Canvas in the browser. No
          local runtime download required to start.
        </p>
      </section>

      {/* CTAs */}
      <div className="rounded-ap bg-brand p-10 text-center">
        <h2 className="font-display text-3xl font-bold text-white">
          Ready to start under $100?
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-white/90">
          Sign up free → Intake → First Session (EIN, EPK, or Release plan) →
          Library artifact on the right team.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/signup?next=/intake"
            className="inline-block rounded-ap bg-white px-8 py-3.5 font-semibold text-brand shadow-ap transition-transform hover:-translate-y-0.5"
          >
            Sign up & start Intake
          </Link>
          <Link
            href="/first-session"
            className="inline-block rounded-ap border border-white/60 px-8 py-3.5 font-semibold text-white transition-colors hover:bg-white/10"
          >
            First Session →
          </Link>
        </div>
        <p className="mt-5 text-sm text-white/80">
          Step-by-step free guides:{" "}
          <Link href="/free" className="font-semibold underline hover:text-white">
            Free Package
          </Link>
          {" · "}
          <Link href="/pricing" className="font-semibold underline hover:text-white">
            Full Pricing
          </Link>
        </p>
      </div>
    </div>
  );
}
