/**
 * Finish-setup checklist shown after an artist signs up from /intake.
 *
 * The intake asks four basics (name, sound, stage, #1 goal). Everything else
 * lives here: a few quick answers that save to profiles.intake, and first
 * tasks that link to real pages. Every item is skippable. Nothing here claims
 * a task is done: quick answers are done when the artist answers them, and
 * tasks are done only when the artist ticks them.
 */
import type { IntakeAnswers, IntakeField } from "@/lib/intake";

/** Wizard answer slots, in the same order as INTAKE_FIELDS' first eight. */
export const WIZARD_FIELDS = [
  "artistName",
  "genre",
  "city",
  "careerStage",
  "proStatus",
  "epkStatus",
  "primaryGoal",
  "bottleneck",
] as const satisfies readonly IntakeField[];

export type WizardField = (typeof WIZARD_FIELDS)[number];

export const GOAL_OPTIONS = [
  "Get booked",
  "Press & playlist coverage",
  "Collect my royalties",
  "Grow my audience",
] as const;

export interface ChecklistQuestion {
  id: string;
  kind: "question";
  field: WizardField;
  title: string;
  why: string;
  chips?: string[];
  placeholder?: string;
}

export interface ChecklistTask {
  id: string;
  kind: "task";
  title: string;
  why: string;
  href: string;
  cta: string;
}

export interface Checklist {
  questions: ChecklistQuestion[];
  tasks: ChecklistTask[];
}

type Answers = Partial<Pick<IntakeAnswers, WizardField>>;

const clean = (v: string | undefined) => (v ?? "").trim();

/** The task that serves the artist's #1 goal. Listed right after EIN setup. */
export function goalTask(a: Answers): ChecklistTask {
  const goal = clean(a.primaryGoal);
  const city = clean(a.city);
  const genre = clean(a.genre);
  switch (goal) {
    case "Get booked":
      return {
        id: "goal-booking",
        kind: "task",
        title: city ? `Pitch venues near ${city}` : "Pitch venues near you",
        why: `Your #1 goal is getting booked. Find venues that book ${genre || "your sound"} and draft your pitch.`,
        href: "/services/booking-outreach",
        cta: "Start booking outreach",
      };
    case "Press & playlist coverage":
      return {
        id: "goal-press",
        kind: "task",
        title: "Pitch playlists and press",
        why: `Your #1 goal is coverage. Find curators and writers who cover ${genre || "your sound"} and draft your pitches.`,
        href: "/services/playlist-outreach",
        cta: "Start pitching",
      };
    case "Collect my royalties":
      return {
        id: "goal-royalties",
        kind: "task",
        title: "Register with a PRO",
        why: "Your #1 goal is collecting royalties. Joining a PRO and registering your songs comes first.",
        href: "/services/register-with-pro",
        cta: "Start PRO registration",
      };
    case "Grow my audience":
      return {
        id: "goal-release",
        kind: "task",
        title: "Plan your next release",
        why: "Your #1 goal is growing your audience. Build a release plan that works back from drop day.",
        href: "/services/release-music-with-dsp",
        cta: "Plan a release",
      };
    case "Get my contracts in order":
      return {
        id: "goal-contracts",
        kind: "task",
        title: "Draft or review your first contract",
        why: "Your #1 goal is protecting your work. Describe the deal and the Contract Agent drafts it from your own facts, or paste one you were sent for a red-flag review.",
        href: "/app/contracts/new",
        cta: "Open contracts",
      };
    default:
      return {
        id: "goal-custom",
        kind: "task",
        title: "Tell Artie your plan",
        why: goal
          ? `Your #1 goal: ${goal}. Artie will turn it into first steps with you.`
          : "Tell Artie what you want to get done first.",
        href: "/app/rostr",
        cta: "Open Artie",
      };
  }
}

/**
 * Build the checklist from what the artist has answered so far. Quick
 * questions stay listed after they are answered (so the artist can change an
 * answer); tasks appear or drop out based on those answers.
 */
export function buildChecklist(a: Answers): Checklist {
  const questions: ChecklistQuestion[] = [
    {
      id: "city",
      kind: "question",
      field: "city",
      title: "Where are you based?",
      why: "Artie uses your city to find venues, press and promoters near you.",
      placeholder: "City",
    },
    {
      id: "pro",
      kind: "question",
      field: "proStatus",
      title: "Are you registered with a PRO (ASCAP, BMI or SESAC)?",
      why: "PROs collect your performance royalties. If you are not registered, that money can go unclaimed.",
      chips: ["Yes", "No", "Not sure"],
    },
    {
      id: "epk",
      kind: "question",
      field: "epkStatus",
      title: "Do you have a current press kit (EPK)?",
      why: "Bookers, blogs and playlists usually ask for one before they say yes.",
      chips: ["Yes", "No", "What's an EPK?"],
    },
    {
      id: "bottleneck",
      kind: "question",
      field: "bottleneck",
      title: "What's holding you back most?",
      why: "Artie plans around your real constraint.",
      chips: ["Time", "Money", "Knowledge", "Connections"],
    },
  ];

  const goal = goalTask(a);
  // EIN setup is the first step for every new artist; the #1 goal comes right after.
  const tasks: ChecklistTask[] = [
    {
      id: "get-official",
      kind: "task",
      title: "Get your free EIN",
      why: "Your business tax number, free from the IRS. Then join a PRO and register your songs.",
      href: "/register-business",
      cta: "Start EIN setup",
    },
    goal,
  ];
  const pro = clean(a.proStatus);
  const epk = clean(a.epkStatus);

  if (pro !== "Yes" && goal.id !== "goal-royalties") {
    tasks.push({
      id: "pro-register",
      kind: "task",
      title: "Register with a PRO",
      why: pro
        ? "You said you are not registered, or not sure. Set it up so royalties can reach you."
        : "Make sure performance royalties have somewhere to land.",
      href: "/services/register-with-pro",
      cta: "Start PRO registration",
    });
  }
  if (epk !== "Yes") {
    tasks.push({
      id: "epk-build",
      kind: "task",
      title: "Build your press kit",
      why:
        epk === "What's an EPK?"
          ? "An EPK is your bio, photos, music and contact in one link. Build one from your own facts."
          : "A press kit built for the person reading it: booker, press, brand or festival.",
      href: "/services/create-an-epk",
      cta: "Build your EPK",
    });
  }
  tasks.push(
    {
      id: "catalog-import",
      kind: "task",
      title: "Add your music to your catalog",
      why: "Import a distributor CSV or upload tracks so every tool can use your real credits and splits.",
      href: "/app/catalog/import",
      cta: "Import your catalog",
    },
    {
      id: "connect-apps",
      kind: "task",
      title: "Connect your apps",
      why: "Link Gmail, Drive or your calendar. Artie never sends or posts without your approval.",
      href: "/app/connections",
      cta: "Connect apps",
    },
  );
  return { questions, tasks };
}

/** Ordered wizard answers (localStorage format) to a field-keyed object. */
export function answersFromOrdered(ordered: string[]): Answers {
  const out: Answers = {};
  WIZARD_FIELDS.forEach((f, i) => {
    const v = clean(ordered[i]);
    if (v) out[f] = v;
  });
  return out;
}

/** Field-keyed answers back to the ordered localStorage format. */
export function orderedFromAnswers(a: Answers): string[] {
  return WIZARD_FIELDS.map((f) => clean(a[f]));
}
