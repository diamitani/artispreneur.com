import { LearningBridge } from "@/components/marketing/LearningBridge";
import Link from "next/link";
import { getCourses, getCourseCategories } from "@/lib/content";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { ButtonLink } from "@/components/ui/button";
import { JsonLd } from "@/components/seo/JsonLd";
import { AnswerBlock, EntitySchema } from "@/components/content/blocks";
import { absoluteUrl, pageMetadata } from "@/lib/seo/site";
import { CourseBrowser } from "./CourseBrowser";

export const metadata = pageMetadata({
  title: "Academy | Free Music Business Courses for Independent Artists",
  description:
    "Free Academy courses that teach the game: video up top, full written lesson and checklist below. Business setup, publishing, marketing, finance, legal, booking, sync.",
  path: "/academy",
});

export default function AcademyIndex() {
  const courses = getCourses();
  const categories = getCourseCategories();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <EntitySchema />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Artispreneur Academy courses",
          itemListElement: courses.map((c, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: absoluteUrl(`/academy/${c.slug}`),
            name: c.title,
          })),
        }}
      />
      {/* WS13 C9 gap fill: campaign hero with the package hook and the free
          preview CTA. The catalog, format and pricing sections below it are
          the rest of the C9 five required sections; course counts render
          from the real catalog, never from campaign copy. */}
      <section className="mb-12 max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
          Academy
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
          Your next release needs a job plan, not another tutorial.
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-soft">
          Finish one course and walk away with a release checklist, a booking
          pitch, or a page that is ready to send. Pick the course that
          matches the job in front of you, preview the first lesson free,
          and finish with a plan you can use this week.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="#catalog" size="lg">
            Preview the first lesson free
          </ButtonLink>
          <ButtonLink href="#academy-pricing" variant="secondary" size="lg">
            See All-Access pricing
          </ButtonLink>
        </div>
      </section>

      <LearningBridge />

      {/* Academy content lanes: Courses, Articles, eBooks. */}
      <section className="mb-12">
        <SectionHeading
          eyebrow="The library"
          title="Three ways to learn the business."
          sub="Watch a course, read an article, or download the books. Every lane is the same curriculum — pick the format that fits your day."
          className="mb-8"
        />
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              kicker: "Courses",
              title: "Watch the video courses",
              body: "17 short courses: the video lesson up top, the written guide and checklist below, quizzes and certificates as you go.",
              href: "#catalog",
              cta: "Browse courses",
            },
            {
              kicker: "Articles",
              title: "Read the articles",
              body: "Every course as a free in-depth article, plus tutorials and music business news as they publish.",
              href: "/academy/articles",
              cta: "Browse articles",
            },
            {
              kicker: "eBooks",
              title: "Download the eBooks",
              body: "The complete 129-page collection or one book per section — free PDFs, yours to keep.",
              href: "/academy/ebooks",
              cta: "Browse eBooks",
            },
          ].map((lane) => (
            <div
              key={lane.kicker}
              className="flex flex-col rounded-ap border border-line bg-card p-6 shadow-ap"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
                {lane.kicker}
              </p>
              <h3 className="mt-2 font-display text-xl font-bold text-ink">
                {lane.title}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">
                {lane.body}
              </p>
              <ButtonLink href={lane.href} className="mt-4 self-start">
                {lane.cta}
              </ButtonLink>
            </div>
          ))}
        </div>
      </section>

      <SectionHeading
        eyebrow="The catalog"
        title="Learn everything the industry never taught you."
        sub="Watch a course, mark what you've done, then hand the busywork to a service that does it with you. Progress saves as you go."
        className="mb-10"
      />
      <div className="mb-10 max-w-4xl">
        <AnswerBlock>
          The Artispreneur Academy is a free course catalog for independent
          artists. Every course follows the same article structure: the video
          lesson at the top, the full written lesson and outline underneath,
          and an action checklist to finish. Start any first lesson free with
          an account and your progress, quizzes, and certificates save as
          you go.
        </AnswerBlock>
      </div>
      <div id="catalog" className="scroll-mt-24">
        <CourseBrowser courses={courses} categories={categories} />
      </div>

      {/* Academy eBooks: downloadable course collection. */}
      <section className="mt-16 rounded-ap border border-line bg-elevated p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center">
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
              eBook library
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold text-ink">
              Take the Academy with you
            </h2>
            <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">
              Every Academy course, compiled into downloadable eBooks. Grab the
              complete 129-page collection or one book per section: business
              setup, legal and rights, brand and catalogue, release and
              marketing. Free to download, yours to keep.
            </p>
          </div>
          <ButtonLink href="/academy/ebooks" size="lg" className="shrink-0">
            Browse the eBooks
          </ButtonLink>
        </div>
      </section>

      {/* WS13 C9 sections 3 to 5: course format, who it is for, pricing. */}
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold text-ink">
          How every course is built
        </h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              title: "Video at the top",
              body: "Each course opens with the video lesson, so you can watch the whole job done once before you start.",
            },
            {
              title: "Readable steps below",
              body: "Under the video, the full written lesson in order, so you can work at your own pace and search the page later.",
            },
            {
              title: "A deliverable at the end",
              body: "Every course names its checklist or deliverable up front: the thing you will actually send, file or publish when you finish.",
            },
          ].map((s, i) => (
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

      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold text-ink">
          Who this is for, by artist type
        </h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {[
            {
              title: "DJs",
              body: "Book your next gig with a set and a pitch that sell you before you play. Great sets and an empty inbox is the gap these courses close.",
            },
            {
              title: "Producers",
              body: "Turn beats sitting on your drive into beats placed, licensed, and paid, with a licensing pipeline instead of a folder of maybes.",
            },
            {
              title: "Performing artists",
              body: "Get your next release press and booking ready, not just posted: the review angle, the interview pitch and the content plan around it.",
            },
            {
              title: "Session artists",
              body: "Get hired for the next session because your credits are finally easy to check, in one page a bandleader can forward.",
            },
          ].map((t) => (
            <li
              key={t.title}
              className="rounded-ap border border-line bg-card p-6 shadow-ap"
            >
              <h3 className="font-display text-lg font-bold text-ink">
                {t.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {t.body}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section
        id="academy-pricing"
        className="mt-16 scroll-mt-24 rounded-ap border border-line bg-elevated p-8"
      >
        <h2 className="font-display text-3xl font-bold text-ink">
          Academy is included in All-Access
        </h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-ink-soft">
          All-Access is $20 per month, billed monthly, and the full Academy
          catalog of {courses.length} courses is included. Preview the first
          lesson of any course free before you decide. Building out your
          artist profile earns points worth up to 50 percent off, which can
          lower the price to the $10 per month floor. See{" "}
          <Link href="/points-and-referrals" className="font-semibold text-brand hover:underline">
            how points and referrals work
          </Link>{" "}
          and the full{" "}
          <Link href="/pricing" className="font-semibold text-brand hover:underline">
            Pricing
          </Link>{" "}
          page.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="#catalog" size="lg">
            Preview the first lesson free
          </ButtonLink>
          <ButtonLink href="/pricing" variant="secondary" size="lg">
            See pricing
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
