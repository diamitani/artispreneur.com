import "server-only";
import { assertBuiltinModel, DEFAULT_GEMINI_MODEL } from "./gemini-policy";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createXai } from "@ai-sdk/xai";
import { createOpenAI } from "@ai-sdk/openai";
import { createGateway } from "@ai-sdk/gateway";
import type { UserKey } from "./user-key";
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434/v1";

export function createOllamaModel(modelName = "claude-coder") {
  const ollama = createOpenAI({
    baseURL: OLLAMA_BASE_URL,
    apiKey: "ollama",
  });
  return ollama(modelName);
}

/**
 * Default model per BYOK provider. Every one is overridable by env so a
 * retired or renamed model never needs a code change. Defaults chosen
 * 2026-10-23: free or lowest-cost model that still handles multi-step chat.
 *  - openrouter: "openrouter/free" routes across OpenRouter's free models.
 *  - groq: openai/gpt-oss-120b is on Groq's free tier (org-level limits).
 *  - ollama: gemma4:31b is an Ollama Cloud starter model; local Ollama is
 *    not reachable from hosted deployments, so this targets Ollama Cloud.
 */
export function userModelId(credential: UserKey): string {
  switch (credential.provider) {
    case "xai":
      return process.env.ARTISPRENEUR_XAI_MODEL ?? "grok-4.7";
    case "google":
      return process.env.ARTISPRENEUR_GOOGLE_MODEL ?? DEFAULT_GEMINI_MODEL;
    case "openai":
      return process.env.ARTISPRENEUR_OPENAI_MODEL ?? "gpt-4o-mini";
    case "openrouter":
      return process.env.ARTISPRENEUR_OPENROUTER_MODEL ?? "openrouter/free";
    case "groq":
      return process.env.ARTISPRENEUR_GROQ_MODEL ?? "openai/gpt-oss-120b";
    case "ollama":
      return process.env.ARTISPRENEUR_OLLAMA_MODEL ?? "gemma4:31b";
  }
}

export function userModel(credential: UserKey) {
  switch (credential.provider) {
    case "xai":
      return createXai({ apiKey: credential.key }).responses(userModelId(credential));
    case "google":
      return createGoogleGenerativeAI({ apiKey: credential.key })(userModelId(credential));
    case "openai":
      return createOpenAI({ apiKey: credential.key })(userModelId(credential));
    case "openrouter":
      return createOpenAI({ apiKey: credential.key, baseURL: "https://openrouter.ai/api/v1" }).chat(userModelId(credential));
    case "groq":
      return createOpenAI({ apiKey: credential.key, baseURL: "https://api.groq.com/openai/v1" }).chat(userModelId(credential));
    case "ollama":
      return createOpenAI({ apiKey: credential.key, baseURL: "https://ollama.com/v1" }).chat(userModelId(credential));
  }
}

/**
 * Site-provided model. The Vercel AI Gateway is being retired: with no
 * gateway key set, requests route through OpenRouter instead. Site-funded
 * routing always uses the free router (ARTISPRENEUR_SITE_MODEL, default
 * "openrouter/free") since the shared pool is free-only; artists wanting a
 * specific paid model add their own key (BYOK), which bypasses this helper.
 * The historical name "paidModel" is kept so call sites and tests are stable.
 */
export function paidModel(model: string) {
  const provider = process.env.AI_PROVIDER?.toLowerCase().trim();
  const key = process.env.AI_GATEWAY_API_KEY;
  if (provider === "ollama") {
    const localModelName = process.env.OLLAMA_MODEL?.trim() || "claude-coder";
    return createOllamaModel(localModelName);
  }
  if (key) return createGateway({ apiKey: key })(assertBuiltinModel(model));
  const openrouterKey = process.env.OPENROUTER_API_KEY;
  if (!openrouterKey) throw new Error("model_not_configured");
  const siteModel = process.env.ARTISPRENEUR_SITE_MODEL?.trim() || "openrouter/free";
  return createOpenAI({ apiKey: openrouterKey, baseURL: "https://openrouter.ai/api/v1" }).chat(siteModel);
}
/** Never echo SDK error messages/response bodies: they can contain key-bearing URLs. */
export function providerError(error: unknown): { status: number; message: string } {
  const status = error && typeof error === "object" && "statusCode" in error
    ? Number(error.statusCode) : 0;
  if (status === 429) return { status: 429, message: "Your AI provider's quota or rate limit was reached. Wait and retry, or check your provider dashboard. We did not switch to Artispreneur credits." };
  if (status === 401 || status === 403) return { status: 422, message: "Your AI provider rejected this key or its permissions. Replace the key in Settings. We did not switch to Artispreneur credits." };
  return { status: 502, message: "Your AI provider could not complete the request. Check your key, model access and region, then retry. We did not switch to Artispreneur credits." };
}
