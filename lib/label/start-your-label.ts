/**
 * "Start Your Label" guided path.
 *
 * Plain data + one small decision function, so the page stays dumb and the
 * logic can be unit tested. Every step points at an existing Artispreneur
 * skill (opens on the right desk) or academy lesson — nothing new to host.
 *
 * Educational guidance only — not legal or tax advice.
 */

export type Structure = "sole-prop" | "llc";

export interface LabelStep {
  id: string;
  title: string;
  /** One plain-English sentence on what this step is. */
  summary: string;
  /** Rough cost so nobody is surprised. */
  cost: string;
  /** Rough time to do it. */
  time: string;
  /** Short checklist the artist ticks off. */
  tasks: string[];
  /** Existing skill to run with the agent (deep-links into the right desk). */
  skillSlug?: string;
  skillLabel?: string;
  /** In-app page that goes deeper on this step. */
  pageHref?: string;
  pageLabel?: string;
  /** Existing academy lesson to read first. */
  lessonSlug?: string;
  lessonLabel?: string;
}

export const LABEL_STEPS: LabelStep[] = [
  {
    id: "name",
    title: "Name your label",
    summary: "Pick a name you can own everywhere: state records, domain, and social handles.",
    cost: "$0–$15",
    time: "30 min",
    tasks: [
      "Pick 3 name ideas for your label",
      "Search your state's business-name database to make sure it's not taken",
      "Check the .com domain and the Instagram / TikTok handle",
      "Search the name on Spotify and Apple Music so you don't clash with another label",
    ],
    skillSlug: "write-a-business-plan",
    skillLabel: "Draft a one-page label plan",
  },
  {
    id: "structure",
    title: "Choose your structure",
    summary: "Sole proprietor + DBA to start cheap, or an LLC to protect your personal assets.",
    cost: "DBA ~$10–$100 · LLC ~$50–$500",
    time: "1–3 days",
    tasks: [
      "Answer the quick quiz above to see which fits right now",
      "Sole prop: file a DBA ('doing business as') with your county or state",
      "LLC: file with your state's Department of State",
      "Write down the date you'll re-check this decision (see 'When to upgrade')",
    ],
    pageHref: "/label/entity",
    pageLabel: "File it + draft your operating agreement or bylaws",
    skillSlug: "create-llc",
    skillLabel: "Walk me through an LLC",
    lessonSlug: "how-to-setup-an-llc",
    lessonLabel: "Lesson: set up an LLC",
  },
  {
    id: "ein",
    title: "Get your EIN",
    summary:
      "Your free federal tax ID. You can get one as a sole proprietor, no LLC needed. It keeps your Social Security number off contracts and forms.",
    cost: "Free",
    time: "10–15 min",
    tasks: [
      "Get your EIN only from IRS.gov (it's free, never pay a site for it)",
      "Save the confirmation letter (CP 575) as a PDF",
      "Store it with your DBA or LLC paperwork",
    ],
    pageHref: "/official?from=label",
    pageLabel: "Get your EIN free on IRS.gov",
    skillSlug: "get-ein",
    skillLabel: "EIN guide",
  },
  {
    id: "bank",
    title: "Open a business bank account",
    summary: "Label money and personal money never touch. This is what makes your expenses deductible and defensible.",
    cost: "$0–$15 / month",
    time: "1 hour",
    tasks: [
      "Bring your EIN letter and DBA or LLC paperwork plus ID",
      "Open a business checking account in the label's name",
      "Run every label expense and payment through it from day one",
    ],
    skillSlug: "open-business-bank-account",
    skillLabel: "Bank account guide",
    lessonSlug: "how-to-setup-a-business-bank-account",
    lessonLabel: "Lesson: business bank account",
  },
  {
    id: "operate",
    title: "Operate like a label",
    summary: "Now it runs like a real label: put the label name on your releases, paperwork, and royalties.",
    cost: "Mostly free",
    time: "A weekend",
    tasks: [
      "Set your label name in your distributor",
      "Register the label as your publisher with your PRO",
      "Use a written split sheet on every release",
      "Keep one catalogue sheet: title, ISRC, owners, splits, release date",
      "Track label income and expenses monthly",
    ],
    skillSlug: "create-split-sheet-agreement",
    skillLabel: "Create a split sheet",
    lessonSlug: "how-to-create-a-music-catalogue",
    lessonLabel: "Lesson: build your catalogue",
  },
];

export const UPGRADE_TRIGGERS = [
  "You want to sign or release another artist",
  "You're signing contracts with real money or liability attached",
  "You're making steady income from the label",
  "You're paying other people (producers, designers, ad spend) at scale",
] as const;

export interface QuizAnswers {
  /** Will the label release music from artists other than you? */
  otherArtists: boolean;
  /** Will you sign contracts or spend money that could create real liability? */
  realLiability: boolean;
  /** Is the label making steady monthly income? */
  steadyIncome: boolean;
}

export interface Recommendation {
  structure: Structure;
  headline: string;
  why: string;
  nextMove: string;
}

/**
 * Sole prop + DBA until a trigger hits, then LLC. Any one "yes" means LLC,
 * because the risks the LLC covers all start with the first such yes.
 */
export function recommendStructure(a: QuizAnswers): Recommendation {
  if (a.otherArtists || a.realLiability || a.steadyIncome) {
    const reasons = [
      a.otherArtists && "you're working with other artists",
      a.realLiability && "you're taking on contracts or money risk",
      a.steadyIncome && "the label is earning steadily",
    ].filter(Boolean) as string[];
    return {
      structure: "llc",
      headline: "Form an LLC",
      why: `An LLC separates the label's debts from your personal assets, and ${reasons.join(" and ")}.`,
      nextMove: "File with your state, then get an EIN for the LLC and open its bank account.",
    };
  }
  return {
    structure: "sole-prop",
    headline: "Start as a sole proprietor with a DBA",
    why: "You're solo and the stakes are low, so keep it cheap. You still get an EIN and a real business bank account.",
    nextMove: "File a DBA with your county or state, then get your free EIN and open the bank account.",
  };
}

export function progressSummary(done: ReadonlySet<string>): { done: number; total: number; percent: number } {
  const total = LABEL_STEPS.reduce((n, s) => n + s.tasks.length, 0);
  const count = LABEL_STEPS.reduce((n, s) => n + s.tasks.filter((_, i) => done.has(`${s.id}:${i}`)).length, 0);
  return { done: count, total, percent: total === 0 ? 0 : Math.round((count / total) * 100) };
}

export function skillHref(slug: string): string {
  return `/app/desks/go?skill=${slug}`;
}
