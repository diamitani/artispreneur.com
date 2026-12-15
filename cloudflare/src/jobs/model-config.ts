/**
 * Model gateway for background jobs, derived from the same Worker settings the
 * ticketed draft runs use (src/core/model.ts), so there is one gateway
 * configuration: MODEL_PROVIDER=vercel → Vercel AI Gateway (AI_GATEWAY_API_KEY),
 * MODEL_PROVIDER=ollama → your own OpenAI-compatible endpoint (MODEL_BASE_URL + MODEL_API_KEY),
 * anything else → Cloudflare AI Gateway's OpenAI-compatible /compat endpoint.
 */
import { VERCEL_AI_GATEWAY_URL, houseEndpoint, houseExtraBody, mainExtraBody, modelConfigured, modelProvider, type ModelEnv } from "../core/model";
import type { ModelConfig } from "./model";

export function jobModelConfig(env: ModelEnv, fetchImpl?: typeof fetch): ModelConfig | null {
  const extraBody = mainExtraBody(env);
  const extra = extraBody ? { extraBody } : {};
  if (modelProvider(env) === "vercel") {
    if (!env.AI_GATEWAY_API_KEY) return null;
    return { baseUrl: (env.MODEL_BASE_URL || VERCEL_AI_GATEWAY_URL).replace(/\/+$/, ""), apiKey: env.AI_GATEWAY_API_KEY, fetchImpl, ...extra };
  }
  if (modelProvider(env) === "ollama") {
    if (!modelConfigured(env)) return null;
    return { baseUrl: env.MODEL_BASE_URL!.trim().replace(/\/+$/, ""), apiKey: env.MODEL_API_KEY!, fetchImpl, ...extra };
  }
  if (!env.CF_AIG_TOKEN || !env.CF_ACCOUNT_ID || !env.AI_GATEWAY_ID) return null;
  const host = (env.AI_GATEWAY_BASE_URL || "https://gateway.ai.cloudflare.com").replace(/\/+$/, "");
  return {
    baseUrl: `${host}/v1/${env.CF_ACCOUNT_ID}/${env.AI_GATEWAY_ID}/compat`,
    apiKey: env.CF_AIG_TOKEN,
    headers: { "cf-aig-authorization": `Bearer ${env.CF_AIG_TOKEN}`, "cf-aig-skip-cache": "true" },
    fetchImpl,
  };
}

/** The "house" pool (see houseEndpoint), for jobs whose run asks for pool "house". */
export function houseJobModelConfig(env: ModelEnv, fetchImpl?: typeof fetch): ModelConfig | null {
  const ep = houseEndpoint(env);
  const extraBody = houseExtraBody(env);
  return ep ? { ...ep, fetchImpl, ...(extraBody ? { extraBody } : {}) } : null;
}
