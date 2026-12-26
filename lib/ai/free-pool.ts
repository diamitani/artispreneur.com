/** Shared free pool. Signed-in turns that carry the full agent prompt start on
 * the $0 NVIDIA model on the AI Gateway (GATEWAY_FREE_MODEL): Groq's free tier
 * allows 8,000 tokens a minute and rejects them. Then the configured Groq starter pilot
 * (FREE_POOL_GROQ_API_KEY) first, then OpenRouter allowlisted :free models.
 * Google AI Studio keys belong to personal testing/BYOK, never the user pool.
 * No paid gateway fallback. Missing/free-provider quota fails closed.
 */
import "server-only";
import { createOpenAI } from "@ai-sdk/openai";
import { createGateway, generateText, type LanguageModel } from "ai";
import {
  isFreeModel,
  openRouterFreeCandidatesFor,
  openRouterFreeModelFor,
  type Complexity,
} from "@/lib/model-router";

export interface FreePoolRoute {
  provider: "gemini-free" | "openrouter-free" | "groq-free" | "gateway-free";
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

/** Site Groq starter pilot key for the shared pool (never an artist BYOK key). */
export function groqPoolKey(): string | null {
  return process.env.FREE_POOL_GROQ_API_KEY || null;
}

export function groqPoolModel(): string {
  return process.env.FREE_POOL_GROQ_MODEL || "openai/gpt-oss-120b";
}

function groqRoute(key: string): FreePoolRoute {
  const groq = createOpenAI({
    name: "groq",
    baseURL: "https://api.groq.com/openai/v1",
    apiKey: key,
  });
  const modelId = groqPoolModel();
  return {
    provider: "groq-free",
    modelId: `groq/${modelId}`,
    model: groq.chat(modelId),
    supportsTools: true,
  };
}

/** The one gateway model the free path may call. Listed at $0 input and output;
 * never make this configurable, so a free turn cannot reach a paid model. */
export const GATEWAY_FREE_MODEL = "nvidia/nemotron-3.5-lightning-free";

export function gatewayFreeRoute(): FreePoolRoute | null {
  const key = process.env.AI_GATEWAY_API_KEY;
  if (!key || process.env.FREE_POOL_GATEWAY_FREE === "off") return null;
  return {
    provider: "gateway-free",
    modelId: GATEWAY_FREE_MODEL,
    model: createGateway({ apiKey: key })(GATEWAY_FREE_MODEL),
    supportsTools: true,
  };
}

export function freePoolConfigured(): boolean {
  return Boolean(groqPoolKey() || openRouterKey());
}

/** Resolve the free-pool model for one turn, or null when the pool is empty. */
export function getFreePoolRoute(complexity: Complexity): FreePoolRoute | null {
  const groqKey = groqPoolKey();
  if (groqKey) return groqRoute(groqKey);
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
const routeCache = new Map<Complexity, { route: FreePoolRoute; expires: number; gKey: string | null; orKey: string | null; groqKey: string | null }>();
const inFlight = new Map<Complexity, Promise<FreePoolRoute | null>>();
export function invalidateFreePoolRoute(modelId: string) {
  routeCache.forEach((entry, key) => { if (entry.route.modelId === modelId) routeCache.delete(key); });
}
export async function resolveFreePoolRoute(complexity: Complexity): Promise<FreePoolRoute | null> {
  const gKey = geminiFreeKey(), orKey = openRouterKey(), groqKey = groqPoolKey();
  const cached = routeCache.get(complexity);
  if (cached && cached.expires > Date.now() && cached.gKey === gKey && cached.orKey === orKey && cached.groqKey === groqKey) return cached.route;
  const running = inFlight.get(complexity);
  if (running) return running;
  const pending = probeFreePoolRoute(complexity).then(route => {
    if (route) routeCache.set(complexity, { route, expires: Date.now() + 60000, gKey, orKey, groqKey });
    return route;
  }).finally(() => inFlight.delete(complexity));
  inFlight.set(complexity, pending);
  return pending;
}

/**
 * Ordered free-pool routes for one turn: the probed primary route first,
 * followed by up to `maxCandidates - 1` distinct allowlisted `:free` fallbacks
 * so a mid-request provider failure can fail over immediately.
 * Never returns a paid model: Groq pilot model or OPENROUTER_FREE_MODELS only.
 */
export async function resolveFreePoolCandidates(
  complexity: Complexity,
  maxCandidates = 2,
): Promise<FreePoolRoute[]> {
  if (maxCandidates <= 0) return [];
  const primary = await resolveFreePoolRoute(complexity);
  if (!primary) return [];
  const routes: FreePoolRoute[] = [primary];
  if (maxCandidates === 1) return routes;
  const groqKey = groqPoolKey();
  if (groqKey && primary.provider !== "groq-free") routes.push(groqRoute(groqKey));
  const orKey = openRouterKey();
  if (!orKey) return routes.slice(0, maxCandidates);
  for (const modelId of openRouterFreeCandidatesFor(complexity)) {
    if (routes.length >= maxCandidates) break;
    if (!isFreeModel(modelId)) continue;
    const fullId = `openrouter/${modelId}`;
    if (routes.some((r) => r.modelId === fullId)) continue;
    routes.push(openRouterRoute(orKey, modelId));
  }
  return routes;
}

/** About 3,000 tokens of prompt. Past this, tool definitions and the reply push a
 * request over the 8,000 tokens a minute that Groq's free tier allows. */
const GROQ_MAX_PROMPT_CHARS = 12_000;

/** Drop routes that are certain to reject a request this size. Never adds a
 * provider, and keeps Groq when it is the only route there is. */
export function fitFreeCandidates(routes: FreePoolRoute[], promptChars: number): FreePoolRoute[] {
  if (promptChars <= GROQ_MAX_PROMPT_CHARS) return routes;
  const fits = routes.filter((r) => r.provider !== "groq-free");
  return fits.length > 0 ? fits : routes;
}

/** Bounded availability probes, never a paid fallback. */
async function probeFreePoolRoute(complexity: Complexity): Promise<FreePoolRoute | null> {
  const groqKey = groqPoolKey();
  if (groqKey) {
    const route = groqRoute(groqKey);
    try {
      await generateText({
        model: route.model,
        prompt: "Reply with: ok",
        maxOutputTokens: 4,
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(8_000),
      });
      return route;
    } catch { /* Fall through to OpenRouter free models. */ }
  }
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
