import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { rosterEnabled } from "@/lib/roster/flags";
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
 * Primary CTA: Ask about Label OS. Label is on waitlist; the displayed
 * seat price is $25 per artist seat per month, billed monthly, per the
 * 2026-10-28 pricing ladder (WS2 sweep). Pricing page and products.ts
 * are owned by WS1 and WS4 respectively and are not edited here.
 *
 * TODO(WS12): emit landing_view (label_landing_view) with the Part 1
 * attribution properties through the WS12 client helper when it lands in
 * tree. No WS12 landing helper exists at build time; do not fork it here.
 * No roster screenshot is shown: WS9 roster captures are not a public sales
 * asset yet (package creative brief), so the visual below is a labeled
 * schematic, not a product screenshot and not earnings data.
 */

export const metadata: Metadata = {
  title: "Label OS: a planned workspace for your roster",
  description:
    "Explore the planned Label OS roster workspace and join the waitlist. Roster views, team seats and consolidated royalty analytics are not available for purchase yet.",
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
    body: "Planned: every artist on the roster in one dashboard, each with a plain status: registered, claimed, or at risk. The question a label should answer in one screen.",
  },
  {
    title: "Team seats",
    body: "Planned: one seat per artist, with team roles for the people who run the roster. Managers, admins and artists each see the work that belongs to them.",
  },
  {
    title: "Consolidated royalty analytics",
    body: "Planned: royalty signals rolled up across the roster, with gaps flagged as tasks with an owner, instead of discoveries made months later in a spreadsheet.",
  },
];

const SEAT_MATH = [
  { seats: 5, monthly: "$125 per month" },
  { seats: 10, monthly: "$250 per month" },
  { seats: 25, monthly: "$625 per month" },
];

const FAQ = [
  {
    q: "Does Label OS replace our distributor?",
    a: "No. Label OS is planned to sit alongside distribution, not deliver music. Your distributor still handles delivery.",
  },
  {
    q: "Does it replace our PRO or royalty accountant?",
    a: "No. The planned view would help organize registration and claim status. It does not replace your PRO relationships or professional royalty accounting.",
  },
  {
    q: "What happens in the free roster health check?",
    a: "The review request opens an email for you to send to our team. Ask about a review of 3 artists and the planned workspace. Availability and scope need to be confirmed by the team; sending a request does not book a review.",
  },
  {
    q: "What data is needed to start?",
    a: "Your roster list, release catalog basics per artist, and the registration details you already hold. The health check starts from what you have; missing data is itself one of the findings.",
  },
  {
    q: "What is never shared?",
    a: "The page shows a fictional concept, not your private roster. Do not send private artist data through the enquiry form. Ask the team about data handling before sharing a roster.",
  },
];

export default function LabelOsPage() {
  // This is the waitlist page. Once the roster is open, send people to the real thing.
  if (rosterEnabled()) redirect("/for-managers");
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Section 1: Hero with form */}
      <section id="book" className="grid scroll-mt-24 gap-10 lg:grid-cols-[1fr_380px] lg:items-start">
        <div>
          <Eyebrow>Label OS for labels and managers</Eyebrow>
          <h1 className="mt-4 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
            Your whole roster. One planned workspace.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">
            Artispreneur Label OS is planned to bring your roster into one
            workspace, with team seats and consolidated royalty analytics.
            These features are in planning, not available to buy or use yet.
            Explore the idea and ask about the waitlist.
          </p>
          <p className="mt-4 text-sm font-medium text-ink-soft">
            $25 per artist seat per month, billed monthly. Label is on
            waitlist. Built for rosters of 5 to 50 artists.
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
              Concept for the planned roster view, not a live product screen.
              No real artists, registrations or earnings are shown.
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
          Planned for the whole roster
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
          Explore the existing signed-in label area at{" "}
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
          Planned pricing is $25 per artist seat per month, billed monthly.
          These examples show the proposed seat cost, not an offer available
          for checkout. Ask the team about the waitlist and review options.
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
            </div>
          ))}
        </div>
      </section>

      {/* Section 5: Proof and risk reversal + FAQ */}
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold text-ink">
          Ask about the plan before sharing your roster
        </h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-ink-soft">
          Request information about Label OS and the roster review. The team
          needs to confirm availability, scope and data handling before you
          share private artist records. This page does not book a review,
          start a subscription or register any works.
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
            screen, that is the problem Label OS is being planned to address.
          </p>
          <div className="mt-6">
            <a
              href="#book"
              className="inline-flex h-12 items-center rounded-xl bg-gold px-6 text-base font-semibold text-ink shadow-ap transition hover:brightness-95"
            >
              Ask about Label OS
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
