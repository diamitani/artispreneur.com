import Link from "next/link";
import { FREE_PACKAGE_STEPS, getCourse } from "@/lib/content";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { pageMetadata } from "@/lib/seo/site";

/** What the artist walks away with per step (shown on every card). */
const STEP_OUTCOMES: Record<number, string> = {
  1: "Your federal EIN confirmation letter, ready for banks, distributors and the IRS.",
  2: "A filed LLC (or a clear decision to wait), with your Articles and EIN matched up.",
  3: "A business bank account that keeps music money separate from personal money.",
  4: "A P.R.O. account in your name, so performance royalties have somewhere to land.",
  5: "Your tracks registered and claimed, so streams turn into statements you can read.",
};

export const metadata = pageMetadata({
  title: "Free Package — Business Registration Setup",
  description:
    "The free wedge: EIN registration, LLC setup, business bank account, P.R.O. setup, and track registration — guided and agent-assisted, free.",
  path: "/free",
});

export default function FreePackagePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeading
        as="h1"
        eyebrow="Free package · the wedge"
        title="Business Registration Setup"
        sub="The highest-intent moment in an artist's career: becoming a real business. We do it with you — guided and agent-assisted, free. The account you create here is what your Workspace, services, and directory all attach to."
        className="mb-6"
      />
      <p className="mb-6 max-w-2xl text-sm leading-relaxed text-ink-soft">
        Guided setup on this page is free. Paid agent runs (EIN/LLC filing assist, PRO setup as a billed service) are labeled on{" "}
        <a href="/services" className="font-semibold text-brand hover:underline">Services</a>
        {" "}and included with All-Access on{" "}
        <a href="/pricing" className="font-semibold text-brand hover:underline">Pricing</a>.
      </p>
      <p className="mb-6 max-w-2xl rounded-ap border border-line bg-elevated px-4 py-3 text-sm leading-relaxed text-ink-soft">
        Cost ceiling: software + federal EIN stays under $100; state LLC filing is separate. See the honest checklist on{" "}
        <Link href="/start" className="font-semibold text-brand hover:underline">
          /start
        </Link>
        .
      </p>
      <div className="mb-12 flex flex-wrap items-center gap-3">
        <Link
          href="/signup?next=/app/desks"
          className="inline-block rounded-ap bg-brand px-6 py-3 font-semibold text-white shadow-ap transition-transform hover:-translate-y-0.5"
        >
          Start the free setup
        </Link>
        <Link href="/quiz" className="text-sm font-semibold text-brand hover:underline">
          Not sure where you stand? Take the 3-question plan check →
        </Link>
        <span className="text-sm text-ink-faint">Free account · 20 free assistant messages a day · no card</span>
      </div>

      <ol className="space-y-6">
        {FREE_PACKAGE_STEPS.map((step) => {
          const course = step.courseSlug ? getCourse(step.courseSlug) : undefined;
          return (
            <li
              key={step.n}
              className="rounded-ap border border-line bg-card p-8 shadow-ap"
            >
              <div className="flex items-start gap-5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand font-display text-xl font-bold text-white">
                  {step.n}
                </span>
                <div>
                  <h2 className="font-display text-2xl font-bold text-ink">
                    {step.title}
                  </h2>
                  <p className="mt-3 leading-relaxed text-ink-soft">
                    {step.description}
                  </p>
                  {STEP_OUTCOMES[step.n] && (
                    <p className="mt-3 rounded-ap border border-line bg-white px-4 py-3 text-sm text-ink">
                      <span className="font-semibold">You leave with: </span>
                      {STEP_OUTCOMES[step.n]}
                    </p>
                  )}
                  {step.note && (
                    <p className="mt-3 rounded-ap bg-gold-soft/60 px-4 py-3 text-sm text-ink">
                      <span className="font-semibold">Timing note: </span>
                      {step.note}
                    </p>
                  )}
                  {course && (
                    <Link
                      href={`/academy/${course.slug}`}
                      className="mt-4 inline-block text-sm font-semibold text-brand hover:underline"
                    >
                      Learn it first: {course.title} →
                    </Link>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {/* PII notice */}
      <div className="mt-10 rounded-ap border border-line bg-elevated p-6">
        <h2 className="font-semibold text-ink">Your privacy, plainly stated</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Registration steps sometimes need sensitive details like your SSN for
          the IRS application. <strong className="text-ink">We never store your
          SSN.</strong> It&apos;s encrypted locally in your session, used only
          to complete the form you review and submit yourself — then shredded.
          You stay in control: the agent fills, you review, you submit.
        </p>
      </div>

      {/* CTA */}
      <div className="mt-10 rounded-ap bg-brand p-10 text-center">
        <h2 className="font-display text-3xl font-bold text-white">
          Walk out a business, not just an artist.
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-white/90">
          Start guided Business Registration Setup in Workspace — EIN, LLC,
          bank checklist, and P.R.O. walkthroughs. Guided steps stay free; paid
          agent runs are labeled on Services / All-Access.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/signup?next=/app/desks"
            className="inline-block rounded-ap bg-white px-8 py-3.5 font-semibold text-brand shadow-ap transition-transform hover:-translate-y-0.5"
          >
            Sign up & start setup — free
          </Link>
          <Link
            href="/start"
            className="inline-block rounded-ap border border-white/60 px-8 py-3.5 font-semibold text-white transition-colors hover:bg-white/10"
          >
            See ≤$100 path
          </Link>
        </div>
      </div>
    </div>
  );
}
