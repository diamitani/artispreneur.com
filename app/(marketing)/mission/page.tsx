import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/primitives";

/**
 * WS13 Campaign landing: C12 The Mission, $20K a year.
 * Source of truth: CAMPAIGN-TEST-PACKAGE-2026-10-23.md, Campaign 12, Landing
 * page, plus MISSION-AND-FOCUS-2026-10-23.md.
 * Five required sections: hero with the exact hook, the mission number with
 * sourced anchors only, your distance (teaser of the worth dashboard
 * distance view), the next actions, and the deal in plain words.
 * Primary CTA: See My Distance to $20K, into the worth dashboard.
 * Sourcing rule (absolute, per the package): the size of the $20K cohort is
 * never stated until it is sourced, so no $20K cohort number appears on
 * this page. The only statistics printed are the verified Loud & Clear 2025
 * anchors, each with its source line.
 *
 * TODO(WS12): emit landing_view (mission_landing_view) with the Part 1
 * attribution properties through the WS12 client helper when it lands in
 * tree. No WS12 landing helper exists at build time; do not fork it here.
 * The sample distance view below carries SAMPLE labels on every figure.
 */

export const metadata: Metadata = {
  title: "Get to $20,000 a year from your music: the Artispreneur mission",
  description:
    "See exactly how far your music is from $20,000 a year, and the next actions that close the gap: unclaimed royalties, registration gaps, splits unsigned. We share in their wealth and growth, not just another taker.",
  alternates: { canonical: "/mission" },
};

const DISTANCE_HREF = `/signup?next=${encodeURIComponent("/app/worth")}`;

const ANCHORS = [
  {
    figure: "About 81,000 artists",
    label: "earned $10,000 or more from Spotify alone in 2025",
  },
  {
    figure: "About 13,800 artists",
    label: "earned $100,000 or more from Spotify alone in 2025",
  },
  {
    figure: "About 1,500 artists",
    label: "earned $1,000,000 or more from Spotify alone in 2025",
  },
];

const ACTIONS = [
  {
    title: "Recover the unclaimed",
    body: "Run the free royalty health check and see where your songs may have money sitting unclaimed. Recover takes a fee only on royalties actually recovered.",
    href: "/recover",
    cta: "Start the free health check",
  },
  {
    title: "Register the gaps",
    body: "Works that are not registered cannot be matched to plays. The health check names the MLC, PRO, publishing and metadata gaps to close, song by song.",
    href: "/recover",
    cta: "See what we check",
  },
  {
    title: "Sign the splits",
    body: "Unsigned splits block registration and payment. Create a split sheet free, send one link, and keep registration locked until splits total 100 percent and everyone has signed.",
    href: "/split-sheets",
    cta: "Create a free split sheet",
  },
];

export default function MissionPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Section 1: Hero */}
      <section>
        <Eyebrow>The Artispreneur mission</Eyebrow>
        <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
          Get to $20,000 a year from your music
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">
          The mission in one line: help more artists reach $20,000 a year or
          more from their music, growing that artist count toward 1,000,000.
        </p>
        <p className="mt-4 max-w-2xl leading-relaxed text-ink-soft">
          See exactly how far your music is from $20,000 a year, and the next
          actions that close the gap: unclaimed royalties, registration gaps,
          splits unsigned. Start with your free distance check.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href={DISTANCE_HREF} size="lg">
            See My Distance to $20K
          </ButtonLink>
          <ButtonLink href="/worth" variant="secondary" size="lg">
            Open the Worth Dashboard page
          </ButtonLink>
        </div>
      </section>

      {/* Section 2: The mission number, sourced anchors only */}
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold text-ink">
          The mission number
        </h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-ink-soft">
          The goal is a count: artists earning $20,000 a year or more from
          their music, growing toward 1,000,000. We do not print a current
          size for the $20,000 cohort, because that figure is not sourced
          yet and we will not invent it. The verified anchors below show the
          ground the mission stands on, and the current count, once sourced,
          is published and tracked on the{" "}
          <Link href="/daily" className="font-semibold text-brand hover:underline">
            Daily News
          </Link>{" "}
          and State of Independence surfaces.
        </p>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {ANCHORS.map((a) => (
            <li
              key={a.figure}
              className="rounded-ap border border-line bg-card p-6 shadow-ap"
            >
              <p className="font-display text-2xl font-bold text-ink">
                {a.figure}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {a.label}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-ink-faint">
          Source for all three anchors: Spotify Loud &amp; Clear 2025.
        </p>
        <p className="mt-6 max-w-3xl leading-relaxed text-ink-soft">
          The step from $10,000 to $20,000 a year is mostly operational:
          works registered, splits signed, and money claimed on time. That is
          the work Artispreneur is built to do, one artist at a time.
        </p>
      </section>

      {/* Section 3: Your distance */}
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold text-ink">
          Your distance, in one view
        </h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-ink-soft">
          The worth dashboard shows your distance to $20K: what your catalog
          earns now, what is stuck in unclaimed royalties and registration
          gaps, and the next actions that close the gap. Connect or enter
          your catalog signals and the gap breaks into recoverable blocks.
        </p>
        <div
          aria-label="Sample distance view"
          className="mt-8 rounded-ap border border-line bg-elevated p-6 sm:p-8"
        >
          <p className="inline-block rounded-full bg-gold-soft px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-gold-ink">
            Sample distance view
          </p>
          <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-medium text-ink-soft">
              Your music income (SAMPLE)
            </p>
            <p className="text-sm font-semibold text-ink">
              Goal: $20,000 a year
            </p>
          </div>
          <div
            className="mt-3 h-4 overflow-hidden rounded-full bg-line"
            role="img"
            aria-label="Sample progress bar partway to 20,000 dollars a year"
          >
            <div className="h-full w-3/5 rounded-full bg-brand" />
          </div>
          <ul className="mt-5 grid gap-3 text-sm sm:grid-cols-3">
            {[
              "Unclaimed royalties (SAMPLE)",
              "Registration gaps (SAMPLE)",
              "Unsigned splits (SAMPLE)",
            ].map((b) => (
              <li
                key={b}
                className="rounded-[10px] border border-line bg-card px-4 py-3 font-medium text-ink"
              >
                {b}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-ink-faint">
            SAMPLE view. The bar and blocks show the shape of the distance
            view with sample data, not a real artist position.
          </p>
        </div>
      </section>

      {/* Section 4: The next actions */}
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold text-ink">
          The next actions that close the gap
        </h2>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {ACTIONS.map((a) => (
            <li
              key={a.title}
              className="flex flex-col rounded-ap border border-line bg-card p-6 shadow-ap"
            >
              <h3 className="font-display text-lg font-bold text-ink">
                {a.title}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">
                {a.body}
              </p>
              <Link
                href={a.href}
                className="mt-4 font-semibold text-brand hover:underline"
              >
                {a.cta}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Section 5: The deal, in plain words */}
      <section className="mt-16 rounded-ap bg-ink p-8 text-white sm:p-10">
        <h2 className="font-display text-3xl font-bold">
          We share in their wealth and growth, not just another taker
        </h2>
        <p className="mt-4 max-w-3xl leading-relaxed text-white/80">
          That line is the deal, not a slogan. Artispreneur earns when
          artists grow: success fees on recovered money, at 10 to 15 percent
          of royalties actually recovered only; the All-Access plan at $9.99
          per month, billed monthly, priced as an investment the artist
          recoups; and an admin share on
          collections. We share in your growth when you get there, not
          before.
        </p>
        <div className="mt-8">
          <ButtonLink href={DISTANCE_HREF} variant="gold" size="lg">
            See My Distance to $20K
          </ButtonLink>
        </div>
        <p className="mt-4 text-sm text-white/70">
          The distance check starts free. Read how the number is built on{" "}
          <Link href="/worth" className="font-semibold text-white underline">
            the Worth page
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
