/**
 * The rebuilt agent catalog. Every Artispreneur agent, Artist Team and
 * Label Team, compiled to one standard by scripts/build-studio-agents.ts.
 */
import { STUDIO_AGENTS } from "./agents.generated";
export type { StudioAgentDef, StudioHandoff, StudioSkill } from "../../scripts/build-studio-agents";
import type { StudioAgentDef } from "../../scripts/build-studio-agents";

export { STUDIO_AGENTS };

const BY_SLUG = new Map(STUDIO_AGENTS.map((a) => [a.slug, a]));

export function getStudioAgent(slug: string): StudioAgentDef | undefined {
  return BY_SLUG.get(slug);
}

/** What the UI's team page needs: no souls or skill bodies. */
export function agentCard(a: StudioAgentDef) {
  return {
    slug: a.slug,
    name: a.name,
    team: a.team,
    department: a.department,
    reportsTo: a.reportsTo,
    tagline: a.tagline,
    mission: a.mission,
    skills: a.skills.map((s) => ({ name: s.name, title: s.title, kind: s.kind, description: s.description })),
    handoffs: a.handoffs,
    realWorldTools: a.realWorldTools,
    kpis: a.kpis,
    sourceCount: a.sources.length,
  };
}
export type AgentCard = ReturnType<typeof agentCard>;
