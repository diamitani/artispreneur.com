/**
 * WL-7 — Human services stub (not a two-sided marketplace).
 *
 * Short list of bookable help types artists can join a waitlist for.
 * No seller onboarding, payouts, or reviews this weekend.
 */

export interface HumanServiceType {
  id: string;
  name: string;
  blurb: string;
  desk: string;
}

export const HUMAN_SERVICE_TYPES: HumanServiceType[] = [
  {
    id: "llc-filing-review",
    name: "LLC filing review",
    blurb: "A human checks your entity paperwork before you file — state fees still yours.",
    desk: "Business",
  },
  {
    id: "pro-registration-assist",
    name: "PRO registration assist",
    blurb: "Walk through ASCAP / BMI / SESAC signup with a person on call.",
    desk: "Release",
  },
  {
    id: "release-week-copilot",
    name: "Release-week co-pilot",
    blurb: "Checklist + accountability for drop week: metadata, pitching, assets.",
    desk: "Release",
  },
  {
    id: "press-outreach-coaching",
    name: "Press outreach coaching",
    blurb: "Tighten your pitch and target list before you hit send.",
    desk: "Press",
  },
  {
    id: "booking-inquiry-review",
    name: "Booking inquiry review",
    blurb: "Human eyes on your venue/curator outreach before it goes out.",
    desk: "Booking",
  },
  {
    id: "sync-pitch-polish",
    name: "Sync pitch polish",
    blurb: "Brief and pitch pass for music supervisors / libraries.",
    desk: "Business",
  },
];

export function getHumanService(id: string): HumanServiceType | undefined {
  return HUMAN_SERVICE_TYPES.find((s) => s.id === id);
}
