/** Narrow, effect-free worker. Product skill files are task data, never
 * executable instructions or permission to use a tool or perform an action.
 * Eligible skills are exactly the agents/<slug>/ folders compiled into
 * agents.generated.ts — each a no-tool review-draft agent. */
import "server-only";
import { userModel, paidModel } from "@/lib/ai/provider";
import type { UserKey } from "@/lib/ai/user-key";
import { generateText } from "ai";
import type { Manifest } from "./types";
import type { RostrSkillContract } from "./skills";
import { agentForSkill, TEXT_WORKER_SKILLS } from "./agents";
import { HARD_RULES } from "./hard-rules";

export { TEXT_WORKER_SKILLS };
const MODEL = "openai/gpt-4o-mini";
/** The settle RPC rejects usage above the 10,000-token run reservation. */
export const RUN_TOKEN_RESERVATION = 10000;

export function textWorkerEligible(skill: RostrSkillContract, manifest: Manifest): boolean {
  return TEXT_WORKER_SKILLS.has(skill.id) && manifest.skillName === skill.id &&
    manifest.allowedTools.length === 0 && manifest.maxSteps <= 12;
}

/** A draft is not the promised Library document. The result is review-only. */
export async function generateReviewDraft(goal: string, manifest: Manifest, credential?: UserKey | null): Promise<{
  text: string; inputTokens: number; outputTokens: number; model: string;
}> {
  if (!credential && !process.env.AI_GATEWAY_API_KEY) throw new Error("model_not_configured");
  if (goal.length > 6000 || !goal.trim()) throw new Error("invalid_goal");
  const agent = manifest.skillName ? agentForSkill(manifest.skillName) : undefined;
  if (!agent) throw new Error("agent_not_found");
  const model = credential ? userModel(credential) : paidModel(MODEL);
  const result = await generateText({
    model,
    maxOutputTokens: 1800,
    system: [
      agent.instructions,
      agent.playbook,
      HARD_RULES,
      `Completion criteria: ${manifest.completionCriteria.join("; ")}`,
    ].join("\n\n"),
    prompt: goal,
  });
  const text = result.text.trim().slice(0, 12000);
  if (!text) throw new Error("empty_model_output");
  return { text, model: credential ? credential.provider + "/byok" : MODEL,
    inputTokens: Math.max(0, Math.round(result.usage?.inputTokens ?? RUN_TOKEN_RESERVATION)),
    outputTokens: Math.max(0, Math.round(result.usage?.outputTokens ?? 0)) };
}
