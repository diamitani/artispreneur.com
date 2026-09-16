import { NextResponse } from "next/server";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { ACADEMY_CURRICULUM, SECTION_ORDER } from "@/lib/academy";

/**
 * GET /api/academy/progress?slug=<courseSlug>
 * Authenticated. Returns section-level progress for one course (or all
 * courses when slug is omitted), with lock state computed server-side.
 */
export async function GET(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Academy backend is not configured" }, { status: 503 });
  }
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug");

  const db = createServiceClient();
  const slugs = slug
    ? [slug]
    : ACADEMY_CURRICULUM.map((c) => c.slug);

  const { data: rows } = await db
    .from("academy_progress")
    .select("course_slug, section_id, status, quiz_score, quiz_passed, attempts, xp_earned, completed_at")
    .eq("user_id", user.id)
    .in("course_slug", slugs);

  const byKey = new Map((rows ?? []).map((r) => [`${r.course_slug}:${r.section_id}`, r]));

  const courses = slugs.map((s) => {
    const sections = SECTION_ORDER.map((sectionId, idx) => {
      const row = byKey.get(`${s}:${sectionId}`);
      const priorPassed =
        idx === 0 ||
        SECTION_ORDER.slice(0, idx).every(
          (p) => byKey.get(`${s}:${p}`)?.quiz_passed,
        );
      return {
        sectionId,
        status: row?.status ?? "not_started",
        score: row?.quiz_score ?? null,
        passed: row?.quiz_passed ?? false,
        attempts: row?.attempts ?? 0,
        xpEarned: row?.xp_earned ?? 0,
        completedAt: row?.completed_at ?? null,
        locked: !priorPassed,
      };
    });
    const passedCount = sections.filter((x) => x.passed).length;
    return {
      slug: s,
      sections,
      passedCount,
      totalSections: SECTION_ORDER.length,
      completionPct: Math.round((passedCount / SECTION_ORDER.length) * 100),
      completed: passedCount === SECTION_ORDER.length,
    };
  });

  return NextResponse.json({ courses });
}
