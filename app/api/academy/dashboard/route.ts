import { NextResponse } from "next/server";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { ACADEMY_CURRICULUM, SECTION_ORDER, badgeDef, levelForXp } from "@/lib/academy";
import { academyCourseTitle } from "@/lib/academy-course-title";

/**
 * GET /api/academy/dashboard
 * Authenticated. Gamification summary + per-course completion + certificates.
 */
export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Academy backend is not configured" }, { status: 503 });
  }
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const db = createServiceClient();

  const [{ data: game }, { data: progressRows }, { data: certs }] = await Promise.all([
    db.from("academy_gamification").select("*").eq("user_id", user.id).maybeSingle(),
    db
      .from("academy_progress")
      .select("course_slug, section_id, quiz_passed, xp_earned")
      .eq("user_id", user.id),
    db
      .from("academy_certificates")
      .select("course_slug, code, issued_at")
      .eq("user_id", user.id)
      .order("issued_at", { ascending: false }),
  ]);

  const totalXp = game?.total_xp ?? 0;
  const level = game?.level ?? levelForXp(totalXp);
  const xpIntoLevel = totalXp % 300;
  const xpForNextLevel = 300;

  const passedByCourse = new Map<string, Set<string>>();
  for (const r of progressRows ?? []) {
    if (!r.quiz_passed) continue;
    if (!passedByCourse.has(r.course_slug)) passedByCourse.set(r.course_slug, new Set());
    passedByCourse.get(r.course_slug)!.add(r.section_id);
  }

  const courses = ACADEMY_CURRICULUM.map((c) => {
    const passed = passedByCourse.get(c.slug)?.size ?? 0;
    const cert = (certs ?? []).find((x) => x.course_slug === c.slug);
    return {
      slug: c.slug,
      title: academyCourseTitle(c.slug) ?? c.slug,
      passedSections: passed,
      totalSections: SECTION_ORDER.length,
      completionPct: Math.round((passed / SECTION_ORDER.length) * 100),
      completed: passed === SECTION_ORDER.length,
      certificateCode: cert?.code ?? null,
      issuedAt: cert?.issued_at ?? null,
    };
  });

  const completedCount = courses.filter((c) => c.completed).length;
  const inProgressCount = courses.filter(
    (c) => !c.completed && c.passedSections > 0,
  ).length;

  return NextResponse.json({
    xp: totalXp,
    level,
    xpIntoLevel,
    xpForNextLevel,
    currentStreak: game?.current_streak ?? 0,
    longestStreak: game?.longest_streak ?? 0,
    badges: (game?.badges ?? []).map((id: string) => badgeDef(id) ?? { id, name: id, description: "" }),
    stats: {
      completedCourses: completedCount,
      inProgressCourses: inProgressCount,
      certificates: (certs ?? []).length,
      totalCourses: ACADEMY_CURRICULUM.length,
    },
    certificates: (certs ?? []).map((c) => ({
      courseSlug: c.course_slug,
      title: academyCourseTitle(c.course_slug) ?? c.course_slug,
      code: c.code,
      issuedAt: c.issued_at,
    })),
    courses,
  });
}
