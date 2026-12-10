import { NextResponse } from "next/server";
import { getCurriculum, publicCurriculum } from "@/lib/academy";
import { getCourse } from "@/lib/content";
import { academyCourseTitle } from "@/lib/academy-course-title";

/**
 * GET /api/academy/curriculum/[slug]
 * Public. Returns the guided curriculum for a course with quiz answers
 * and explanations stripped — scoring happens server-side only.
 */
export async function GET(
  _req: Request,
  { params }: { params: { slug: string } },
) {
  const course = getCurriculum(params.slug);
  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }
  const meta = getCourse(params.slug);
  return NextResponse.json({
    ...publicCurriculum(course),
    title: academyCourseTitle(params.slug) ?? params.slug,
    excerpt: meta?.excerpt ?? "",
    youtubeId: meta?.youtube_id ?? null,
  });
}
