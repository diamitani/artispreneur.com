/**
 * Model gateway for background jobs, derived from the same Worker settings the
 * ticketed draft runs use (src/core/model.ts), so there is one gateway
 * configuration: MODEL_PROVIDER=vercel → Vercel AI Gateway (AI_GATEWAY_API_KEY),
 * anything else → Cloudflare AI Gateway's OpenAI-compatible /compat endpoint.
 */
import { VERCEL_AI_GATEWAY_URL, modelProvider, type ModelEnv } from "../core/model";
import type { ModelConfig } from "./model";

export function jobModelConfig(env: ModelEnv, fetchImpl?: typeof fetch): ModelConfig | null {
  if (modelProvider(env) === "vercel") {
    if (!env.AI_GATEWAY_API_KEY) return null;
    return { baseUrl: (env.MODEL_BASE_URL || VERCEL_AI_GATEWAY_URL).replace(/\/+$/, ""), apiKey: env.AI_GATEWAY_API_KEY, fetchImpl };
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
