import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/primitives";

/**
 * WS13 Campaign landing: C1 Recover.
 * Source of truth: CAMPAIGN-TEST-PACKAGE-2026-10-23.md, Campaign 1, Landing page.
 * Five required sections: hero with email + artist name form, what we check,
 * how it works in 3 steps, pricing and fairness, FAQ + final CTA.
 * Primary CTA: Start My Free Health Check, into the existing /royalty-check flow.
 * /royalty-health-check redirects here (next.config.mjs); /royalty-check stays.
 *
 * TODO(WS12): emit landing_view (recover_landing_view) with the Part 1
 * attribution properties (utm_source, utm_medium, utm_campaign, utm_content,
 * landing_page, session_id) through the WS12 client helper when it lands in
 * tree. Checked at build time: no WS12 landing helper exists yet (only
 * lib/activation/events.ts, lib/analytics/posthog-provider.tsx and
 * components/TrackBeacon.tsx, none of which carry campaign attribution).
 * Do not fork attribution here; WS12 owns that plumbing.
 */

export const metadata: Metadata = {
  title: "Find the royalties you are owed: free royalty health check",
  description:
    "Run a free Artispreneur health check and see where your songs may have money sitting unclaimed, before you pay for anything. Free preview. No card to start.",
  alternates: { canonical: "/recover" },
};

const CHECKS = [
  {
    title: "MLC registration",
    body: "The MLC pays mechanical royalties for streams in the US. If a song was never registered there, or the writers on file do not match, the money sits unclaimed instead of reaching you.",
  },
  {
    title: "PRO registration for ASCAP and BMI writers",
    body: "Your performing rights organization pays when your songs are played in public. We check that every writer on the song is registered and that each work is on file.",
  },
  {
    title: "Publishing splits on file",
    body: "A split that was agreed in the room but never written down cannot be paid against. We check whether the splits on file cover every writer and add up.",
  },
  {
    title: "SoundExchange, where it applies",
    body: "SoundExchange pays featured artists and rights owners for digital radio plays. If you performed on a recording, there may be a separate payment waiting there.",
  },
  {
    title: "Distributor metadata matches",
    body: "A title, writer name or ISRC that differs between your distributor and the registries can break the match. We compare what your distributor sent against what the registries hold.",
  },
];

const STEPS = [
  {
    title: "Add your songs and writer names",
    body: "Start with one song or your whole catalog. Names and titles are enough to begin the preview.",
  },
  {
    title: "Get the free preview",
    body: "See the likely gaps linked to your songs, writers and registrations, in one place, before you pay for anything.",
  },
  {
    title: "Unlock the full audit, then fix it",
    body: "The full audit and export show exactly what to fix. Fix it yourself, or use Recover and we do the recovery work with you.",
  },
];

const FAQ = [
  {
    q: "Who is the health check for?",
    a: "Independent songwriters and recording artists with music streaming for a year or more, especially anyone with co-writes or features. Managers and indie labels can start with one priority artist.",
  },
  {
    q: "How long does the preview take?",
    a: "The preview starts as soon as you add your first songs and writer names in the health check flow. The full check against the public databases follows from there.",
  },
  {
    q: "What data do I need?",
    a: "Your artist name, your song titles, and the names of the writers on each song. ISRCs and your PRO details help sharpen the match when you have them.",
  },
  {
    q: "What happens to my data?",
    a: "Your songs and writer names are used to run your check and show your results to you. Your catalog details are not sold, and no real artist royalty data is ever used in ads or examples.",
  },
  {
    q: "What if no gap is found?",
    a: "Then you know your registrations are in order, and you paid nothing to find out. The preview is free either way.",
  },
];

const inputClass =
  "h-11 w-full rounded-[10px] border border-line bg-elevated px-3 text-sm text-ink focus:border-brand focus:outline-none";
const labelClass = "block text-sm font-semibold text-ink";

export default function RecoverPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Section 1: Hero */}
      <section className="grid gap-10 lg:grid-cols-[1fr_380px] lg:items-start">
        <div>
          <Eyebrow>Royalty health check</Eyebrow>
          <h1 className="mt-4 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
            Find the royalties you are owed
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">
            Run a free health check and see where your songs may have money
            sitting unclaimed, before you pay for anything.
          </p>
          <p className="mt-3 text-sm font-medium text-ink-soft">
            Free preview. No card to start.
          </p>

          <form
            action="/royalty-check"
            method="get"
            className="mt-8 max-w-xl rounded-ap border border-line bg-card p-6 shadow-ap"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="recover-artist" className={labelClass}>
                  Artist name
                </label>
                <input data-clarity-mask="true"
                  id="recover-artist"
                  name="artist"
                  type="text"
                  autoComplete="name"
                  placeholder="Your artist name"
                  className={`mt-1.5 ${inputClass}`}
                />
              </div>
              <div>
                <label htmlFor="recover-email" className={labelClass}>
                  Email
                </label>
                <input data-clarity-mask="true"
                  id="recover-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className={`mt-1.5 ${inputClass}`}
                />
              </div>
            </div>
            <button
              type="submit"
              className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-xl bg-brand px-6 text-base font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep sm:w-auto"
            >
              Start My Free Health Check
            </button>
            <p className="mt-3 text-xs leading-relaxed text-ink-faint">
              The button takes you into the health check flow, where you add
              your songs and writer names and see your likely gaps right away.
            </p>
          </form>
        </div>

        {/* Sample result thumbnail. Sample data, labeled as sample. */}
        <aside
          aria-label="Sample health check result"
          className="rounded-ap border border-line bg-elevated p-6"
        >
          <p className="inline-block rounded-full bg-gold-soft px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-gold-ink">
            Sample result
          </p>
          <h2 className="mt-4 font-display text-xl font-bold text-ink">
            3 likely gaps found
          </h2>
          <ul className="mt-4 space-y-3 text-sm">
            {[
              ["MLC registration", "Gap found"],
              ["PRO registration", "Gap found"],
              ["Publishing splits", "Gap found"],
              ["SoundExchange", "Looks set up"],
            ].map(([label, status]) => (
              <li
                key={label}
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
            SAMPLE data shown. This is a fictional example of a preview, not a
            real artist result.
          </p>
        </aside>
      </section>

      {/* Section 2: What we check */}
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold text-ink">
          What we check
        </h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">
          One song earns from several different places, and each place needs
          its own registration. These are the places the health check looks.
        </p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CHECKS.map((c) => (
            <li
              key={c.title}
              className="rounded-ap border border-line bg-card p-6 shadow-ap"
            >
              <h3 className="font-display text-lg font-bold text-ink">
                {c.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {c.body}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* Section 3: How it works */}
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold text-ink">
          How it works in 3 steps
        </h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="rounded-ap border border-line bg-card p-6 shadow-ap"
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

      {/* Section 4: Pricing and fairness */}
      <section className="mt-16 rounded-ap border border-line bg-elevated p-8">
        <h2 className="font-display text-3xl font-bold text-ink">
          Pricing and fairness
        </h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div>
            <p className="font-display text-2xl font-bold text-ink">
              $20 per month
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              All-Access is $20 per month, billed monthly. It unlocks the full
              audit and export: every gap found, the registration details
              behind it, and the fix path for each song, plus the rest of the
              Artispreneur platform.
            </p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-ink">
              Recover: 10 to 15 percent, only on money recovered
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              If you proceed with Recover, the fee is 10 to 15 percent of
              royalties actually recovered only. If nothing is recovered, you
              pay no Recover fee. We share in your growth when money reaches
              you, not before.
            </p>
          </div>
        </div>
        <p className="mt-6 rounded-[10px] border border-line bg-card px-4 py-3 text-sm font-medium text-ink">
          Please note: Artispreneur does not guarantee money is owed. The free
          preview shows likely gaps based on your registrations. Some artists
          will have nothing unclaimed, and the check tells you that too.
        </p>
      </section>

      {/* Section 5: FAQ + final CTA */}
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold text-ink">Questions</h2>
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
            Check one song today
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-white/90">
            If there is nothing owed, you will know. If there is, you will know
            where to start.
          </p>
          <div className="mt-6">
            <ButtonLink
              href="/royalty-check"
              variant="secondary"
              size="lg"
              className="border-white bg-white text-brand hover:bg-white/90"
            >
              Start My Free Health Check
            </ButtonLink>
          </div>
          <p className="mt-4 text-sm text-white/80">
            Free preview. No card to start.{" "}
            <Link href="/pricing" className="font-semibold underline">
              See All-Access pricing
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
