/** Rostr v2 agents: one agents/<slug>/ folder each, compiled at build time
 * by scripts/build-agents.ts. Client-safe (no server imports). */
import { ROSTR_AGENTS } from "./agents.generated";
import type { RostrAgentDef } from "./types";

export { ROSTR_AGENTS };

/** Skills that have a no-tool review-draft agent folder. */
export const TEXT_WORKER_SKILLS: ReadonlySet<string> = new Set(
  ROSTR_AGENTS.filter((a) => a.manifest.allowedTools.length === 0).map((a) => a.manifest.skillName),
);

export function agentForSkill(skillId: string): RostrAgentDef | undefined {
  return ROSTR_AGENTS.find((a) => a.manifest.skillName === skillId);
}
