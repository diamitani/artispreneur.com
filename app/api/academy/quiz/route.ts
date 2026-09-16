import { NextResponse } from "next/server";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import {
  COURSE_COMPLETE_XP,
  PERFECT_BONUS_XP,
  QUIZ_PASS_XP,
  SECTION_ORDER,
  generateCertificateCode,
  getCurriculum,
  getSection,
  levelForXp,
  requiredPriorSections,
  scoreQuiz,
} from "@/lib/academy";

interface QuizBody {
  courseSlug?: string;
  sectionId?: string;
  answers?: number[];
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * POST /api/academy/quiz
 * Submit a section quiz. Authenticated. Answers are scored server-side —
 * correct answers never leave the server except as post-submission feedback.
 *
 * Body: { courseSlug, sectionId, answers: number[] }
 */
export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Academy backend is not configured" },
      { status: 503 },
    );
  }
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  let body: QuizBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const { courseSlug, sectionId, answers } = body;
  if (!courseSlug || !sectionId || !Array.isArray(answers)) {
    return NextResponse.json(
      { error: "courseSlug, sectionId, and answers[] are required" },
      { status: 400 },
    );
  }

  const curriculum = getCurriculum(courseSlug);
  const section = getSection(courseSlug, sectionId);
  if (!curriculum || !section) {
    return NextResponse.json({ error: "Course or section not found" }, { status: 404 });
  }
  if (answers.length !== section.quiz.length) {
    return NextResponse.json(
      { error: `Expected ${section.quiz.length} answers` },
      { status: 400 },
    );
  }

  const db = createServiceClient();

  // Enforce sequential unlocking: prior sections must be passed first.
  const prior = requiredPriorSections(sectionId);
  if (prior.length > 0) {
    const { data: priorRows } = await db
      .from("academy_progress")
      .select("section_id, quiz_passed")
      .eq("user_id", user.id)
      .eq("course_slug", courseSlug)
      .in("section_id", prior);
    const passedSet = new Set(
      (priorRows ?? []).filter((r) => r.quiz_passed).map((r) => r.section_id),
    );
    const locked = prior.filter((s) => !passedSet.has(s));
    if (locked.length > 0) {
      return NextResponse.json(
        { error: "Complete the previous section first", lockedSections: locked },
        { status: 403 },
      );
    }
  }

  // Score server-side.
  const result = scoreQuiz(section, answers);

  // Upsert progress: attempts++, best score kept, XP awarded on improvement.
  const { data: existing } = await db
    .from("academy_progress")
    .select("id, quiz_score, quiz_passed, attempts, xp_earned")
    .eq("user_id", user.id)
    .eq("course_slug", courseSlug)
    .eq("section_id", sectionId)
    .maybeSingle();

  const newXp = result.passed
    ? QUIZ_PASS_XP + (result.perfect ? PERFECT_BONUS_XP : 0)
    : 0;
  const prevXp = existing?.xp_earned ?? 0;
  const xpDelta = Math.max(0, newXp - prevXp);
  const bestScore = Math.max(existing?.quiz_score ?? 0, Math.round((result.correct / result.total) * 100));
  const nowPassed = (existing?.quiz_passed ?? false) || result.passed;

  const { error: progressError } = await db.from("academy_progress").upsert(
    {
      user_id: user.id,
      course_slug: courseSlug,
      section_id: sectionId,
      status: nowPassed ? "completed" : "in_progress",
      quiz_score: bestScore,
      quiz_passed: nowPassed,
      attempts: (existing?.attempts ?? 0) + 1,
      xp_earned: Math.max(prevXp, newXp),
      completed_at: nowPassed ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,course_slug,section_id" },
  );
  if (progressError) {
    return NextResponse.json({ error: "Could not save progress" }, { status: 500 });
  }

  // Gamification: load-or-create row, apply XP delta, streak, badges.
  const { data: game } = await db
    .from("academy_gamification")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  const today = todayISO();
  let currentStreak = game?.current_streak ?? 0;
  const lastActive = game?.last_activity_date as string | null | undefined;
  if (lastActive !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    currentStreak = lastActive === yesterday ? currentStreak + 1 : 1;
  }
  const longestStreak = Math.max(game?.longest_streak ?? 0, currentStreak);

  const badges = new Set<string>(game?.badges ?? []);
  if (nowPassed) badges.add("first-steps");
  if (result.perfect) badges.add("perfect-score");
  if (currentStreak >= 7) badges.add("streak-7");
  if (currentStreak >= 30) badges.add("streak-30");

  let totalXp = (game?.total_xp ?? 0) + xpDelta;
  let certificateCode: string | null = null;
  let courseBonusAwarded = false;

  // Course completion: all sections passed -> certificate + bonus + badges.
  if (nowPassed) {
    const { data: allSections } = await db
      .from("academy_progress")
      .select("section_id, quiz_passed")
      .eq("user_id", user.id)
      .eq("course_slug", courseSlug);
    const passedAll = SECTION_ORDER.every((s) =>
      (allSections ?? []).some((r) => r.section_id === s && r.quiz_passed),
    );
    if (passedAll) {
      const { data: existingCert } = await db
        .from("academy_certificates")
        .select("code")
        .eq("user_id", user.id)
        .eq("course_slug", courseSlug)
        .maybeSingle();
      if (!existingCert) {
        certificateCode = generateCertificateCode();
        const { error: certError } = await db.from("academy_certificates").insert({
          user_id: user.id,
          course_slug: courseSlug,
          code: certificateCode,
        });
        if (!certError) {
          totalXp += COURSE_COMPLETE_XP;
          courseBonusAwarded = true;
          badges.add("course-complete");
          const { count } = await db
            .from("academy_certificates")
            .select("id", { count: "exact", head: true })
            .eq("user_id", user.id);
          const certCount = count ?? 1;
          if (certCount >= 3) badges.add("scholar-3");
          if (certCount >= 7) badges.add("scholar-7");
          if (certCount >= 17) badges.add("scholar-17");
          if (certCount >= 5) badges.add("certified-5");
        } else {
          certificateCode = null;
        }
      } else {
        certificateCode = existingCert.code;
      }
    }
  }

  const level = levelForXp(totalXp);
  await db.from("academy_gamification").upsert({
    user_id: user.id,
    total_xp: totalXp,
    level,
    current_streak: currentStreak,
    longest_streak: longestStreak,
    last_activity_date: today,
    badges: Array.from(badges),
    updated_at: new Date().toISOString(),
  });

  return NextResponse.json({
    correct: result.correct,
    total: result.total,
    passed: result.passed,
    perfect: result.perfect,
    score: bestScore,
    xpEarned: xpDelta,
    courseBonusXp: courseBonusAwarded ? COURSE_COMPLETE_XP : 0,
    totalXp,
    level,
    currentStreak,
    badges: Array.from(badges),
    certificateCode,
    feedback: result.details,
  });
}
