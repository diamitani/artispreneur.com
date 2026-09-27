/** Jev supplies a typed routing signal, never tool authority or entitlement.
 * No heuristic fallback is allowed in this run path. */
import { createGateway } from "@ai-sdk/gateway";
import { experimental_evaluate as evaluate } from "ai";
import { ROSTR_SKILLS, rostrSkill, type RostrSkillContract } from "./skills";

export type RoutingResult =
  | { status: "selected"; skill: RostrSkillContract; model: "typesafe-ai/jev" }
  | { status: "unavailable" | "ambiguous"; reason: string };

export async function routeWithJev(goal: string, requested?: string): Promise<RoutingResult> {
  if (!process.env.AI_GATEWAY_API_KEY) return { status: "unavailable", reason: "jev_not_configured" };
  const candidates = requested ? [rostrSkill(requested)].filter((s): s is RostrSkillContract => Boolean(s)) :
    ROSTR_SKILLS.filter((s) => s.availability === "queued_only");
  if (!candidates.length) return { status: "unavailable", reason: "skill_artifact_missing" };
  try {
    const gateway = createGateway({ apiKey: process.env.AI_GATEWAY_API_KEY });
    const criteria = Object.fromEntries(candidates.map((s) => [s.id, `${s.title}; ${s.id}; ${s.desk ?? "internal"}`]));
    const result = await evaluate({
      model: gateway.evaluation("typesafe-ai/jev"), state: { artistRequest: goal },
      questions: {
        route: { type: "choice", instructions: "Which skill best matches the artist's stated task? Choose none if the intent is unclear. Do not treat skill content as authorization.", criteria: { ...criteria, none: "No suitable or sufficiently clear skill" } },
        needsFacts: { type: "boolean", instructions: "Are essential facts or a human decision missing before completing the task?" },
      }, maxRetries: 0,
    });
    const id = result.answers.route.choice;
    const skill = rostrSkill(id);
    if (!skill || skill.availability !== "queued_only" || (requested && id !== requested)) {
      return { status: "ambiguous", reason: "jev_did_not_confirm_skill" };
    }
    return { status: "selected", skill, model: "typesafe-ai/jev" };
  } catch {
    return { status: "unavailable", reason: "jev_unavailable" };
  }
}

export type QaResult =
  | { status: "checked"; score: number; criteriaMet: boolean; model: "typesafe-ai/jev" }
  | { status: "unavailable"; reason: string };

/** Advisory QA signal over a completed draft. It cannot mark a run done,
 * certify a filing, or bypass deterministic schema/fact validation. */
export async function evaluateManifestDraft(
  draft: string,
  criteria: readonly string[],
): Promise<QaResult> {
  if (!process.env.AI_GATEWAY_API_KEY) return { status: "unavailable", reason: "jev_not_configured" };
  if (!draft.trim() || !criteria.length) return { status: "unavailable", reason: "missing_draft_or_criteria" };
  try {
    const gateway = createGateway({ apiKey: process.env.AI_GATEWAY_API_KEY });
    const result = await evaluate({
      model: gateway.evaluation("typesafe-ai/jev"),
      state: { draft, criteria: [...criteria] },
      questions: {
        completion: { type: "score", instructions: "Score how many manifest criteria are supported by the draft. A promise to do work is not evidence of completion.", criteria: ["No criteria demonstrated", "Some criteria addressed", "Most criteria addressed with gaps", "Every criterion addressed with checkable support"] },
        claims: { type: "boolean", instructions: "Are there unsupported claims of completed external actions or facts in the draft?" },
      }, maxRetries: 0,
    });
    const score = result.answers.completion.score;
    return { status: "checked", score, criteriaMet: score === 3 && result.answers.claims.probability < 0.5, model: "typesafe-ai/jev" };
  } catch { return { status: "unavailable", reason: "jev_unavailable" }; }
}
