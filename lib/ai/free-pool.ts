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

function googlePool() {
  const key = process.env.FREE_POOL_GOOGLE_API_KEY;
  if (!key) return null;
  const modelId = process.env.FREE_POOL_GOOGLE_MODEL ?? "gemini-2.5-flash-lite";
  return {
    provider: "google" as const,
    modelId,
    model: createGoogleGenerativeAI({ apiKey: key })(modelId),
  };
}

export type FreePoolModel = NonNullable<ReturnType<typeof groqPool>> | NonNullable<ReturnType<typeof googlePool>>;

/** Configured pool providers, in preference order. Empty when unconfigured. */
export function freePoolProviders(): FreePoolModel[] {
  return [groqPool(), googlePool()].filter((p): p is FreePoolModel => p !== null);
}

export function freePoolConfigured(): boolean {
  return Boolean(process.env.FREE_POOL_GROQ_API_KEY || process.env.FREE_POOL_GOOGLE_API_KEY);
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
}
