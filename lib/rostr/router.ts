/**
 * Jev & One Must Act Core Backend Router
 * 
 * Implements 0 -> 1 -> 2-99 -> 100 tightening and typed Jev routing.
 */

import { createGateway } from "@ai-sdk/gateway";
import { experimental_evaluate as evaluate } from "ai";
import { ManifestSchema, type Manifest, type ReadinessAudit } from "./types";

/**
 * Audit current project state against One Must Act Law of the Whole (W = 1.00)
 */
export function auditReadiness(state: {
  hasAuth: boolean;
  hasDb: boolean;
  hasApiKeys: boolean;
  hasCoreJob: boolean;
  placeholdersPresent: boolean;
}): ReadinessAudit {
  const missing: string[] = [];
  const blockers: string[] = [];

  if (!state.hasApiKeys) blockers.push("Missing AI Gateway or Provider API Keys");
  if (!state.hasAuth) missing.push("Auth / Session identity not configured");
  if (!state.hasDb) missing.push("Persistent state storage not configured");
  if (!state.hasCoreJob) blockers.push("Core job / foundational loop not implemented");
  if (state.placeholdersPresent) blockers.push("Placeholder text or mock data detected (W < 1.00)");

  const isWhole = blockers.length === 0 && !state.placeholdersPresent;
  const score = isWhole ? (missing.length === 0 ? 100 : 75) : 25;

  return {
    score,
    foundationWhole: isWhole,
    missingPrerequisites: missing,
    blockers,
    recommendedMultipliers: isWhole ? ["durable-workflows", "mcp-connectors", "code-sandbox"] : [],
  };
}

/**
 * Route user goal using Jev Typed Evaluator
 */
export async function routeWithJev(
  goal: string,
  availableSkills: Array<{ id: string; name: string; description: string }>
) {
  if (!process.env.AI_GATEWAY_API_KEY) {
    return { status: "fallback", selectedSkill: availableSkills[0]?.id ?? "default" };
  }

  const gateway = createGateway({ apiKey: process.env.AI_GATEWAY_API_KEY });
  const criteria = Object.fromEntries(
    availableSkills.map((s) => [s.id, `${s.name}: ${s.description}`])
  );

  try {
    const result = await evaluate({
      model: gateway.evaluation("typesafe-ai/jev"),
      state: { request: goal },
      questions: {
        route: {
          type: "choice",
          instructions:
            "Select the single skill that precisely executes the user's foundation goal. Choose none if ambiguous.",
          criteria: { ...criteria, none: "No skill matches" },
        },
        needsClarification: {
          type: "boolean",
          instructions: "Is essential information missing before a whole execution can occur?",
        },
      },
      maxRetries: 0,
    });

    return {
      status: "selected",
      selectedSkill: result.answers.route.choice,
      needsClarification: result.answers.needsClarification.probability > 0.5,
    };
  } catch (error) {
    return { status: "error", error: (error as Error).message };
  }
}
