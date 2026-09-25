/**
 * Weekend launch (WL-4): First Session starter jobs.
 *
 * After Intake (or on resume), the artist picks ONE job. We deep-link into
 * the matching flagship skill via /app/desks/go?skill=<slug> (WL-2 gate).
 * Running the skill uses the existing desk chat + create_document path —
 * the finished deliverable lands in that desk's Library. No fake progress,
 * no Hermes / local-runtime promises. Workspace = desks + Library/Canvas.
 */

import { DESKS, type DeskKind } from "@/lib/desks/config";
import { getSkill } from "./catalog";
import { isFlagshipSkill, type FlagshipSlug } from "./flagship";

export interface FirstSessionJob {
  id: "ein" | "epk" | "release";
  /** Short chooser title. */
  title: string;
  blurb: string;
  /** What lands in Library when the skill finishes. */
  artifact: string;
  skillSlug: FlagshipSlug;
  desk: DeskKind;
  deskLabel: string;
  /** Catalog typical minutes — honest, not a fake countdown. */
  minutes: number;
  /** Deep-link that opens the correct desk with the skill starter queued. */
  href: string;
}

const JOB_DEFS: Array<{
  id: FirstSessionJob["id"];
  title: string;
  blurb: string;
  artifact: string;
  skillSlug: FlagshipSlug;
}> = [
  {
    id: "ein",
    title: "EIN guide",
    blurb: "Get your federal tax ID free from the IRS — checklist + walkthrough on the Business desk.",
    artifact: "EIN readiness checklist (no SSN stored)",
    skillSlug: "get-ein",
  },
  {
    id: "epk",
    title: "EPK",
    blurb: "Build a press-ready electronic press kit on the Press desk — bio, one-sheet, links.",
    artifact: "Audience-specific EPK draft in Library",
    skillSlug: "create-an-epk",
  },
  {
    id: "release",
    title: "Release plan",
    blurb: "Work backward from drop day — timeline, metadata, and drop-week checklist on Release desk.",
    artifact: "Dated rollout plan in Library",
    skillSlug: "release-music-with-dsp",
  },
];

/** The three First Session choices, in display order. */
export function getFirstSessionJobs(): FirstSessionJob[] {
  return JOB_DEFS.map((def) => {
    const skill = getSkill(def.skillSlug);
    if (!skill || !isFlagshipSkill(def.skillSlug)) {
      throw new Error(`First Session skill missing or not flagship: ${def.skillSlug}`);
    }
    const desk = skill.desk;
    return {
      id: def.id,
      title: def.title,
      blurb: def.blurb,
      artifact: def.artifact,
      skillSlug: def.skillSlug,
      desk,
      deskLabel: DESKS[desk].name,
      minutes: skill.minutes,
      href: `/app/desks/go?skill=${def.skillSlug}`,
    };
  });
}

export const FIRST_SESSION_PATH = "/first-session";
