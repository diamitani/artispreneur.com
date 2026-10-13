/**
 * Home — where the artist stands and what to do next, using One Must Act.
 *
 *   The 1  = five foundation items (record, bio, EPK, plan, business basics).
 *   Until all five exist, ONLY foundation actions are suggested ("you cannot
 *   multiply a fraction"). Once whole, multipliers (outreach, PR, booking)
 *   are suggested in order of leverage.
 * Pure and client-safe. Skill slugs must exist in the live catalog (tested).
 */
import { stage, wholeness, type Stage } from "./one-must-act";

export interface HomeFacts {
  hasRecord: boolean;   // intake / profile with an artist name
  hasBio: boolean;
  hasEpk: boolean;
  hasPlan: boolean;     // goals, rollout, weekly plan
  hasBusiness: boolean; // checklist or budget
  outputCount: number;
}

export interface FoundationItem {
  key: "record" | "bio" | "epk" | "plan" | "business";
  label: string;
  /** Imperative title for the next-move card, e.g. "Build your press kit". */
  action: string;
  why: string;
  done: boolean;
  skill: string;
}

export interface NextAction {
  title: string;
  why: string;
  skill: string;
  minutes: number;
}

export interface HomeView {
  stage: Stage;
  stageLabel: string;
  wholeness: number;
  foundation: FoundationItem[];
  nextActions: NextAction[];
}

const MULTIPLIERS: NextAction[] = [
  { title: "Get your top 3 moves this week", why: "A ranked plan so effort goes where it counts.", skill: "weekly-win-plan", minutes: 5 },
  { title: "Find venues and promoters in your city", why: "Your EPK is ready — put it in front of bookers.", skill: "booking-outreach", minutes: 20 },
  { title: "Build a press campaign for your next release", why: "A real hook plus a 5-email sequence.", skill: "pr-campaign", minutes: 25 },
  { title: "Pitch playlist curators", why: "Short pitches matched to your genre.", skill: "playlist-outreach", minutes: 15 },
  { title: "Make sure every royalty can find you", why: "Registered royalties are money you've already earned.", skill: "royalty-readiness", minutes: 15 },
];

export function buildHome(f: HomeFacts): HomeView {
  const foundation: FoundationItem[] = [
    { key: "record", label: "Artist record", action: "Set up your artist record", why: "Every skill and agent reads from it.", done: f.hasRecord, skill: "artist-profile" },
    { key: "bio", label: "Bio", action: "Write your bio", why: "Short, standard and long, from your real facts.", done: f.hasBio, skill: "create-an-artist-bio" },
    { key: "epk", label: "Press kit (EPK)", action: "Build your press kit", why: "What bookers, press and brands look at first.", done: f.hasEpk, skill: "create-an-epk" },
    { key: "plan", label: "Goals and a plan", action: "Set your goals and plan", why: "A definite goal and the next steps toward it.", done: f.hasPlan, skill: "artist-goals" },
    { key: "business", label: "Business basics", action: "Cover your business basics", why: "Entity, copyright, PRO and budget, in order.", done: f.hasBusiness, skill: "legal-business-checklist" },
  ];
  const w = wholeness(foundation.map((i) => ({ item: i.label, done: i.done })));
  const whole = w === 1;
  const st = stage(w, whole ? (f.outputCount > 5 ? 2 : 1) : 0, 100, 100);
  const stageLabel =
    !whole ? "Building your foundation"
    : f.outputCount > 5 ? "Foundation complete — now multiply"
    : "Foundation complete";

  const nextActions: NextAction[] = whole
    ? MULTIPLIERS.slice(0, 3)
    : foundation.filter((i) => !i.done).slice(0, 3).map((i) => ({
        title: i.action,
        why: i.why,
        skill: i.skill,
        minutes: i.key === "record" ? 10 : i.key === "bio" ? 15 : i.key === "epk" ? 25 : 15,
      }));

  return { stage: st, stageLabel, wholeness: w, foundation, nextActions };
}

/** Facts from the library item types (kept here so Home and tests agree). */
export function factsFromLibrary(
  items: { kind: string; typeLabel: string; readiness?: number; status?: string }[],
  hasRecord: boolean,
): HomeFacts {
  const has = (...labels: string[]) => items.some((i) => labels.includes(i.typeLabel));
  return {
    hasRecord,
    hasBio: has("Bio"),
    hasEpk: items.some((i) => i.kind === "epk" && (i.readiness ?? 0) >= 50 && i.status !== "needs regeneration" && i.status !== "not ready" && i.status !== "saved draft"),
    hasPlan: has("Plan", "Rollout plan", "Tour plan"),
    hasBusiness: has("Checklist", "Budget", "Contract"),
    outputCount: items.length,
  };
}
