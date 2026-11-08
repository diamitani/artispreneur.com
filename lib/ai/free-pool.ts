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

/**
 * Probe the OpenRouter free pool and return the first candidate that actually
 * answers right now. Free-pool models deprecate without notice and rate-limit
 * (429) under shared load, so a static pick fails users hard; a tiny probe
 * per message is the honest price of a $0 path. Returns null when every
 * candidate is down (caller shows the honest "paused" message and refunds).
 */
export async function resolveFreePoolRoute(complexity: Complexity): Promise<FreePoolRoute | null> {
  const gKey = geminiFreeKey();
  if (gKey) {
    const modelId = GEMINI_FREE_MODELS[0];
    const route: FreePoolRoute = {
      provider: "gemini-free",
      modelId: `google/${modelId}`,
      model: createGoogleGenerativeAI({ apiKey: gKey })(modelId),
      supportsTools: true,
    };
    try {
      await generateText({
        model: route.model,
        prompt: "Reply with: ok",
        maxOutputTokens: 4,
        abortSignal: AbortSignal.timeout(20000),
      });
      return route;
    } catch {
      // Gemini free tier rate-limited or key dead: fall through to OpenRouter.
    }
  }
  const orKey = openRouterKey();
  if (!orKey) return null;
  for (const modelId of openRouterFreeCandidatesFor(complexity)) {
    if (!isFreeModel(modelId)) continue; // hard stop: never a paid model on the free path
    const route = openRouterRoute(orKey, modelId);
    try {
      await generateText({
        model: route.model,
        prompt: "Reply with: ok",
        maxOutputTokens: 4,
        abortSignal: AbortSignal.timeout(20000),
      });
      return route;
    } catch {
      // Dead or rate-limited candidate: try the next one.
    }
  }
  return null;
}

