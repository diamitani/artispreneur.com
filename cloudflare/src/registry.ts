import { AGENTS } from "./registry.generated";
import type { AgentDef } from "./core/types";

const BY_ID = new Map<string, AgentDef>(AGENTS.map((a) => [a.id, a]));

export function getAgent(slug: string): AgentDef | undefined {
  return BY_ID.get(slug);
}
export function listAgents(): readonly AgentDef[] {
  return AGENTS;
}
