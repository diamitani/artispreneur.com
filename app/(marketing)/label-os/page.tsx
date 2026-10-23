import type { Metadata } from "next";
import Link from "next/link";
import { Eyebrow } from "@/components/ui/primitives";
import { RosterReviewForm } from "./RosterReviewForm";

/**
 * WS13 Campaign landing: C5 Label OS for labels (B2B).
 * Source of truth: CAMPAIGN-TEST-PACKAGE-2026-10-23.md, Campaign 5, Landing
 * page (read in full, lines 327 to 392 of the package).
 * Five required sections: hero with hook, roster dashboard visual and the
 * book a roster review form; roster pain (the three leaks); product; seat
 * math at 5, 10 and 25 seats with the free roster health check on 3 artists;
 * proof and risk reversal with FAQ.
 * Primary CTA: Book a roster review. Seat offer presented as the package
 * writes it: $99 per artist seat per month. Pricing page and products.ts
 * are not edited by WS13; the tension between this offer and the current
 * in-app Label posture is flagged in the WS13 report, not resolved here.
 *
 * TODO(WS12): emit landing_view (label_landing_view) with the Part 1
 * attribution properties through the WS12 client helper when it lands in
 * tree. No WS12 landing helper exists at build time; do not fork it here.
 * No roster screenshot is shown: WS9 roster captures are not a public sales
 * asset yet (package creative brief), so the visual below is a labeled
 * schematic, not a product screenshot and not earnings data.
 */

export const metadata: Metadata = {
  title: "Label OS: your whole roster, registered and claimed",
  description:
    "One workspace where every artist on your roster has registrations checked, royalty gaps flagged, and releases tracked in one place. $99 per artist seat per month.",
  alternates: { canonical: "/label-os" },
};

const LEAKS = [
  {
    title: "Unregistered works",
    body: "A release goes live and the work never gets registered, or gets registered under a different title or writer name. Multiply by a roster and some share of your catalog is earning into a void.",
  },
  {
    title: "Unclaimed recordings",
    body: "Recordings get delivered but never claimed on the platforms that pay for them. Nobody notices, because no single view shows claimed and unclaimed side by side.",
  },
  {
    title: "Split and metadata drift",
    body: "An artist changes a stage name. A split never gets filed. Metadata set at delivery quietly diverges from the paperwork. Across a roster, drift is not an exception; it is the default.",
  },
];

const PRODUCT = [
  {
    title: "Roster view",
    body: "Every artist on the roster in one dashboard, each with a plain status: registered, claimed, or at risk. The question a label should answer in one screen.",
  },
  {
    title: "Team seats",
    body: "One seat per artist, with team roles for the people who run the roster. Managers, admins and artists each see the work that belongs to them.",
  },
  {
    title: "Consolidated royalty analytics",
    body: "Royalty signals rolled up across the roster, with gaps flagged as tasks with an owner, instead of discoveries made months later in a spreadsheet.",
  },
];

const SEAT_MATH = [
  { seats: 5, monthly: "$495 per month", yearly: "$5,940 per year" },
  { seats: 10, monthly: "$990 per month", yearly: "$11,880 per year" },
  { seats: 25, monthly: "$2,475 per month", yearly: "$29,700 per year" },
];

const FAQ = [
  {
    q: "Does Label OS replace our distributor?",
    a: "No. Label OS sits above distribution: it tracks registrations, claims and royalty signals for the roster. Your distributor still delivers the music.",
  },
  {
    q: "Does it replace our PRO or royalty accountant?",
    a: "No. It shows registration and claim status in one view and flags gaps as tasks. Your PRO relationships and your royalty accounting stay yours; Label OS makes their inputs complete and current.",
  },
  {
    q: "What happens in the free roster health check?",
    a: "We take 3 artists from your roster and check their registrations and claims the same way the full workspace does. You see the roster view with your own artists in it, including any gaps found, before any seat decision.",
  },
  {
    q: "What data is needed to start?",
    a: "Your roster list, release catalog basics per artist, and the registration details you already hold. The health check starts from what you have; missing data is itself one of the findings.",
  },
  {
    q: "What is never shared?",
    a: "Your roster data is never shared with other labels, never used to market to your artists directly, and never shown outside your workspace. Each artist's numbers stay inside your account.",
  },
];

export default function LabelOsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Section 1: Hero with form */}
      <section id="book" className="grid scroll-mt-24 gap-10 lg:grid-cols-[1fr_380px] lg:items-start">
        <div>
          <Eyebrow>Label OS for labels and managers</Eyebrow>
          <h1 className="mt-4 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
            Your whole roster, registered and claimed
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">
            Artispreneur Label OS gives labels and managers one roster
            dashboard with team seats and consolidated royalty analytics for
            every artist you represent. See who is registered, who is
            claimed, and who has money sitting uncollected.
          </p>
          <p className="mt-4 text-sm font-medium text-ink-soft">
            $99 per artist seat per month. Built for rosters of 5 to 50
            artists.
          </p>

          {/* Roster dashboard visual: labeled schematic, not a screenshot. */}
          <div
            aria-label="Schematic of the roster view"
            className="mt-10 rounded-ap border border-line bg-elevated p-6"
          >
            <p className="inline-block rounded-full bg-gold-soft px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-gold-ink">
              Schematic, not a screenshot
            </p>
            <ul className="mt-4 space-y-3 text-sm">
              {[
                ["Artist row", "Registered"],
                ["Artist row", "Claimed"],
                ["Artist row", "Gap found: task assigned"],
                ["Artist row", "At risk: split not filed"],
              ].map(([label, status]) => (
                <li
                  key={status}
                  className="flex items-center justify-between gap-3 rounded-[10px] border border-line bg-card px-4 py-3"
                >
                  <span className="font-medium text-ink">{label}</span>
                  <span className="text-xs font-semibold text-ink-soft">
                    {status}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-ink-faint">
              How the roster view is organized. No artist names, no earnings
              figures: demo captures come from the real product only.
            </p>
          </div>
        </div>
        <RosterReviewForm />
      </section>

      {/* Section 2: Roster pain, the three leaks */}
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold text-ink">
          Where a roster quietly leaks money
        </h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">
          Most royalty gaps are not fraud. They are admin drift, multiplied by
          every artist on the roster.
        </p>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {LEAKS.map((l) => (
            <li
              key={l.title}
              className="rounded-ap border border-line bg-card p-6 shadow-ap"
            >
              <h3 className="font-display text-lg font-bold text-ink">
                {l.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {l.body}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* Section 3: Product */}
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold text-ink">
          One workspace for the whole roster
        </h2>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {PRODUCT.map((p) => (
            <li
              key={p.title}
              className="rounded-ap border border-line bg-card p-6 shadow-ap"
            >
              <h3 className="font-display text-lg font-bold text-ink">
                {p.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {p.body}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-ink-soft">
          Signed-in label workspaces live at{" "}
          <Link href="/app/label-os" className="font-semibold text-brand hover:underline">
            the roster workspace
          </Link>
          . For the wider label and manager picture, see{" "}
          <Link href="/for-managers" className="font-semibold text-brand hover:underline">
            For Labels and Managers
          </Link>
          .
        </p>
      </section>

      {/* Section 4: Seat math */}
      <section className="mt-16 rounded-ap border border-line bg-elevated p-8">
        <h2 className="font-display text-3xl font-bold text-ink">Seat math</h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">
          $99 per artist seat per month. No platform fee on top, and the entry
          offer is a free roster health check on 3 artists, so the first view
          of your roster costs nothing.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {SEAT_MATH.map((s) => (
            <div
              key={s.seats}
              className="rounded-[10px] border border-line bg-card p-6 text-center"
            >
              <p className="font-display text-3xl font-bold text-ink">
                {s.seats} seats
              </p>
              <p className="mt-2 text-sm font-semibold text-ink">{s.monthly}</p>
              <p className="mt-1 text-sm text-ink-soft">{s.yearly}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 5: Proof and risk reversal + FAQ */}
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold text-ink">
          Start with the health check, not a contract
        </h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-ink-soft">
          The free roster health check runs on 3 of your artists. You see
          their registration and claim status in the roster view, including
          any gaps, before you decide on a single seat. The data needed is
          the roster and catalog information you already hold. Your roster
          data is never shared outside your workspace, and Label OS does not
          replace your distributor, your PRO, or your royalty accountant.
        </p>
        <div className="mt-8 divide-y divide-line rounded-ap border border-line bg-card">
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
        <div className="mt-10 rounded-ap bg-ink p-10 text-center">
          <h2 className="font-display text-3xl font-bold text-white">
            Registered, claimed, or at risk?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-white/80">
            If you cannot answer that for every seat on your roster in one
            screen, that is the problem Label OS solves.
          </p>
          <div className="mt-6">
            <a
              href="#book"
              className="inline-flex h-12 items-center rounded-xl bg-gold px-6 text-base font-semibold text-ink shadow-ap transition hover:brightness-95"
            >
              Book a roster review
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
