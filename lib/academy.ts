/**
 * Artispreneur Academy — shared game rules (server-side).
 *
 * XP, levels, streaks, badges, and pass thresholds live here so every
 * API route applies the same rules. Quiz answers never leave the server:
 * use `publicCurriculum()` before sending anything to the browser.
 */
import {
  ACADEMY_CURRICULUM,
  type CourseCurriculum,
  type CourseSection,
  type QuizQuestion,
} from "@/data/academy-curriculum";

export { ACADEMY_CURRICULUM };

// ---------------------------------------------------------------- rules

/** Minimum fraction correct to pass a section quiz (2 of 3). */
export const PASS_THRESHOLD = 2 / 3;

/** XP for passing a section quiz. */
export const QUIZ_PASS_XP = 100;
/** Bonus XP for a perfect section quiz. */
export const PERFECT_BONUS_XP = 25;
/** One-time bonus XP when a full course is completed. */
export const COURSE_COMPLETE_XP = 150;

/** XP per level: level = floor(totalXp / XP_PER_LEVEL) + 1. */
export const XP_PER_LEVEL = 300;

export function levelForXp(totalXp: number): number {
  return Math.floor(Math.max(0, totalXp) / XP_PER_LEVEL) + 1;
}

export const SECTION_ORDER = ["watch", "master", "apply"] as const;
export type SectionId = (typeof SECTION_ORDER)[number];

/** Sections that must already be passed before this one unlocks. */
export function requiredPriorSections(sectionId: string): string[] {
  const idx = SECTION_ORDER.indexOf(sectionId as SectionId);
  return idx <= 0 ? [] : SECTION_ORDER.slice(0, idx).map(String);
}

// ---------------------------------------------------------------- badges

export interface BadgeDef {
  id: string;
  name: string;
  description: string;
}

export const BADGES: BadgeDef[] = [
  { id: "first-steps", name: "First Steps", description: "Passed your first Academy section quiz." },
  { id: "perfect-score", name: "Flawless", description: "Aced a section quiz — 100% correct." },
  { id: "course-complete", name: "Course Graduate", description: "Completed your first full course." },
  { id: "scholar-3", name: "Rising Scholar", description: "Completed 3 courses." },
  { id: "scholar-7", name: "Honor Roll", description: "Completed 7 courses." },
  { id: "scholar-17", name: "Valedictorian", description: "Completed all 17 Academy courses." },
  { id: "streak-7", name: "On Fire", description: "7-day learning streak." },
  { id: "streak-30", name: "Unstoppable", description: "30-day learning streak." },
  { id: "certified-5", name: "Certified Pro", description: "Earned 5 course certificates." },
];

export function badgeDef(id: string): BadgeDef | undefined {
  return BADGES.find((b) => b.id === id);
}

// ---------------------------------------------------------------- curriculum access

export function getCurriculum(slug: string): CourseCurriculum | undefined {
  return ACADEMY_CURRICULUM.find((c) => c.slug === slug);
}

export function getSection(
  slug: string,
  sectionId: string,
): CourseSection | undefined {
  return getCurriculum(slug)?.sections.find((s) => s.id === sectionId);
}

/** Public-safe question: answer + explanation stripped. */
export type PublicQuizQuestion = Omit<QuizQuestion, "answer" | "explanation">;
export type PublicCourseSection = Omit<CourseSection, "quiz"> & {
  quiz: PublicQuizQuestion[];
  questionCount: number;
};
export interface PublicCurriculum {
  slug: string;
  sections: PublicCourseSection[];
}

/** Strip answers/explanations before anything reaches the browser. */
export function publicCurriculum(course: CourseCurriculum): PublicCurriculum {
  return {
    slug: course.slug,
    sections: course.sections.map((s) => ({
      id: s.id,
      title: s.title,
      kind: s.kind,
      eyebrow: s.eyebrow,
      body: s.body,
      takeaways: s.takeaways,
      questionCount: s.quiz.length,
      quiz: s.quiz.map((q) => ({ q: q.q, options: q.options })),
    })),
  };
}

/**
 * Score a quiz submission server-side. Returns per-question correctness
 * plus explanations (safe to show AFTER submission — the attempt is over).
 */
export function scoreQuiz(
  section: CourseSection,
  answers: number[],
): { correct: number; total: number; passed: boolean; perfect: boolean; details: { correct: boolean; explanation: string }[] } {
  const details = section.quiz.map((q, i) => ({
    correct: answers[i] === q.answer,
    explanation: q.explanation,
  }));
  const correct = details.filter((d) => d.correct).length;
  const total = section.quiz.length;
  const passed = total > 0 && correct / total >= PASS_THRESHOLD;
  return { correct, total, passed, perfect: passed && correct === total, details };
}

// ---------------------------------------------------------------- certificates

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Generate a public certificate code like AP-7KQ2-9XDM. */
export function generateCertificateCode(): string {
  const pick = () =>
    CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  const group = () =>
    Array.from({ length: 4 }, pick).join("");
  return `AP-${group()}-${group()}`;
}
