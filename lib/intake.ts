/**
 * Intake questionnaire → artist profile context for desk agents.
 *
 * Answers are captured in the Intake wizard, persisted on profiles.intake
 * (migration 013), and injected into /api/chat system context beside RAG.
 */

export const INTAKE_FIELDS = [
  "artistName",
  "genre",
  "city",
  "careerStage",
  "proStatus",
  "epkStatus",
  "primaryGoal",
  "bottleneck",
] as const;

export type IntakeField = (typeof INTAKE_FIELDS)[number];

export type IntakeAnswers = Record<IntakeField, string>;

export interface IntakeProfile extends IntakeAnswers {
  completedAt: string;
  version: 1;
}

/** Ordered labels matching IntakeWizard QUESTIONS. */
export const INTAKE_LABELS: Record<IntakeField, string> = {
  artistName: "Artist / stage name",
  genre: "Genre / sound",
  city: "City",
  careerStage: "Career stage",
  proStatus: "PRO registration",
  epkStatus: "EPK status",
  primaryGoal: "#1 goal",
  bottleneck: "Biggest bottleneck",
};

export function emptyIntakeAnswers(): IntakeAnswers {
  return {
    artistName: "",
    genre: "",
    city: "",
    careerStage: "",
    proStatus: "",
    epkStatus: "",
    primaryGoal: "",
    bottleneck: "",
  };
}

/** Map the wizard's string[] answers (question order) into a typed profile. */
export function answersFromWizard(ordered: string[]): IntakeAnswers {
  const base = emptyIntakeAnswers();
  INTAKE_FIELDS.forEach((key, i) => {
    base[key] = typeof ordered[i] === "string" ? ordered[i].trim() : "";
  });
  return base;
}

export function isIntakeComplete(a: Partial<IntakeAnswers> | null | undefined): boolean {
  if (!a) return false;
  return INTAKE_FIELDS.every((k) => Boolean((a[k] ?? "").trim()));
}

export function asIntakeProfile(raw: unknown): IntakeProfile | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const answers = emptyIntakeAnswers();
  for (const k of INTAKE_FIELDS) {
    const v = o[k];
    if (typeof v !== "string" || !v.trim()) return null;
    answers[k] = v.trim().slice(0, 240);
  }
  const completedAt =
    typeof o.completedAt === "string" && o.completedAt
      ? o.completedAt
      : new Date().toISOString();
  return { ...answers, completedAt, version: 1 };
}

/** Compact block appended to the chat system prompt. */
export function formatIntakeForSystem(profile: IntakeProfile): string {
  const lines = INTAKE_FIELDS.map(
    (k) => `- ${INTAKE_LABELS[k]}: ${profile[k]}`,
  );
  return `

ARTIST INTAKE (from onboarding questionnaire — treat as ground truth; ask before overriding):
${lines.join("\n")}
- Greet them as ${profile.artistName} when natural.
- Prefer their city (${profile.city}) and genre (${profile.genre}) for directory searches and pitches.
- Align priorities with their #1 goal (${profile.primaryGoal}) and bottleneck (${profile.bottleneck}).
- Never invent facts about this artist beyond what is listed here or what they supply in chat.`;
}
