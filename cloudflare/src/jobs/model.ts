/**
 * OpenAI-compatible Chat Completions client (one non-streaming call per
 * workflow step). Works with the Vercel AI Gateway
 * (https://ai-gateway.vercel.sh/v1, the same gateway and model ids the Next
 * app uses) and with Cloudflare AI Gateway's /compat endpoint.
 */
import type { JobToolSpec, JobUsage } from "../../../lib/agent/job-contract";

export interface ChatMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: { id: string; type: "function"; function: { name: string; arguments: string } }[];
  tool_call_id?: string;
}

export interface ModelToolCall {
  id: string;
  name: string;
  /** Raw JSON string from the model. */
  arguments: string;
}

export interface ModelReply {
  text: string;
  toolCalls: ModelToolCall[];
  finishReason: string;
  usage: JobUsage;
  generationId?: string;
}

export interface ModelConfig {
  baseUrl: string;
  apiKey: string;
  /** Extra headers, e.g. cf-aig-authorization for an authenticated Cloudflare AI Gateway. */
  headers?: Record<string, string>;
  fetchImpl?: typeof fetch;
  /** Extra request fields, e.g. { reasoning: { enabled: false } } for the house pool. */
  extraBody?: Record<string, unknown>;
}

/** Thrown for HTTP failures. `retryable` is false for 4xx other than 408/409/429. */
export class ModelHttpError extends Error {
  constructor(message: string, readonly status: number, readonly retryable: boolean) {
    super(message);
    this.name = "ModelHttpError";
  }
}

export function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 409 || status === 429 || status >= 500;
}

export async function callChatCompletions(
  cfg: ModelConfig,
  req: { model: string; messages: ChatMessage[]; tools: JobToolSpec[]; maxOutputTokens: number },
): Promise<ModelReply> {
  const f = cfg.fetchImpl ?? fetch;
  const body: Record<string, unknown> = {
    ...(cfg.extraBody ?? {}),
    model: req.model,
    messages: req.messages,
    max_tokens: req.maxOutputTokens,
  };
  if (req.tools.length) {
    body.tools = req.tools.map((t) => ({
      type: "function",
      function: { name: t.name, description: t.description, parameters: t.parameters },
    }));
    body.tool_choice = "auto";
  }
  const res = await f(`${cfg.baseUrl.replace(/\/+$/, "")}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${cfg.apiKey}`, ...(cfg.headers ?? {}) },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    let detail = "";
    try {
      const err = (await res.json()) as { error?: { message?: unknown } };
      if (typeof err?.error?.message === "string") detail = `: ${err.error.message.slice(0, 300)}`;
    } catch { /* not JSON */ }
    throw new ModelHttpError(`model call failed (HTTP ${res.status})${detail}`, res.status, isRetryableStatus(res.status));
  }
  const data = (await res.json()) as {
    id?: unknown;
    choices?: { message?: { content?: unknown; tool_calls?: unknown }; finish_reason?: unknown }[];
    usage?: { prompt_tokens?: unknown; completion_tokens?: unknown };
  };
  const choice = data.choices?.[0];
  if (!choice?.message) throw new ModelHttpError("model returned no choices", 502, true);
  const rawCalls = Array.isArray(choice.message.tool_calls) ? choice.message.tool_calls : [];
  const toolCalls: ModelToolCall[] = rawCalls
    .map((c: { id?: unknown; function?: { name?: unknown; arguments?: unknown } }, i: number) => ({
      id: typeof c?.id === "string" && c.id ? c.id : `call_${i + 1}`,
      name: typeof c?.function?.name === "string" ? c.function.name : "",
      arguments: typeof c?.function?.arguments === "string" ? c.function.arguments : JSON.stringify(c?.function?.arguments ?? {}),
    }))
    .filter((c) => c.name);
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v) : 0);
  return {
    text: typeof choice.message.content === "string" ? choice.message.content : "",
    toolCalls,
    finishReason: typeof choice.finish_reason === "string" ? choice.finish_reason : "unknown",
    usage: { inputTokens: num(data.usage?.prompt_tokens), outputTokens: num(data.usage?.completion_tokens) },
    // AI Gateway generation ids start with "gen_"; anything else isn't one the app can price.
    ...(typeof data.id === "string" && data.id.startsWith("gen_") ? { generationId: data.id } : {}),
  };
}
