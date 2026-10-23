/**
 * Model router for Ask Artie chat (pure, no I/O — unit-tested).
 *
 * Job: decide WHICH pool answers a turn, so free users never burn the paid
 * Vercel AI Gateway key:
 *   1. The artist's own key (BYOK) — unlimited, their quota, cost $0 to us.
 *   2. The free pool — Gemini free tier, then OpenRouter :free models only.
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
  "deepseek/deepseek-chat-v3.1:free",
  "meta-llama/llama-3.3-70b-instruct:free",
  "qwen/qwen3-235b-a22b:free",
  "google/gemma-3-27b-it:free",
] as const;

export function isFreeModel(modelId: string): boolean {
  return modelId.endsWith(":free") && (OPENROUTER_FREE_MODELS as readonly string[]).includes(modelId);
}

/** Pick the OpenRouter free model for a complexity band. */
export function openRouterFreeModelFor(complexity: Complexity): string {
  switch (complexity) {
    case "complex":
      return "qwen/qwen3-235b-a22b:free";
    case "standard":
      return "meta-llama/llama-3.3-70b-instruct:free";
    default:
      return "google/gemma-3-27b-it:free";
  }
}

/** Gemini free-pool models, best first. */
export const GEMINI_FREE_MODELS = ["gemini-2.5-flash", "gemini-2.0-flash"] as const;

/**
 * Optional Jev hint. Default OFF (JEV_ENABLED unset) so routing is free and
 * deterministic. When enabled it only annotates the run log — the pool
 * decision above never depends on it.
 */
export function jevRoutingEnabled(): boolean {
  return process.env.JEV_ENABLED === "true";
}
