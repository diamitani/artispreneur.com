import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/primitives";

/**
 * WS13 Campaign landing: C4 Worth dashboard.
 * Source of truth: CAMPAIGN-TEST-PACKAGE-2026-10-23.md, Campaign 4, Landing page.
 * Five required sections: hero with a labeled sample dashboard, how the number
 * is built, deal use cases, sample artist walkthrough, pricing and FAQ.
 * Primary CTA: Connect My Catalog, See My Worth (the package CTA carries an
 * em dash; the package copy rule bans em dashes, so a colon is used here and
 * the tension is flagged in the WS13 report). Target: the WS9 in-app worth
 * dashboard at /app/worth, through signup.
 *
 * TODO(WS12): emit landing_view (worth_landing_view) with the Part 1
 * attribution properties through the WS12 client helper when it lands in
 * tree. No WS12 landing helper exists at build time; do not fork it here.
 * Every number in the sample views on this page is SAMPLE data and is
 * labeled SAMPLE wherever it appears.
 */

export const metadata: Metadata = {
  title: "What is your catalog worth? The Worth Dashboard",
  description:
    "See the real value of your songs in one dashboard so you can price deals, advances and sync offers without guessing. All-Access is $20 per month.",
  alternates: { canonical: "/worth" },
};

const CONNECT_HREF = `/signup?next=${encodeURIComponent("/app/worth")}`;

const SIGNALS = [
  {
    title: "Verified streaming",
    body: "Your released tracks, their streaming performance and how long the catalog has been earning. Pulled from the sources your catalog already reports to, not typed in by hand.",
  },
  {
    title: "Audience signals",
    body: "Listeners, followers and engagement across your profiles, the proof that the catalog keeps finding new ears instead of only replaying old ones.",
  },
  {
    title: "Revenue signals",
    body: "What the catalog actually earns: streaming, publishing, sync and neighboring income where you connect or enter it. The worth view is built on earned money first, projections second.",
  },
];

const DEALS = [
  {
    title: "An advance offer",
    body: "An advance is priced against future earnings. With your number in hand, you can tell whether the offer pays you fairly for the years it covers.",
  },
  {
    title: "A catalog buyout",
    body: "A buyer will price your catalog from their model. Your worth view gives you a number of your own to negotiate from, before you answer.",
  },
  {
    title: "A sync license",
    body: "Sync fees get set track by track. Knowing what a song earns and how it performs helps you price the license instead of accepting the first figure named.",
  },
  {
    title: "A label negotiation",
    body: "Admin deals, distribution deals and label offers all turn on the same question: what is this catalog worth today? Walk in with the answer already built.",
  },
];

const FAQ = [
  {
    q: "What connections does the dashboard need?",
    a: "Your catalog connection comes first: your released tracks and streaming sources. Revenue and audience signals sharpen the number as you connect or enter them. You can start with the catalog and add sources over time.",
  },
  {
    q: "Who can see my numbers?",
    a: "Only you. Your worth view is private to your account. Nothing about your catalog value is published, shared with other artists, or used in ads.",
  },
  {
    q: "Is the sample on this page a real artist?",
    a: "No. Every figure in the sample dashboard and the sample walkthrough is sample data, labeled SAMPLE, built to show the shape of the view. Your dashboard shows your numbers only.",
  },
  {
    q: "What does it cost?",
    a: "The Worth Dashboard is part of All-Access at $20 per month, billed monthly. Connect your catalog free to start; the subscription is what keeps the full worth view live and updating.",
  },
];

function SampleDashboard() {
  return (
    <aside
      aria-label="Sample worth dashboard"
      className="rounded-ap border border-line bg-elevated p-6"
    >
      <p className="inline-block rounded-full bg-gold-soft px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-gold-ink">
        Sample dashboard
      </p>
      <p className="mt-4 text-sm font-medium text-ink-soft">
        Catalog worth (SAMPLE)
      </p>
      <p className="font-display text-4xl font-bold text-ink">$18,400</p>
      <ul className="mt-4 space-y-3 text-sm">
        {[
          ["Tracks connected", "24 (SAMPLE)"],
          ["Registration coverage", "82% (SAMPLE)"],
          ["Distance to $20,000 a year", "$3,150 (SAMPLE)"],
          ["Unclaimed signals found", "3 (SAMPLE)"],
        ].map(([label, value]) => (
          <li
            key={label}
            className="flex items-center justify-between gap-3 rounded-[10px] border border-line bg-card px-4 py-3"
          >
            <span className="font-medium text-ink">{label}</span>
            <span className="text-xs font-semibold text-ink-soft">{value}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs leading-relaxed text-ink-faint">
        SAMPLE data throughout. Fictional figures shown to preview the
        dashboard shape, not a real artist catalog.
      </p>
    </aside>
  );
}

export default function WorthPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Section 1: Hero with sample dashboard */}
      <section className="grid gap-10 lg:grid-cols-[1fr_380px] lg:items-start">
        <div>
          <Eyebrow>Worth Dashboard</Eyebrow>
          <h1 className="mt-4 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
            What is your catalog worth?
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">
            See the real value of your songs in one dashboard so you can price
            deals, advances, and sync offers without guessing.
          </p>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-soft">
            Built for the artists already earning from their music: about
            81,000 artists earned $10,000 or more from Spotify alone in 2025.
            Source: Spotify Loud &amp; Clear 2025.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={CONNECT_HREF} size="lg">
              Connect My Catalog: See My Worth
            </ButtonLink>
            <ButtonLink href="#sample-walkthrough" variant="secondary" size="lg">
              View A Sample Dashboard
            </ButtonLink>
          </div>
          <form
            action="/signup"
            method="get"
            className="mt-8 flex max-w-md gap-2"
          >
            <input data-clarity-mask="true" type="hidden" name="next" value="/app/worth" />
            <label htmlFor="worth-email" className="sr-only">
              Email address
            </label>
            <input data-clarity-mask="true"
              id="worth-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className="h-11 w-full min-w-0 rounded-[10px] border border-line bg-elevated px-3 text-sm text-ink focus:border-brand focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-11 shrink-0 items-center rounded-[10px] border border-line bg-card px-4 text-sm font-semibold text-ink transition-colors hover:border-ink"
            >
              Start free
            </button>
          </form>
        </div>
        <SampleDashboard />
      </section>

      {/* Section 2: How the number is built */}
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold text-ink">
          How the number is built
        </h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">
          One clear worth view, built from three kinds of proof. No single
          distributor tab or royalty statement tells the whole story, so the
          dashboard reads them together.
        </p>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {SIGNALS.map((s) => (
            <li
              key={s.title}
              className="rounded-ap border border-line bg-card p-6 shadow-ap"
            >
              <h3 className="font-display text-lg font-bold text-ink">
                {s.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {s.body}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* Section 3: Deal use cases */}
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold text-ink">
          Know your number before you deal
        </h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {DEALS.map((d) => (
            <li
              key={d.title}
              className="rounded-ap border border-line bg-card p-6 shadow-ap"
            >
              <h3 className="font-display text-lg font-bold text-ink">
                {d.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {d.body}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* Section 4: Sample artist walkthrough */}
      <section id="sample-walkthrough" className="mt-16 scroll-mt-24">
        <h2 className="font-display text-3xl font-bold text-ink">
          A sample walkthrough
        </h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">
          SAMPLE walkthrough. One fictional catalog, from connection to worth
          view. No real artist, and no testimonial: the steps below are the
          product flow, with sample figures.
        </p>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              title: "Connect the catalog (SAMPLE)",
              body: "A fictional artist with 24 released tracks (SAMPLE) connects the catalog. The dashboard reads the tracks, their age, and their streaming history.",
            },
            {
              title: "Signals come together (SAMPLE)",
              body: "Audience and revenue signals join the streaming picture. Registration coverage lands at 82% (SAMPLE), with 3 unclaimed signals flagged (SAMPLE).",
            },
            {
              title: "The worth view (SAMPLE)",
              body: "One number: $18,400 catalog worth (SAMPLE), plus the distance to $20,000 a year in music income: $3,150 (SAMPLE), and the next actions that close it.",
            },
          ].map((s, i) => (
            <li
              key={s.title}
              className="rounded-ap border border-line bg-elevated p-6"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                {i + 1}
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-ink">
                {s.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {s.body}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Section 5: Pricing and FAQ */}
      <section className="mt-16">
        <div className="rounded-ap border border-line bg-elevated p-8">
          <h2 className="font-display text-3xl font-bold text-ink">Pricing</h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">
            All-Access is $20 per month, billed monthly. The Worth Dashboard is
            included, alongside the full audit, the contract sender, the EPK
            builder and the rest of the platform. Your numbers stay private to
            your account: the dashboard is a view for you, not a listing for
            anyone else. Full detail on{" "}
            <Link href="/pricing" className="font-semibold text-brand hover:underline">
              Pricing
            </Link>
            .
          </p>
        </div>
        <h2 className="mt-12 font-display text-3xl font-bold text-ink">
          Questions
        </h2>
        <div className="mt-6 divide-y divide-line rounded-ap border border-line bg-card">
          {FAQ.map((f) => (
            <details key={f.q} className="group p-5">
              <summary className="cursor-pointer list-none font-semibold text-ink marker:hidden">
                <span className="flex items-center justify-between gap-4">
                  {f.q}
                  <span
                    className="text-brand transition-transform group-open:rotate-45"
                    aria-hidden
                  >
                    +
                  </span>
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                {f.a}
              </p>
            </details>
          ))}
        </div>
        <div className="mt-10 rounded-ap bg-brand p-10 text-center">
          <h2 className="font-display text-3xl font-bold text-white">
            Know your number
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-white/90">
            If your music earns, your catalog has a number. Know it before the
            next offer arrives.
          </p>
          <div className="mt-6">
            <ButtonLink
              href={CONNECT_HREF}
              variant="secondary"
              size="lg"
              className="border-white bg-white text-brand hover:bg-white/90"
            >
              Connect My Catalog: See My Worth
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}
