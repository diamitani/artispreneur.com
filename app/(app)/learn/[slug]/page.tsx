import { redirect } from "next/navigation";
import { getRequestUser } from "@/lib/supabase/server";
import { getCourse } from "@/lib/content";
import { getCurriculum } from "@/lib/academy";
import { academyCourseTitle } from "@/lib/academy-course-title";
import { LearnClient } from "./LearnClient";

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const title = academyCourseTitle(params.slug);
  return { title: title ? `Learn: ${title}` : "Learn" };
}

/**
 * /learn/[slug] — the gated interactive course player.
 * Public course pages stay open; the structured course requires sign-in.
 */
export default async function LearnPage({ params }: { params: { slug: string } }) {
  const user = await getRequestUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/learn/${params.slug}`)}`);
  }
  const course = getCourse(params.slug);
  const curriculum = getCurriculum(params.slug);
  if (!curriculum) {
    redirect("/academy");
  }
  return <LearnClient slug={params.slug} hasOverview={Boolean(course)} />;
}
