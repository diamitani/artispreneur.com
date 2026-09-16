import Link from "next/link";
import type { Course } from "@/lib/content";

export function CourseCard({ course }: { course: Course }) {
  return (
    <Link
      href={`/academy/${course.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-ap border border-line bg-card shadow-ap transition-shadow hover:shadow-lg"
    >
      <span className="relative block aspect-video w-full overflow-hidden bg-ink">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/covers/academy/${course.slug}.jpg`}
          alt=""
          className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          loading="lazy"
        />
      </span>
      <span className="flex flex-1 flex-col p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
        {course.category}
      </p>
      <h3 className="mt-2 font-display text-xl font-bold leading-snug text-ink group-hover:text-brand">
        {course.title}
      </h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">
        {course.excerpt}
      </p>
      <div className="mt-4 flex items-center gap-4 border-t border-line pt-4 text-xs text-ink-faint">
        <span>{course.module_count} modules</span>
        <span>{course.duration_note}</span>
        <span className="ml-auto font-semibold text-brand">Watch →</span>
      </div>
      </span>
    </Link>
  );
}
