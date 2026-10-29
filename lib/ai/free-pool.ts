import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";

/**
 * Free pool: provider accounts Artispreneur operates on free tiers so that
 * free-plan chat does not bill the paid Vercel AI Gateway.
 *
 * Hard truths baked into this design (see docs/free-chat-and-growth/AUDIT):
 *  - Free-tier limits are account/org-level and shared by ALL users. A pool
 *    key does NOT guarantee every user 20 messages on a busy day; the
 *    per-user 20/day message counter caps demand, and provider 429s mark
 *    the pool busy. The honest fallback is the "free pool is busy" card,
 *    never a silent switch to the paid gateway.
 *  - Order matters: Groq first (free tier, org-level ~1,000 requests/day on
 *    openai/gpt-oss-120b per Groq docs 2026-10-23), then a Gemini free-tier
 *    project key (per-project daily budget shown in AI Studio).
 *
 * No retry storm: one attempt per configured provider per turn, in order.
 */

function groqPool() {
  const key = process.env.FREE_POOL_GROQ_API_KEY;
  if (!key) return null;
  const modelId = process.env.FREE_POOL_GROQ_MODEL ?? "openai/gpt-oss-120b";
  return {
    provider: "groq" as const,
    modelId,
    model: createOpenAI({ apiKey: key, baseURL: "https://api.groq.com/openai/v1" }).chat(modelId),
  };
}

/**
 * Gemini leg fails CLOSED. Google's Gemini API Additional Terms
 * (https://ai.google.dev/gemini-api/terms, verified 2026-10-23) make the
 * unpaid quota unusable for a shared pool unless all of these hold:
 *  - the operator explicitly accepted the terms for this deployment
 *    (FREE_POOL_GOOGLE_TERMS_ACK=accepted),
 *  - the in-product data-use disclosure is live
 *    (NEXT_PUBLIC_FREE_POOL_NOTICE=1 - it carries the 18+ / provider-terms
 *    notice under the free allowance meter),
 *  - the request is NOT from the EEA, Switzerland or the UK, where unpaid
 *    quota may not serve API-client users at all. Region comes from
 *    Vercel's x-vercel-ip-country header; when it is unknown (local dev,
 *    other hosts) the leg stays off. No operator memory required: unset any
 *    of these and the pool simply runs Groq-only.
 */
const EEA_UK_CH = new Set([
  "AT","BE","BG","HR","CY","CZ","DK","EE","FI","FR","DE","GR","HU","IS","IE",
  "IT","LV","LI","LT","LU","MT","NL","NO","PL","PT","RO","SK","SI","ES","SE",
  "GB","CH",
]);

export type PoolRegion = { country: string | null };

/**
 * HARD DISABLE: end-user eligibility controls are not implemented.
 * Google's terms require API-client users to be 18+. The in-product notice
 * is DISCLOSURE only - it neither verifies nor attests age - and the
 * server-side terms ACK is an operator act, not an end-user consent or age
 * check. Until a real eligibility control ships (e.g. an 18+ attestation
 * captured per user and enforced server-side on every pooled request),
 * this stays false and the Gemini leg can never construct, regardless of
 * env flags or region. Flip only in the same change that ships the control.
 */
const GOOGLE_LEG_ELIGIBILITY_CONTROLS_LIVE = false;

export function googleLegAllowed(region: PoolRegion): { ok: boolean; reason: string } {
  if (!GOOGLE_LEG_ELIGIBILITY_CONTROLS_LIVE) return { ok: false, reason: "eligibility_controls_not_implemented" };
  if (!process.env.FREE_POOL_GOOGLE_API_KEY) return { ok: false, reason: "no_key" };
  if (process.env.FREE_POOL_GOOGLE_TERMS_ACK !== "accepted") return { ok: false, reason: "terms_not_acknowledged" };
  if (process.env.NEXT_PUBLIC_FREE_POOL_NOTICE !== "1") return { ok: false, reason: "disclosure_not_live" };
  if (!region.country) return { ok: false, reason: "region_unknown" };
  if (EEA_UK_CH.has(region.country.toUpperCase())) return { ok: false, reason: "region_requires_paid_tier" };
  return { ok: true, reason: "ok" };
}

function googlePool(region: PoolRegion) {
  const gate = googleLegAllowed(region);
  if (!gate.ok) {
    if (process.env.FREE_POOL_GOOGLE_API_KEY && gate.reason !== "no_key") {
      console.warn(`[free-pool] Gemini leg disabled: ${gate.reason}`);
    }
    return null;
  }
  const key = process.env.FREE_POOL_GOOGLE_API_KEY!;
  const modelId = process.env.FREE_POOL_GOOGLE_MODEL ?? "gemini-2.5-flash-lite";
  return {
    provider: "google" as const,
    modelId,
    model: createGoogleGenerativeAI({ apiKey: key })(modelId),
  };
}

export type FreePoolModel = NonNullable<ReturnType<typeof groqPool>> | NonNullable<ReturnType<typeof googlePool>>;

/** Configured pool providers, in preference order. Empty when unconfigured.
 *  Region gates the Gemini leg per-request (EEA/UK/CH or unknown -> Groq only). */
export function freePoolProviders(region: PoolRegion = { country: null }): FreePoolModel[] {
  return [groqPool(), googlePool(region)].filter((p): p is FreePoolModel => p !== null);
}

export function freePoolConfigured(region: PoolRegion = { country: null }): boolean {
  return freePoolProviders(region).length > 0;
}

/**
 * Which path serves free-plan chat when the artist has no own key.
 *  - "pool" (default when configured): free-pool providers, cost-free tools.
 *  - "gateway": previous behavior (paid gateway, full tools, token backstop).
 * Set ARTISPRENEUR_FREE_CHAT_PATH=gateway to force the gateway path even with
 * a pool configured (e.g. while watching pool saturation).
 */
export function freeChatPath(): "pool" | "gateway" {
  if (process.env.ARTISPRENEUR_FREE_CHAT_PATH === "gateway") return "gateway";
  return freePoolConfigured() ? "pool" : "gateway";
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
    return {
      provider: "gemini-free",
      modelId: `google/${modelId}`,
      model: createGoogleGenerativeAI({ apiKey: gKey })(modelId),
      supportsTools: true,
    };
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
