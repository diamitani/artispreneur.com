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
  "dayToDayManager",
  "priorityAreas",
  "currentTools",
  "artistType",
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
  dayToDayManager: "Day-to-day manager",
  priorityAreas: "Top 3 priority areas (90 days)",
  currentTools: "Current tools & platforms",
  artistType: "Role (artist, producer, songwriter...)",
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
    dayToDayManager: "",
    priorityAreas: "",
    currentTools: "",
    artistType: "",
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
  const coreFields: IntakeField[] = ["artistName", "genre", "careerStage", "primaryGoal"];
  return coreFields.every((k) => Boolean((a[k] ?? "").trim()));
}

export function asIntakeProfile(raw: unknown): IntakeProfile | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const answers = emptyIntakeAnswers();
  for (const k of INTAKE_FIELDS) {
    const v = o[k];
    // The public roadmap collects the core fields first. The remaining
    // fields are useful enrichment, not a reason to discard the entire
    // artist profile and fall back to a generic agent.
    answers[k] = typeof v === "string" ? v.trim().slice(0, 240) : "";
  }
  if (!isIntakeComplete(answers)) return null;
  const completedAt =
    typeof o.completedAt === "string" && o.completedAt
      ? o.completedAt
      : new Date().toISOString();
  return { ...answers, completedAt, version: 1 };
}

/** Compact block appended to the chat system prompt. */
export function formatIntakeForSystem(profile: IntakeProfile): string {
  const lines = INTAKE_FIELDS.filter((k) => Boolean(profile[k])).map(
    (k) => `- ${INTAKE_LABELS[k]}: ${profile[k]}`,
  );
  return `

ARTIST INTAKE (from onboarding questionnaire — treat as ground truth; ask before overriding):
${lines.join("\n")}
- Greet them as ${profile.artistName} when natural.
- Prefer their city (${profile.city}) and genre (${profile.genre}) for directory searches and pitches.
- Align priorities with their #1 goal (${profile.primaryGoal}) and bottleneck (${profile.bottleneck}).
- Day-to-day manager: ${profile.dayToDayManager || "Not specified"}.
- Top 3 priority areas (90 days): ${profile.priorityAreas || "Not specified"}.
- Current tools & platforms: ${profile.currentTools || "Not specified"}.
- Never invent facts about this artist beyond what is listed here or what they supply in chat.`;
}

// ---------------------------------------------------------------------------
// IntakeDocument — the versioned, user-owned intake artifact (Rostr v2).
//
// The usedBy discipline: every question must justify itself. Each answer maps
// to at least one downstream consumer (manifest field, tool input, profile
// attribute, chat context). An answer with no consumer is a dead question.
// intakeDisciplineViolations() is pinned by evals: it must always be empty.
// ---------------------------------------------------------------------------

export type IntakeConsumer =
  | { kind: "manifestField"; field: string }
  | { kind: "toolInput"; tool: string; input: string }
  | { kind: "profileAttr"; attr: string }
  | { kind: "chatContext" };

export const INTAKE_USED_BY: Record<IntakeField, IntakeConsumer[]> = {
  artistName: [
    { kind: "chatContext" },
    { kind: "profileAttr", attr: "artistName" },
    { kind: "manifestField", field: "artistName" },
  ],
  genre: [
    { kind: "chatContext" },
    { kind: "profileAttr", attr: "genre" },
    { kind: "toolInput", tool: "search_directory", input: "genre" },
  ],
  city: [
    { kind: "chatContext" },
    { kind: "profileAttr", attr: "city" },
    { kind: "toolInput", tool: "search_directory", input: "city" },
  ],
  careerStage: [
    { kind: "chatContext" },
    { kind: "profileAttr", attr: "careerStage" },
    { kind: "manifestField", field: "careerStage" },
  ],
  proStatus: [
    { kind: "profileAttr", attr: "proStatus" },
    { kind: "manifestField", field: "proStatus" },
  ],
  epkStatus: [
    { kind: "profileAttr", attr: "epkStatus" },
    { kind: "toolInput", tool: "build_complete_epk", input: "hasEpk" },
  ],
  primaryGoal: [
    { kind: "chatContext" },
    { kind: "profileAttr", attr: "primaryGoal" },
    { kind: "manifestField", field: "goal" },
  ],
  bottleneck: [
    { kind: "chatContext" },
    { kind: "manifestField", field: "bottleneck" },
  ],
  dayToDayManager: [
    { kind: "chatContext" },
    { kind: "profileAttr", attr: "dayToDayManager" },
  ],
  priorityAreas: [
    { kind: "chatContext" },
    { kind: "manifestField", field: "priorityAreas" },
  ],
  currentTools: [
    { kind: "chatContext" },
    { kind: "profileAttr", attr: "currentTools" },
  ],
  artistType: [
    { kind: "chatContext" },
    { kind: "profileAttr", attr: "artistType" },
  ],
};

/** Fields with no downstream consumer — dead questions. Must be empty. */
export function intakeDisciplineViolations(): IntakeField[] {
  return INTAKE_FIELDS.filter((f) => (INTAKE_USED_BY[f] ?? []).length === 0);
}

export interface IntakeAnswer {
  questionId: IntakeField;
  question: string;
  answer: string;
  usedBy: IntakeConsumer[];
}

export interface IntakeDocument {
  version: 2;
  completedAt: string;
  answers: IntakeAnswer[];
  /** Derived profile attributes; the Hub compounds these across sessions. */
  profile: Record<string, string>;
}

/** Compile a profile into the versioned, user-owned IntakeDocument. */
export function toIntakeDocument(profile: IntakeProfile): IntakeDocument {
  const answers: IntakeAnswer[] = INTAKE_FIELDS.filter((k) => Boolean(profile[k])).map(
    (k) => ({
      questionId: k,
      question: INTAKE_LABELS[k],
      answer: profile[k],
      usedBy: INTAKE_USED_BY[k],
    }),
  );
  const derived: Record<string, string> = {};
  for (const a of answers) {
    for (const c of a.usedBy) {
      if (c.kind === "profileAttr" && !derived[c.attr]) derived[c.attr] = a.answer;
    }
  }
  return { version: 2, completedAt: profile.completedAt, answers, profile: derived };
}

// --- Wizard completion state (shared by IntakeWizard and ArtieNudges) ---

/** localStorage key the intake wizard persists ordered answers under. */
export const INTAKE_WIZARD_STORAGE_KEY = "artispreneur.intake.v1";

/**
 * Set while answers typed before sign-up wait to be saved to the new account
 * (the intake wizard and the /signup onboarding both set it). /intake adopts
 * this device's answers only when it is set.
 */
export const INTAKE_PENDING_SAVE_KEY = "artispreneur.intake.pendingSave.v1";

/**
 * The intake asks four basics up front (artist name, sound, career stage,
 * #1 goal), then the artist creates an account and finishes the rest from a
 * skippable checklist (lib/intake-checklist.ts). Single source of truth for
 * which ordered wizard slots count as "basics done"; the wizard and the nudge
 * layer both derive completion from this list. Matches isIntakeComplete().
 */
export const INTAKE_ASKED: readonly number[] = [0, 1, 3, 6];

/** True when every asked question has an answer in the ordered answers array. */
export function allIntakeAskedAnswered(a: string[]): boolean {
  return INTAKE_ASKED.every((i) => Boolean(a[i]));
}
