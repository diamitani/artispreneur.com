/**
 * Model router for Ask Artie chat (pure, no I/O — unit-tested).
 *
 * Job: decide WHICH pool answers a turn, so free users never burn the paid
 * Vercel AI Gateway key:
 *   1. The artist's own key (BYOK) — unlimited, their quota, cost $0 to us.
 *   2. The free pool — OpenRouter :free models only. Personal Google keys are not shared.
 *   3. The paid gateway — ONLY for paid tiers / credit-wallet runs.
 *
 * The scorer is Jev-style: small deterministic signals (length, document /
 * tool intent, history depth) pick a complexity band, and the band picks the
 * free model. A real Jev evaluation is optional and off by default
 * (JEV_ENABLED=true) — routing must cost nothing.
 */

export type RoutePool = "byok" | "free-pool" | "paid-gateway";
export type Complexity = "simple" | "standard" | "complex";

export interface RouteScore {
  complexity: Complexity;
  wantsDocument: boolean;
  wantsTools: boolean;
  reasons: string[];
}

const DOCUMENT_RE =
  /\b(epk|press kit|media kit|one[- ]sheet|bio|split sheet|contract|agreement|rollout|release plan|budget|checklist|press release|pitch (email|letter)|business plan|document|write (me|up)|draft|create|build|make)\b/i;
const TOOL_RE =
  /\b(find|search|look up|venues?|studios?|curators?|playlists?|contacts?|directory|near (me|in)|in [a-z]+ (city|state)?)\b/i;

/** Score one turn from cheap local signals only. */
export function scoreRequest(input: {
  lastUserText: string;
  messageCount: number;
  historyChars?: number;
}): RouteScore {
  const text = input.lastUserText ?? "";
  const reasons: string[] = [];
  let points = 0;

  const wantsDocument = DOCUMENT_RE.test(text);
  if (wantsDocument) {
    points += 2;
    reasons.push("document/deliverable intent");
  }
  const wantsTools = TOOL_RE.test(text);
  if (wantsTools) {
    points += 1;
    reasons.push("lookup/tool intent");
  }
  if (text.length > 600) {
    points += 1;
    reasons.push("long request");
  }
  if ((input.historyChars ?? 0) > 6000 || input.messageCount > 8) {
    points += 1;
    reasons.push("deep history");
  }

  const complexity: Complexity = points >= 3 ? "complex" : points >= 1 ? "standard" : "simple";
  return { complexity, wantsDocument, wantsTools, reasons };
}

/**
 * OpenRouter free-pool allowlist. The free path HARD-REJECTS any model id
 * that is not on this list and does not end in ":free" — a typo in env or
 * code must never turn into a paid OpenRouter call on the free plan.
 */
export const OPENROUTER_FREE_MODELS = [
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "nvidia/nemotron-3.5-lightning:free",
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
  "liquid/lfm-3-1.7b:free",
] as const;

export function isFreeModel(modelId: string): boolean {
  return modelId.endsWith(":free") && (OPENROUTER_FREE_MODELS as readonly string[]).includes(modelId);
}

/**
 * Ordered OpenRouter free candidates for a complexity band, best first.
 * ":free" pool models churn (deprecations) and rate-limit (429) often, so
 * callers that can probe should walk this list instead of trusting one id.
 */
export function openRouterFreeCandidatesFor(complexity: Complexity): string[] {
  const ultra = "nvidia/nemotron-3-ultra-550b-a55b:free";
  const lightning = "nvidia/nemotron-3.5-lightning:free";
  const gemmaA4b = "google/gemma-4-26b-a4b-it:free";
  // gemma-4-31b returns "Provider returned error" on the shared key
  // (production /api/chat, Dec 8). It stays on the allowlist as a tail
  // fallback, after models that have answered, and ahead of the 1.7B last resort.
  const gemmaBig = "google/gemma-4-31b-it:free";
  const lfm = "liquid/lfm-3-1.7b:free";
  switch (complexity) {
    case "complex":
      return [ultra, gemmaA4b, lightning, gemmaBig, lfm];
    case "standard":
      return [gemmaA4b, lightning, ultra, gemmaBig, lfm];
    default:
      // The 1.7B model ends tool turns with no text (QA rows 2 and 3, Dec 4); keep it as the last resort.
      return [lightning, gemmaA4b, ultra, gemmaBig, lfm];
  }
}

/** Pick the preferred OpenRouter free model for a complexity band. */
export function openRouterFreeModelFor(complexity: Complexity): string {
  return openRouterFreeCandidatesFor(complexity)[0];
}

/** No shared Gemini pool: owner key is personal-testing-only. */
export const GEMINI_FREE_MODELS: readonly string[] = [];

/**
 * Optional Jev hint. Default OFF (JEV_ENABLED unset) so routing is free and
 * deterministic. When enabled it only annotates the run log — the pool
 * decision above never depends on it.
 */
export function jevRoutingEnabled(): boolean {
  return process.env.JEV_ENABLED === "true";
}
