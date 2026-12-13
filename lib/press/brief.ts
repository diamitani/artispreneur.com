/**
 * The Artispreneur Brief: the on-site edition of press and product updates.
 * The December 12, 2026 issue carries the positioning announcement and points
 * at the canonical press release. Counts come from lib/press/facts.ts.
 */
import {
  PRESS_ACADEMY_AND_DIRECTORY,
  PRESS_BRIEF_PATH,
  PRESS_INTEGRATIONS,
  PRESS_PLAYBOOKS,
  PRESS_POSITIONING,
  PRESS_PRICING,
  PRESS_QUOTE,
  PRESS_QUOTE_ATTRIBUTION,
  PRESS_RELEASE_DATE,
  PRESS_RELEASE_SLUG,
  PRESS_WORKSPACE,
} from "@/lib/press/facts";
import type { PressBlock } from "@/lib/press/articles";

export interface BriefIssue {
  path: string;
  title: string;
  description: string;
  date: string;
  /** 40 to 60 word direct answer block. */
  summary: string;
  pressReleaseSlug: string;
  blocks: PressBlock[];
}

export const LATEST_BRIEF: BriefIssue = {
  path: PRESS_BRIEF_PATH,
  title: "The Artispreneur Brief: premier business platform for musicians",
  description:
    "The December 12, 2026 Artispreneur Brief announces Artispreneur as the premier business platform for musicians, and how to get press updates by email.",
  date: PRESS_RELEASE_DATE,
  summary:
    "The December 12, 2026 Artispreneur Brief carries the press announcement that Artispreneur is the premier business platform for musicians. The issue covers the workspace, Artie, playbooks, the Academy, the industry directory, and plans. Subscribe to get the next press update by email. The full release is linked from this issue.",
  pressReleaseSlug: PRESS_RELEASE_SLUG,
  blocks: [
    {
      type: "p",
      text: `${PRESS_POSITIONING}. This issue of The Artispreneur Brief is the newsletter edition of the December 12, 2026 press release: what the platform is, who it is for, and how to follow the next announcement.`,
    },
    { type: "h2", text: "What the release says" },
    { type: "p", text: PRESS_WORKSPACE },
    { type: "p", text: PRESS_PLAYBOOKS },
    { type: "p", text: PRESS_ACADEMY_AND_DIRECTORY },
    { type: "p", text: PRESS_PRICING },
    { type: "p", text: PRESS_INTEGRATIONS },
    { type: "quote", text: PRESS_QUOTE, attribution: PRESS_QUOTE_ATTRIBUTION },
    {
      type: "p",
      text: "The full release, with the press kit and media contact, is on the press room page linked below. Journalists and musicians can subscribe here for the next Brief. Nothing in the Brief is sent to a contact list until you subscribe, and you can unsubscribe any time.",
    },
  ],
};

export function briefReleaseHref(issue: BriefIssue = LATEST_BRIEF): string {
  return `/press/${issue.pressReleaseSlug}`;
}
