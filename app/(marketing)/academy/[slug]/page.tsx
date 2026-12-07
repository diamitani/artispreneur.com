import { LearningBridge } from "@/components/marketing/LearningBridge";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getCourse,
  getCourseSlugs,
  getRelatedCourses,
  getLessonGuide,
  getLessonEbookHref,
  SERVICES,
} from "@/lib/content";
import { CourseCard } from "@/components/marketing/CourseCard";
import { ServiceCard } from "@/components/marketing/ServiceCard";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { JsonLd } from "@/components/seo/JsonLd";
import { AdSlot } from "@/components/content/AdSlot";
import {
  AnswerBlock,
  Breadcrumbs,
  EntitySchema,
} from "@/components/content/blocks";
import { getCurriculum } from "@/lib/academy";
import { absoluteUrl, pageMetadata, SITE_URL } from "@/lib/seo/site";
import { CourseClient } from "./CourseClient";
import { VideoHero } from "./VideoHero";

export function generateStaticParams() {
  return getCourseSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}) {
  const course = getCourse(params.slug);
  if (!course) return { title: "Course not found" };
  return pageMetadata({
    title: `${course.title} | Artispreneur Academy`,
    description: course.excerpt,
    path: `/academy/${course.slug}`,
  });
}

/** Render one curriculum section body as readable text (markdown stripped to plain structure). */
function ReadableBody({ body }: { body: string }) {
  const blocks = body.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <>
      {blocks.map((block, i) => {
        if (block.startsWith("## ")) {
          return (
            <h3 key={i} className="mt-6 font-display text-xl font-bold text-ink">
              {block.replace(/^## /, "").replace(/\*\*/g, "")}
            </h3>
          );
        }
        const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
        if (lines.every((l) => l.startsWith("- "))) {
          return (
            <ul key={i} className="mt-3 list-disc space-y-2 pl-6 text-ink-soft">
              {lines.map((l) => (
                <li key={l.slice(0, 40)} className="leading-relaxed">
                  {l.replace(/^- (\[ \] )?\*\*/, "").replace(/^- (\[ \] )?/, "").replace(/\*\*/g, "")}
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="mt-3 leading-relaxed text-ink-soft">
            {block.replace(/\*\*/g, "").replace(/\n/g, " ")}
          </p>
        );
      })}
    </>
  );
}

export default function AcademyCoursePage({
  params,
}: {
  params: { slug: string };
}) {
  const course = getCourse(params.slug);
  if (!course) notFound();

  // YouTube embed: each course has a youtube_id mapped from the @artispreneur channel.
  const youtubeId = course.youtube_id;
  const related = getRelatedCourses(course, 3);
  const linkedService = SERVICES.find((s) => s.courseSlug === course.slug);
  const guide = getLessonGuide(course.slug);
  const ebookHref = getLessonEbookHref(course.slug);
  const curriculum = getCurriculum(course.slug);
  const answer = `${course.excerpt} This free Academy course has ${course.module_count} modules (${course.duration_note}) for ${course.level.toLowerCase()} artists. Watch the video up top, read the full written lesson underneath, and work the action checklist. Start the first lesson free with an account; progress and quizzes save as you go.`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <EntitySchema />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Course",
          name: course.title,
          description: course.excerpt,
          url: absoluteUrl(`/academy/${course.slug}`),
          provider: { "@id": `${SITE_URL}/#organization` },
          hasCourseInstance: {
            "@type": "CourseInstance",
            courseMode: "online",
            courseWorkload: course.duration_note,
          },
          offers: { "@type": "Offer", category: "Free", price: "0", priceCurrency: "USD" },
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: `${course.title}: lesson outline`,
          itemListElement: course.modules.map((m, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: m.title,
          })),
        }}
      />
      <Breadcrumbs
        items={[
          { name: "Academy", path: "/academy" },
          { name: course.title, path: `/academy/${course.slug}` },
        ]}
      />
      {/* Video hero — branded cover, click to play the YouTube lesson */}
      {youtubeId ? (
        <VideoHero
          youtubeId={youtubeId}
          title={course.title}
          coverSrc={`/covers/academy/${course.slug}.jpg`}
        />
      ) : null}
      {course.youtube_url && (
        <p className="mt-3 text-center text-sm text-ink-soft">
          <a
            href={course.youtube_url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-brand hover:text-brand-deep hover:underline"
          >
            Watch on YouTube ↗
          </a>
        </p>
      )}

      {/* Title + meta */}
      <div className="mt-8">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
          {course.category} · {course.level}
        </p>
        <h1 className="mt-3 max-w-3xl font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
          {course.title}
        </h1>
        <p className="mt-4 max-w-2xl text-xl leading-relaxed text-ink-soft">
          {course.excerpt}
        </p>
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-faint">
          <span>{course.module_count} modules</span>
          <span>{course.duration_note}</span>
          <span>Level: {course.level}</span>
        </div>
        {course.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {course.tags.map((t) => (
              <span
                key={t}
                className="rounded-full border border-line bg-elevated px-3 py-1 text-xs text-ink-soft"
              >
                {t}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Answer-first block (AEO) + readable outline under the video */}
      <div className="mt-8 max-w-4xl">
        <AnswerBlock>{answer}</AnswerBlock>
      </div>
      <section className="mt-10 max-w-4xl">
        <h2 className="font-display text-2xl font-bold text-ink">Course outline</h2>
        <ol className="mt-4 list-decimal space-y-2 pl-6 text-ink-soft">
          {course.modules.map((m) => (
            <li key={`${m.n}-${m.title}`} className="leading-relaxed">
              {m.title}
              {m.duration_sec ? (
                <span className="text-ink-faint"> ({Math.max(1, Math.round(m.duration_sec / 60))} min)</span>
              ) : null}
            </li>
          ))}
        </ol>
        <p className="mt-4 text-ink-soft">
          First lesson free:{" "}
          <Link href={`/learn/${course.slug}`} className="font-semibold text-brand hover:underline">
            start the interactive course
          </Link>{" "}
          or{" "}
          <Link href={`/signup?next=${encodeURIComponent(`/learn/${course.slug}`)}`} className="font-semibold text-brand hover:underline">
            create a free account
          </Link>{" "}
          to save progress, take the knowledge checks, and earn the certificate.
        </p>
      </section>

      {/* Interactive course CTA — the guided LMS experience lives behind sign-in */}
      <div className="mt-8 rounded-ap border border-brand/30 bg-brand/5 p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
              Interactive course
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink">
              Don&apos;t just watch it. Master it.
            </h2>
            <p className="mt-2 max-w-xl text-ink-soft">
              Guided sections, knowledge checks, XP, streaks, and a verifiable
              certificate — free with your Artispreneur account. Your progress
              saves automatically.
            </p>
          </div>
          <Link
            href={`/learn/${course.slug}`}
            className="inline-flex shrink-0 items-center justify-center rounded-full bg-brand px-7 py-3.5 text-base font-semibold text-white shadow-ap transition hover:bg-brand-deep"
          >
            Start the interactive course →
          </Link>
        </div>
      </div>

      {/* Progress + article + checklist */}
      <div className="mt-8">
        <CourseClient course={course} guide={guide} ebookHref={ebookHref} />
      </div>

      {/* Readable lesson text (article-page structure): real curriculum content under the video */}
      {curriculum && (
        <section className="mt-14 max-w-4xl">
          <h2 className="font-display text-3xl font-bold text-ink">
            Read the lesson
          </h2>
          {curriculum.sections.map((section) => (
            <div key={section.id} className="mt-8">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
                {section.eyebrow}
              </p>
              <h3 className="mt-2 font-display text-2xl font-bold text-ink">
                {section.title}
              </h3>
              <ReadableBody body={section.body} />
              {section.takeaways.length > 0 && (
                <>
                  <h4 className="mt-5 font-semibold text-ink">Key takeaways</h4>
                  <ul className="mt-2 list-disc space-y-2 pl-6 text-ink-soft">
                    {section.takeaways.map((t) => (
                      <li key={t.slice(0, 40)} className="leading-relaxed">{t}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          ))}
        </section>
      )}

      <div className="max-w-4xl">
        <AdSlot surface="academy" house="all-access" slot="course-inline" />
      </div>

      {/* Don't want to DIY? */}
      {linkedService && (
        <section className="mt-16 rounded-ap border border-gold bg-gold-soft/40 p-8">
          <SectionHeading
            eyebrow="Don't want to DIY?"
            title={`Let the ${linkedService.name} do it with you.`}
            sub={linkedService.tagline}
            className="mb-6"
          />
          <div className="max-w-xl">
            <ServiceCard service={linkedService} compact />
          </div>
        </section>
      )}

      <LearningBridge courseSlug={course.slug} />

      {/* Up next */}
      <section className="mt-16">
        <SectionHeading
          eyebrow="Keep going"
          title="Up next"
          className="mb-8"
        />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((c) => (
            <CourseCard key={c.slug} course={c} />
          ))}
        </div>
        <Link
          href="/academy"
          className="mt-8 inline-block font-semibold text-brand hover:underline"
        >
          Browse all courses →
        </Link>
      </section>
    </div>
  );
}
