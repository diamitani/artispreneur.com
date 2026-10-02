import Link from "next/link";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { DirectoryShowcase } from "@/components/marketing/DirectoryShowcase";
import { PlatformPillars } from "@/components/marketing/PlatformPillars";
import {
  HERO_HEADLINE,
  HERO_SUBHEAD,
  TAGLINE,
  TEAM_SECTION_HEADLINE,
  TEAM_SECTION_BODY,
  getCourses,
  getCourse,
} from "@/lib/content";
import {
  ALL_ACCESS_PRICE_CENTS,
  LABEL_PRICE_CENTS,
} from "@/lib/products";
import { formatPrice } from "@/components/billing/format";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { getFlagshipSkills } from "@/lib/skills/flagship";
import { getSkills } from "@/lib/skills/catalog";
import { FlagshipSkillsShowcase } from "@/components/marketing/FlagshipSkillsShowcase";
import { BrandValuesSection } from "@/components/marketing/BrandValuesSection";
import { RollingSkillsGrid } from "@/components/marketing/RollingSkillsGrid";

/**
 * Marketing homepage — founder structure lock (AP-QW-1):
 * Nav (layout) → Hero → Agents/Workspace → Skills Marketplace → Directory → Academy →
 * Pricing preview → Onboarding CTA → Footer (layout).
 */

const FEATURED_COURSE_SLUG = "how-to-register-with-a-p-r-o";

export default function MarketingHome() {
  const courseCount = getCourses().length;
  const featuredCourse = getCourse(FEATURED_COURSE_SLUG);
  const allAccessPrice = formatPrice(ALL_ACCESS_PRICE_CENTS);
  const labelPrice = formatPrice(LABEL_PRICE_CENTS);
  const flagshipSkills = getFlagshipSkills();
  const allSkills = getSkills();

  return (
    <>
      {/* 2. Hero */}
      <section className="border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
              {TAGLINE}
            </p>
            <h1 className="mt-4 font-display text-5xl font-bold leading-[1.05] text-ink sm:text-6xl">
              {HERO_HEADLINE}
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-xl leading-relaxed text-ink-soft">
              {HERO_SUBHEAD}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/intake"
                className="rounded-ap bg-brand px-6 py-3 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
              >
                Get my free roadmap
              </Link>
              <Link
                href="#operating-model"
                className="px-4 py-3 font-semibold text-brand transition-colors hover:text-brand-deep hover:underline"
              >
                See how it works
              </Link>
            </div>
            <p className="mt-4 text-sm text-ink-soft">
              Free roadmap first. Create an account only when you want to save it.
            </p>
            <div className="mx-auto mt-12 w-full max-w-4xl overflow-hidden rounded-xl border border-line shadow-2xl">
              <div className="relative aspect-video w-full bg-black">
                <iframe
                  className="absolute inset-0 h-full w-full"
                  src="https://www.youtube.com/embed/fPre7sY1m2o"
                  title="Artispreneur Platform Demo"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            </div>
          </div>
        </div>

        {/* 3 Pillars of Artispreneur (Screen 1) */}
        <div className="border-t border-line/60 bg-muted/20">
          <PlatformPillars />
        </div>

        {/* 5 Core Brand Values & Live Reference EPK (HubSpot for Artists) */}
        <BrandValuesSection />
      </section>

      {/* Dynamic Rolling Skills Grid across screen */}
      <RollingSkillsGrid skills={allSkills} />

      {/* 3. Agents / Workspace */}
      <section id="operating-model" className="scroll-mt-20 border-b border-line bg-muted/50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <SectionHeading
            eyebrow="Your Workspace"
            title={TEAM_SECTION_HEADLINE}
            sub={TEAM_SECTION_BODY}
            align="center"
            className="mb-10"
          />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                desk: "Main",
                blurb:
                  "Home base — priorities, daily plan, and the agent that routes work to the right desk.",
              },
              {
                desk: "Business",
                blurb:
                  "EIN, LLC, banking, PRO setup — guided with you, not done to you.",
              },
              {
                desk: "Press",
                blurb: "Bios, EPKs, one-sheets, and pitch copy that sound like you.",
              },
              {
                desk: "Release",
                blurb:
                  "Rollout plans, drop-week checklists, and metadata that ships clean.",
              },
              {
                desk: "Booking",
                blurb:
                  `Venue lists from ${DIRECTORY_TOTAL_LABEL}+ directory listings and outreach that lands.`,
              },
              {
                desk: "Content",
                blurb:
                  "Calendars, captions, and assets ready for the platforms you already use.",
              },
            ].map((d) => (
              <li
                key={d.desk}
                className="rounded-ap border border-line bg-card p-5 shadow-ap"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
                  Desk
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-ink">
                  {d.desk}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  {d.blurb}
                </p>
              </li>
            ))}
          </ul>
          <p className="mx-auto mt-8 max-w-2xl text-center text-sm leading-relaxed text-ink-soft">
            Desks are live today. Cross-desk project boards / business-ops UI
            for indie artists is ticket{" "}
            <span className="font-semibold text-ink">AP-A1</span> — we
            don&apos;t fake a kanban that isn&apos;t shipping in this release.
          </p>
          <div className="mt-6 text-center">
            <Link
              href="/signup?next=/app/desks"
              className="inline-flex rounded-ap bg-ink px-6 py-3 font-semibold text-white shadow-ap transition-colors hover:bg-brand"
            >
              Sign up to open your Workspace →
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Skills Marketplace (12 Flagship Skills in 3x4 / 4x3 Grid with Filter Bar & System Deep Dive) */}
      <FlagshipSkillsShowcase skills={flagshipSkills} />

      {/* 5. Directory */}
      <DirectoryShowcase />

      {/* 5. Academy — featured course (former hero treatment) */}
      <section className="border-b border-line">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <SectionHeading
            eyebrow="Academy"
            title="Learn the game the industry never taught you."
            sub={`${courseCount} courses — video up top, checklist below. Business, publishing, marketing, legal. Start with this featured lesson.`}
            align="center"
            className="mb-10"
          />
          {featuredCourse?.youtube_id ? (
            <div className="mx-auto grid max-w-5xl items-center gap-8 lg:grid-cols-2">
              <div className="overflow-hidden rounded-ap border border-line bg-card shadow-ap">
                <div className="relative aspect-video w-full bg-ink">
                  <iframe
                    className="absolute inset-0 h-full w-full"
                    src={`https://www.youtube.com/embed/${featuredCourse.youtube_id}`}
                    title={`${featuredCourse.title} — Artispreneur Academy preview`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
                  Featured course
                </p>
                <h3 className="mt-2 font-display text-3xl font-bold text-ink">
                  {featuredCourse.title}
                </h3>
                <p className="mt-3 text-ink-soft">
                  {featuredCourse.module_count} lessons · {featuredCourse.level} ·
                  free preview
                </p>
                <p className="mt-4 leading-relaxed text-ink-soft">
                  A real Academy lesson — watch free, then keep going inside the
                  full course.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href={`/academy/${featuredCourse.slug}`}
                    className="rounded-ap bg-brand px-5 py-2.5 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
                  >
                    Watch this course →
                  </Link>
                  <Link
                    href="/academy"
                    className="rounded-ap border border-line bg-card px-5 py-2.5 font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
                  >
                    Browse all {courseCount} courses
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center">
              <Link
                href="/academy"
                className="rounded-ap bg-brand px-6 py-3 font-semibold text-white shadow-ap"
              >
                Browse the Academy →
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 6. Pricing preview */}
      <section className="border-b border-line bg-muted/40">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <SectionHeading
            eyebrow="Pricing"
            title="Start free. Scale when the work does."
            sub="Guided business setup on /free is free. Paid agent runs are labeled on Services — or included with All-Access. Token usage billed separately."
            align="center"
            className="mb-10"
          />
          <div className="grid gap-5 md:grid-cols-3">
            <article className="flex h-full flex-col rounded-ap border border-line bg-card p-6 shadow-ap">
              <h3 className="font-display text-2xl font-bold text-ink">Free</h3>
              <p className="mt-3 font-display text-4xl font-bold text-ink">
                $0
                <span className="text-base font-semibold text-ink-soft">
                  {" "}
                  forever
                </span>
              </p>
              <ul className="mt-5 flex-1 space-y-2 text-sm text-ink-soft">
                {[
                  "Artist profile & handle",
                  "Business registration wizard",
                  "Directory browse + Academy previews",
                  "One free preview per service",
                ].map((pt) => (
                  <li key={pt} className="flex gap-2">
                    <span className="font-bold text-brand">✓</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/start"
                className="mt-6 rounded-ap border border-line px-4 py-2.5 text-center text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
              >
                See the $100 path
              </Link>
            </article>

            <article className="flex h-full flex-col rounded-ap border-2 border-brand bg-card p-6 shadow-ap">
              <p className="mb-2 self-start rounded-full bg-brand px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                Most popular
              </p>
              <h3 className="font-display text-2xl font-bold text-ink">
                All-Access
              </h3>
              <p className="mt-3 font-display text-4xl font-bold text-ink">
                {allAccessPrice}
                <span className="text-base font-semibold text-ink-soft">/mo</span>
              </p>
              <ul className="mt-5 flex-1 space-y-2 text-sm text-ink-soft">
                {[
                  "Unlimited service runs",
                  "All 6 desk agents + Artist Shop skills",
                  `${DIRECTORY_TOTAL_LABEL}-contact directory + CSV export`,
                  `${courseCount}-course Academy included`,
                ].map((pt) => (
                  <li key={pt} className="flex gap-2">
                    <span className="font-bold text-brand">✓</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/pricing"
                className="mt-6 rounded-ap bg-brand px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-brand-deep"
              >
                See All-Access
              </Link>
            </article>

            <article className="flex h-full flex-col rounded-ap border border-line bg-card p-6 shadow-ap">
              <h3 className="font-display text-2xl font-bold text-ink">Label</h3>
              <p className="mt-3 font-display text-4xl font-bold text-ink">
                {labelPrice}
                <span className="text-base font-semibold text-ink-soft">
                  /mo per artist
                </span>
              </p>
              <ul className="mt-5 flex-1 space-y-2 text-sm text-ink-soft">
                {[
                  "Everything in All-Access per seat",
                  "Roster path for managers & labels",
                  "Kanban-style multi-artist board — coming soon",
                  "Team seats when roster UI ships",
                ].map((pt) => (
                  <li key={pt} className="flex gap-2">
                    <span className="font-bold text-brand">✓</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/for-managers"
                className="mt-6 rounded-ap border border-line px-4 py-2.5 text-center text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
              >
                For managers & labels
              </Link>
            </article>
          </div>
          <p className="mt-8 text-center text-sm text-ink-soft">
            Full plan details on{" "}
            <Link
              href="/pricing"
              className="font-semibold text-brand hover:underline"
            >
              /pricing
            </Link>
            . Start a music business for ≤$100 —{" "}
            <Link
              href="/start"
              className="font-semibold text-brand hover:underline"
            >
              /start
            </Link>
            .
          </p>
        </div>
      </section>

      {/* 7. Onboarding CTA */}
      <section className="border-t border-line bg-brand">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-white/80">
            Get started
          </p>
          <h2 className="mx-auto mt-3 max-w-2xl font-display text-3xl font-bold text-white sm:text-4xl">
            Take Intake. Open your Workspace. Run the business.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-white/90">
            {courseCount} courses. {DIRECTORY_TOTAL_LABEL}+ directory listings. Six desks with
            personalized agents. Sign up free — Intake takes about five minutes.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/intake"
              className="rounded-ap bg-white px-8 py-3.5 font-semibold text-brand shadow-ap transition-transform hover:-translate-y-0.5"
            >
              Start Intake →
            </Link>
            <Link
              href="/signup?next=/app/desks"
              className="rounded-ap border border-white/50 px-8 py-3.5 font-semibold text-white transition-colors hover:bg-white/10"
            >
              Create Workspace
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
