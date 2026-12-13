/** Shared free pool: OpenRouter allowlisted :free models only.
 * Google AI Studio keys belong to personal testing/BYOK, never the user pool.
 * No paid gateway fallback. Missing/free-provider quota fails closed.
 */
import "server-only";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText, type LanguageModel } from "ai";
import {
  isFreeModel,
  openRouterFreeCandidatesFor,
  openRouterFreeModelFor,
  type Complexity,
} from "@/lib/model-router";

export interface FreePoolRoute {
  provider: "gemini-free" | "openrouter-free";
  modelId: string;
  model: LanguageModel;
  /** Gemini and the allowlisted OpenRouter models accept tool calls via the SDK. */
  supportsTools: boolean;
}

/** Personal Gemini keys are deliberately unavailable to shared user routing. */
export function geminiFreeKey(): null { return null; }

export function openRouterKey(): string | null {
  return process.env.OPENROUTER_API_KEY || null;
}

export function freePoolConfigured(): boolean {
  return Boolean(openRouterKey());
}

/** Resolve the free-pool model for one turn, or null when the pool is empty. */
export function getFreePoolRoute(complexity: Complexity): FreePoolRoute | null {
  const orKey = openRouterKey();
  if (orKey) {
    const modelId = openRouterFreeModelFor(complexity);
    if (!isFreeModel(modelId)) return null; // hard stop: never a paid model on the free path
    const openrouter = createOpenAI({
      name: "openrouter",
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: orKey,
    });
    return {
      provider: "openrouter-free",
      modelId: `openrouter/${modelId}`,
      model: openrouter.chat(modelId),
      supportsTools: true,
    };
  }
  return null;
}

function openRouterRoute(orKey: string, modelId: string): FreePoolRoute {
  const openrouter = createOpenAI({
    name: "openrouter",
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: orKey,
  });
  return {
    provider: "openrouter-free",
    modelId: `openrouter/${modelId}`,
    model: openrouter.chat(modelId),
    supportsTools: true,
  };
}

// Cache only provider availability, never artist prompts or outputs. Key rotation
// invalidates the entry. One short probe is shared by concurrent requests.
const routeCache = new Map<Complexity, { route: FreePoolRoute; expires: number; gKey: string | null; orKey: string | null }>();
const inFlight = new Map<Complexity, Promise<FreePoolRoute | null>>();
export function invalidateFreePoolRoute(modelId: string) {
  routeCache.forEach((entry, key) => { if (entry.route.modelId === modelId) routeCache.delete(key); });
}
export async function resolveFreePoolRoute(complexity: Complexity): Promise<FreePoolRoute | null> {
  const gKey = geminiFreeKey(), orKey = openRouterKey();
  const cached = routeCache.get(complexity);
  if (cached && cached.expires > Date.now() && cached.gKey === gKey && cached.orKey === orKey) return cached.route;
  const running = inFlight.get(complexity);
  if (running) return running;
  const pending = probeFreePoolRoute(complexity).then(route => {
    if (route) routeCache.set(complexity, { route, expires: Date.now() + 60000, gKey, orKey });
    return route;
  }).finally(() => inFlight.delete(complexity));
  inFlight.set(complexity, pending);
  return pending;
}

/**
 * Ordered free-pool routes for one turn: the probed primary route first,
 * followed by up to `maxCandidates - 1` distinct allowlisted `:free` fallbacks
 * so a mid-request provider failure can fail over immediately.
 * Never returns any model outside `OPENROUTER_FREE_MODELS`.
 */
export async function resolveFreePoolCandidates(
  complexity: Complexity,
  maxCandidates = 2,
): Promise<FreePoolRoute[]> {
  if (maxCandidates <= 0) return [];
  const primary = await resolveFreePoolRoute(complexity);
  if (!primary) return [];
  const routes: FreePoolRoute[] = [primary];
  const orKey = openRouterKey();
  if (!orKey || maxCandidates === 1) return routes;
  for (const modelId of openRouterFreeCandidatesFor(complexity)) {
    if (routes.length >= maxCandidates) break;
    if (!isFreeModel(modelId)) continue;
    const fullId = `openrouter/${modelId}`;
    if (routes.some((r) => r.modelId === fullId)) continue;
    routes.push(openRouterRoute(orKey, modelId));
  }
  return routes;
}

/** Bounded availability probes, never a paid fallback. */
async function probeFreePoolRoute(complexity: Complexity): Promise<FreePoolRoute | null> {
  const orKey = openRouterKey();
  if (!orKey) return null;
  // Two probes, not the whole allowlist. A cold walk of five 8s failures
  // used up the Hobby 60s kill before the chat stream started.
  const deadline = Date.now() + 16_000;
  for (const modelId of openRouterFreeCandidatesFor(complexity)) {
    const left = deadline - Date.now();
    if (left < 1_000) break;
    if (!isFreeModel(modelId)) continue;
    const route = openRouterRoute(orKey, modelId);
    try {
      await generateText({
        model: route.model,
        prompt: "Reply with: ok",
        maxOutputTokens: 4,
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(Math.min(8_000, left)),
      });
      return route;
    } catch { /* Next allowlisted free model; no hidden paid fallback. */ }
  }
  return null;
}
