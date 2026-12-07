import { JOURNEY } from "@/lib/journey";

/** The three entry points use the same definitions as the journey pages. */
export interface FirstSessionJob {
  id: "start" | "run" | "grow";
  title: string;
  blurb: string;
  artifact: string;
  href: string;
}

export function getFirstSessionJobs(): FirstSessionJob[] {
  return JOURNEY.map((stage) => ({
    id: stage.id,
    title: `${stage.label}: ${stage.title}`,
    blurb: stage.summary,
    artifact: stage.points.join(" · "),
    href: `/journey/${stage.id}`,
  }));
}

export const FIRST_SESSION_PATH = "/first-session";
