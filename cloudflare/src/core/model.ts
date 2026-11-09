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

/**
 * Calls a model through Cloudflare AI Gateway's OpenAI-compatible endpoint.
 * Model ids use "{provider}/{model}" (e.g. "anthropic/claude-sonnet-5-5").
 * Only non-identifying metadata is attached to the request (agent, skill,
 * run id): the gateway dashboard can group cost by agent without ever seeing
 * artist data. Responses are never cached (artist-specific).
 */
export function createGatewayClient(cfg: GatewayConfig): ModelClient {
  const doFetch = cfg.fetchImpl ?? fetch;
  const base = (cfg.baseUrl ?? "https://gateway.ai.cloudflare.com").replace(/\/$/, "");
  const url = `${base}/v1/${cfg.accountId}/${cfg.gatewayId}/compat/chat/completions`;
  return async (req: ModelRequest): Promise<ModelResult> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), cfg.timeoutMs ?? 55_000);
    try {
      const res = await doFetch(url, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "content-type": "application/json",
          "cf-aig-authorization": `Bearer ${cfg.token}`,
          "cf-aig-metadata": JSON.stringify(req.metadata),
          "cf-aig-skip-cache": "true",
        },
        body: JSON.stringify({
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
