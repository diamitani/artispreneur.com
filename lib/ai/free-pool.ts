/**
 * The free pool: models that cost Artispreneur $0 per message.
 *
 * Order (server keys, all optional — the pool is simply smaller without one):
 *   1. Gemini via a Google AI Studio key (GOOGLE_GENERATIVE_AI_API_KEY or
 *      GEMINI_API_KEY). AI Studio's free tier serves gemini-2.5-flash at no
 *      charge within its rate limits.
 *   2. OpenRouter :free models via OPENROUTER_API_KEY. Only allowlisted
 *      ":free" model ids are ever requested (lib/model-router.ts).
 *
 * There is deliberately NO fallback to the paid Vercel AI Gateway here.
 * When the pool is empty the caller says so honestly and points the artist
 * at BYOK (/free-ai-key) or a paid plan — it never silently spends.
 */
import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText, type LanguageModel } from "ai";
import {
  GEMINI_FREE_MODELS,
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

export function geminiFreeKey(): string | null {
  return process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY || null;
}

export function openRouterKey(): string | null {
  return process.env.OPENROUTER_API_KEY || null;
}

export function freePoolConfigured(): boolean {
  return Boolean(geminiFreeKey() || openRouterKey());
}

/** Resolve the free-pool model for one turn, or null when the pool is empty. */
export function getFreePoolRoute(complexity: Complexity): FreePoolRoute | null {
  const gKey = geminiFreeKey();
  if (gKey) {
    const modelId = GEMINI_FREE_MODELS[0];
    return {
      provider: "gemini-free",
      modelId: `google/${modelId}`,
      model: createGoogleGenerativeAI({ apiKey: gKey })(modelId),
      supportsTools: true,
    };
  }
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

/** Bounded availability probes, never a paid fallback. */
async function probeFreePoolRoute(complexity: Complexity): Promise<FreePoolRoute | null> {
  const gKey = geminiFreeKey();
  if (gKey) {
    const modelId = GEMINI_FREE_MODELS[0];
    const route: FreePoolRoute = { provider: "gemini-free", modelId: `google/${modelId}`, model: createGoogleGenerativeAI({ apiKey: gKey })(modelId), supportsTools: true };
    try {
      await generateText({ model: route.model, prompt: "Reply with: ok", maxOutputTokens: 4, maxRetries: 0, abortSignal: AbortSignal.timeout(8000) });
      return route;
    } catch { /* Probe failed; try another zero-cost provider. */ }
  }
  const orKey = openRouterKey();
  if (!orKey) return null;
  for (const modelId of openRouterFreeCandidatesFor(complexity)) {
    if (!isFreeModel(modelId)) continue;
    const route = openRouterRoute(orKey, modelId);
    try {
      await generateText({ model: route.model, prompt: "Reply with: ok", maxOutputTokens: 4, maxRetries: 0, abortSignal: AbortSignal.timeout(8000) });
      return route;
    } catch { /* Next allowlisted free model; no hidden paid fallback. */ }
  }
  return null;
}
