import { redirect } from "next/navigation";
import { getRequestUser } from "@/lib/supabase/server";
import { getCourse } from "@/lib/content";
import { getCurriculum } from "@/lib/academy";
import { LearnClient } from "./LearnClient";

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const course = getCourse(params.slug);
  return { title: course ? `Learn: ${course.title}` : "Learn" };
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
  if (!course || !curriculum) {
    redirect("/academy");
  }
  return <LearnClient slug={params.slug} />;
}
