import type { ModelClient, ModelRequest, ModelResult } from "./types";

export class ModelError extends Error {
  constructor(public code: "model_http_error" | "model_timeout" | "model_bad_response", public status?: number) {
    super(code);
  }
}

export interface GatewayConfig {
  accountId: string;
  gatewayId: string;
  token: string;
  /** Override for local tests. Defaults to Cloudflare's gateway host. */
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

/** Shared OpenAI-compatible chat call: one system + one user message, safe error codes only. */
function createOpenAICompatClient(opts: {
  url: string;
  headers: (req: ModelRequest) => Record<string, string>;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  /** Extra request fields, e.g. the gateway's { reasoning: { enabled: false } }. */
  extraBody?: Record<string, unknown>;
}): ModelClient {
  const doFetch = opts.fetchImpl ?? fetch;
  return async (req: ModelRequest): Promise<ModelResult> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 55_000);
    try {
      const res = await doFetch(opts.url, {
        method: "POST",
        signal: controller.signal,
        headers: { "content-type": "application/json", ...opts.headers(req) },
        body: JSON.stringify({
          ...(opts.extraBody ?? {}),
          model: req.model,
          max_tokens: 4096,
          messages: [
            { role: "system", content: req.system },
            { role: "user", content: req.user },
          ],
        }),
      });
      if (!res.ok) throw new ModelError("model_http_error", res.status);
      const json = (await res.json()) as {
        choices?: { message?: { content?: unknown } }[];
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      const text = json.choices?.[0]?.message?.content;
      if (typeof text !== "string" || !text.trim()) throw new ModelError("model_bad_response");
      return { text, promptTokens: json.usage?.prompt_tokens, completionTokens: json.usage?.completion_tokens };
    } catch (err) {
      if (err instanceof ModelError) throw err;
      if (err instanceof Error && err.name === "AbortError") throw new ModelError("model_timeout");
      throw new ModelError("model_http_error");
    } finally {
      clearTimeout(timer);
    }
  };
}

/**
 * Calls a model through Cloudflare AI Gateway's OpenAI-compatible endpoint.
 * Model ids use "{provider}/{model}" (e.g. "openai/gpt-4.1-mini").
 * Only non-identifying metadata is attached to the request (agent, skill,
 * run id): the gateway dashboard can group cost by agent without ever seeing
 * artist data. Responses are never cached (artist-specific).
 */
export function createGatewayClient(cfg: GatewayConfig): ModelClient {
  const base = (cfg.baseUrl ?? "https://gateway.ai.cloudflare.com").replace(/\/$/, "");
  return createOpenAICompatClient({
    url: `${base}/v1/${cfg.accountId}/${cfg.gatewayId}/compat/chat/completions`,
    timeoutMs: cfg.timeoutMs,
    fetchImpl: cfg.fetchImpl,
    headers: (req) => ({
      "cf-aig-authorization": `Bearer ${cfg.token}`,
      "cf-aig-metadata": JSON.stringify(req.metadata),
      "cf-aig-skip-cache": "true",
    }),
  });
}

export const VERCEL_AI_GATEWAY_URL = "https://ai-gateway.vercel.sh/v1";

export interface VercelGatewayConfig {
  apiKey: string;
  /** OpenAI-compatible base, default https://ai-gateway.vercel.sh/v1. */
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  extraBody?: Record<string, unknown>;
}

/**
 * Calls a model through Vercel AI Gateway's OpenAI-compatible endpoint (the
 * same gateway, model ids and BYOK credentials the Artispreneur site uses).
 * No artist data or metadata headers are sent beyond the prompt itself.
 */
export function createVercelGatewayClient(cfg: VercelGatewayConfig): ModelClient {
  const base = (cfg.baseUrl || VERCEL_AI_GATEWAY_URL).replace(/\/+$/, "");
  return createOpenAICompatClient({
    url: `${base}/chat/completions`,
    timeoutMs: cfg.timeoutMs,
    fetchImpl: cfg.fetchImpl,
    headers: () => ({ authorization: `Bearer ${cfg.apiKey}` }),
    ...(cfg.extraBody ? { extraBody: cfg.extraBody } : {}),
  });
}

export type ModelProvider = "vercel" | "cloudflare" | "ollama";

export interface ModelEnv {
  MODEL_PROVIDER?: string;
  MODEL_BASE_URL?: string;
  /** Bearer token for MODEL_PROVIDER=ollama (the token your VM's HTTPS proxy checks). */
  MODEL_API_KEY?: string;
  /** Optional second endpoint, the "house" pool (e.g. Ollama on your own VM), used only when a run or job asks for it. */
  HOUSE_MODEL_BASE_URL?: string;
  HOUSE_MODEL_API_KEY?: string;
  HOUSE_MODEL?: string;
  /** "off": ask the gateway to turn the house model's long thinking off, so runs finish in time. */
  HOUSE_MODEL_REASONING?: string;
  /** "off": ask the gateway to turn the main model's long thinking off. */
  MODEL_REASONING?: string;
  /** "true": every run and job uses DEFAULT_MODEL, whatever model the agent or the app asked for. */
  PIN_DEFAULT_MODEL?: string;
  AI_GATEWAY_API_KEY?: string;
  CF_ACCOUNT_ID?: string;
  AI_GATEWAY_ID?: string;
  CF_AIG_TOKEN?: string;
  AI_GATEWAY_BASE_URL?: string;
}

/**
 * Which model endpoint the Worker uses.
 *   MODEL_PROVIDER="vercel" → Vercel AI Gateway (secret AI_GATEWAY_API_KEY, optional MODEL_BASE_URL).
 *   MODEL_PROVIDER="ollama" (or "openai-compatible") → your own OpenAI-compatible
 *     endpoint, e.g. Ollama on a VM behind HTTPS: MODEL_BASE_URL (https, ending in /v1)
 *     plus secret MODEL_API_KEY. Every run uses DEFAULT_MODEL, because that endpoint
 *     only serves the models installed on it.
 *   Anything else, or unset → Cloudflare AI Gateway (CF_ACCOUNT_ID + AI_GATEWAY_ID + secret CF_AIG_TOKEN).
 */
export function modelProvider(env: ModelEnv): ModelProvider {
  const p = env.MODEL_PROVIDER?.trim().toLowerCase();
  if (p === "vercel") return "vercel";
  if (p === "ollama" || p === "openai-compatible" || p === "openai_compatible") return "ollama";
  return "cloudflare";
}

/** True when MODEL_BASE_URL is an https URL (own endpoints must not be called over plain http). */
function httpsBase(raw: string | undefined): boolean {
  if (!raw?.trim()) return false;
  try { return new URL(raw.trim()).protocol === "https:"; } catch { return false; }
}

export function modelConfigured(env: ModelEnv): boolean {
  const provider = modelProvider(env);
  if (provider === "vercel") return Boolean(env.AI_GATEWAY_API_KEY);
  if (provider === "ollama") return httpsBase(env.MODEL_BASE_URL) && Boolean(env.MODEL_API_KEY);
  return Boolean(env.CF_AIG_TOKEN && env.CF_ACCOUNT_ID && env.AI_GATEWAY_ID);
}

/**
 * The "house" pool: a second, cheaper model the app picks per run with pool
 * "house" (free-plan artists). HOUSE_MODEL names the model and is required.
 *  - Without HOUSE_MODEL_BASE_URL it uses the main endpoint and key, e.g.
 *    HOUSE_MODEL="anthropic/claude-haiku-5.5" on the Vercel AI Gateway.
 *  - With HOUSE_MODEL_BASE_URL (https, OpenAI-compatible, e.g. Ollama behind a
 *    proxy) it needs its own secret HOUSE_MODEL_API_KEY; the main key is never
 *    sent to another endpoint.
 */
export type ModelPool = "main" | "house";

export function houseEndpoint(env: ModelEnv): { baseUrl: string; apiKey: string } | null {
  if (!env.HOUSE_MODEL?.trim()) return null;
  if (env.HOUSE_MODEL_BASE_URL?.trim()) {
    if (!httpsBase(env.HOUSE_MODEL_BASE_URL) || !env.HOUSE_MODEL_API_KEY) return null;
    return { baseUrl: env.HOUSE_MODEL_BASE_URL.trim().replace(/\/+$/, ""), apiKey: env.HOUSE_MODEL_API_KEY };
  }
  if (!modelConfigured(env)) return null;
  const provider = modelProvider(env);
  if (provider === "vercel") return { baseUrl: (env.MODEL_BASE_URL?.trim() || VERCEL_AI_GATEWAY_URL).replace(/\/+$/, ""), apiKey: env.AI_GATEWAY_API_KEY! };
  if (provider === "ollama") return { baseUrl: env.MODEL_BASE_URL!.trim().replace(/\/+$/, ""), apiKey: env.MODEL_API_KEY! };
  return null; // the Cloudflare AI Gateway provider has no house pool
}

/** Extra request fields for the house pool: reasoning off when HOUSE_MODEL_REASONING is "off". */
export function houseExtraBody(env: ModelEnv): Record<string, unknown> | undefined {
  return env.HOUSE_MODEL_REASONING?.trim().toLowerCase() === "off" ? { reasoning: { enabled: false } } : undefined;
}

export function houseConfigured(env: ModelEnv): boolean {
  return houseEndpoint(env) !== null;
}

export function houseModelClient(env: ModelEnv, opts: { fetchImpl?: typeof fetch; timeoutMs?: number } = {}): ModelClient {
  const ep = houseEndpoint(env);
  const extraBody = houseExtraBody(env);
  return createVercelGatewayClient({ apiKey: ep?.apiKey ?? "", baseUrl: ep?.baseUrl, ...(extraBody ? { extraBody } : {}), ...opts });
}

/**
 * Per-agent and per-job model choices are pinned to DEFAULT_MODEL for own endpoints (ollama),
 * which serve only that model, and when PIN_DEFAULT_MODEL is "true" (e.g. while the gateway
 * account has no purchased credits and only its free models answer).
 */
export function pinsDefaultModel(env: ModelEnv): boolean {
  return modelProvider(env) === "ollama" || env.PIN_DEFAULT_MODEL?.trim().toLowerCase() === "true";
}

/** Extra request fields for the main model: reasoning off when MODEL_REASONING is "off". */
export function mainExtraBody(env: ModelEnv): Record<string, unknown> | undefined {
  return env.MODEL_REASONING?.trim().toLowerCase() === "off" ? { reasoning: { enabled: false } } : undefined;
}

export function modelClientFromEnv(env: ModelEnv, opts: { fetchImpl?: typeof fetch; timeoutMs?: number } = {}): ModelClient {
  const extraBody = mainExtraBody(env);
  const extra = extraBody ? { extraBody } : {};
  if (modelProvider(env) === "vercel") {
    return createVercelGatewayClient({ apiKey: env.AI_GATEWAY_API_KEY ?? "", baseUrl: env.MODEL_BASE_URL, ...extra, ...opts });
  }
  if (modelProvider(env) === "ollama") {
    // Same OpenAI-compatible /chat/completions call, aimed at your own endpoint.
    return createVercelGatewayClient({ apiKey: env.MODEL_API_KEY ?? "", baseUrl: env.MODEL_BASE_URL, ...extra, ...opts });
  }
  return createGatewayClient({
    accountId: env.CF_ACCOUNT_ID ?? "", gatewayId: env.AI_GATEWAY_ID ?? "", token: env.CF_AIG_TOKEN ?? "",
    baseUrl: env.AI_GATEWAY_BASE_URL, ...opts,
  });
}
