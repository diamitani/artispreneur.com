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
  return {
    title: course.title,
    description: course.excerpt,
  };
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

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Video hero — branded cover, click to play the YouTube lesson */}
      {youtubeId ? (
        <VideoHero
          youtubeId={youtubeId}
          title={course.title}
          coverSrc={`/covers/academy/${course.slug}.jpg`}
        />
      ) : (
        <div className="overflow-hidden rounded-ap border border-line bg-ink shadow-ap">
          <div className="flex aspect-video w-full items-center justify-center text-ink-faint">
            Video coming soon
          </div>
        </div>
      )}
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
