/**
 * Artispreneur Router v1: OpenAI-compatible chat completions.
 *
 * POST /api/router/v1/chat/completions
 *   Authorization: Bearer apk_<...>   (the artist's Artispreneur connection
 *                                      key, issued and revoked by the existing
 *                                      /api/gpt/key surface, epoch checked)
 *   or a signed-in Artispreneur session cookie (same-origin tools).
 *
 * Routing is decided ONLY by lib/router-core.ts (which reuses
 * lib/model-router.ts): BYOK first, free pool second (hard :free allowlist),
 * paid gateway only for paid tiers that explicitly request a paid model.
 * A free tier asking for a paid model gets a 403 before any provider is
 * constructed, so this endpoint can never spend the paid gateway key for
 * a free or anonymous caller. There is no anonymous path at all.
 *
 * v1 limits (honest): non-streaming only, no tool calls on this endpoint
 * (tools live on the MCP surfaces, see /resources), one completion choice.
 */
import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { generateText, type LanguageModel } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { gptContext } from "@/lib/gpt/auth";
import { bearerFrom } from "@/lib/gpt/key";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { getTier } from "@/lib/entitlements";
import { scoreRequest, isFreeModel } from "@/lib/model-router";
import { resolveRouterRoute } from "@/lib/router-core";
import { getFreePoolRoute, geminiFreeKey, openRouterKey } from "@/lib/ai/free-pool";
import { buildByokModel, byokModelId, getPreferredByokKey, type ByokKeySecret } from "@/lib/byok";
import { paidModel, providerError } from "@/lib/ai/provider";
import { messageLimitFor } from "@/lib/agent/usage";
import { refundChatMessage, reserveChatMessage } from "@/lib/agent/usage-server";
import type { SupabaseClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_MESSAGES = 50;
const MAX_CHARS = 32_000;
const MAX_OUTPUT_TOKENS = 1024;

function openAiError(status: number, message: string, code: string) {
  return NextResponse.json(
    { error: { message, type: "artispreneur_router_error", code } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

interface Authed {
  userId: string;
  sb: SupabaseClient;
}

/**
 * Bearer connection key first (lib/gpt/auth.ts verifies the signature, the
 * revocation epoch, and the rate limit). Session cookie second, for
 * same-origin tools. A presented-but-invalid key is a 401, never a silent
 * fallthrough to a session or to anonymous access.
 */
async function authenticate(req: NextRequest): Promise<Authed | NextResponse> {
  if (bearerFrom(req.headers.get("authorization"))) {
    const ctx = await gptContext(req);
    if (ctx instanceof NextResponse) return ctx;
    return { userId: ctx.userId, sb: ctx.sb };
  }
  const user = await getRequestUser();
  if (!user) {
    return openAiError(
      401,
      "Sign in or send your Artispreneur connection key as a Bearer token. Get one from Settings, Your AI keys, or the GPT connection key surface.",
      "authentication_required",
    );
  }
  if (!isSupabaseConfigured()) {
    return openAiError(503, "Storage is not configured yet.", "storage_not_configured");
  }
  const limit = await checkEndpointRateLimit(user.id, "router");
  if (!limit.allowed) {
    return NextResponse.json(
      { error: { message: "Too many requests. Please wait a moment.", type: "artispreneur_router_error", code: "rate_limited" } },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds), "Cache-Control": "no-store" } },
    );
  }
  return { userId: user.id, sb: createServiceClient() };
}

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export async function POST(req: NextRequest) {
  const auth = await authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const { userId, sb } = auth;

  let body: { model?: unknown; messages?: unknown; stream?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return openAiError(400, "Request body must be JSON.", "invalid_json");
  }
  if (body.stream === true) {
    return openAiError(400, "Router v1 does not stream yet. Send the request without stream, or with stream set to false.", "streaming_not_supported");
  }
  const messages: ChatMessage[] = Array.isArray(body.messages)
    ? (body.messages as unknown[])
        .filter(
          (m): m is ChatMessage =>
            Boolean(m) &&
            typeof m === "object" &&
            ["user", "assistant", "system"].includes(String((m as ChatMessage).role)) &&
            typeof (m as ChatMessage).content === "string",
        )
        .map((m) => ({ role: m.role, content: m.content }))
    : [];
  if (messages.length === 0) {
    return openAiError(400, "messages must be a non-empty array of { role, content }.", "invalid_messages");
  }
  if (messages.length > MAX_MESSAGES || messages.reduce((n, m) => n + m.content.length, 0) > MAX_CHARS) {
    return openAiError(413, "Request is too large for router v1.", "request_too_large");
  }
  const requestedModel = typeof body.model === "string" ? body.model : null;

  // Tier fails closed to "free" (lib/entitlements.ts), so an unknown tier
  // can only ever reach BYOK or the free pool.
  const tier = await getTier(sb, userId);

  // BYOK lookup. The store needs migration 032; when it is not applied yet
  // this throws and the router simply runs without a BYOK key (documented
  // graceful fallback, never a plaintext or invented key store).
  let byokSecret: ByokKeySecret | null = null;
  try {
    byokSecret = await getPreferredByokKey(userId);
  } catch {
    byokSecret = null;
  }

  if (!byokSecret) return openAiError(503, "Shared AI is paused to protect artist data.", "SHARED_MODEL_PRIVACY_HOLD");
  const decision = resolveRouterRoute({
    tier,
    requestedModel,
    hasByok: Boolean(byokSecret),
    byokModelId: byokSecret ? byokModelId(byokSecret) : null,
  });
  if (!decision.ok) {
    return openAiError(decision.status, decision.message, decision.code);
  }

  // Free-pool runs for free tiers count toward the same daily allowance as
  // Ask Artie chat (one quota system). BYOK runs are the artist's own quota
  // and are never counted. If the counter store is unavailable the request
  // still runs: the tier and model gates above are the hard safety lines.
  const limit = messageLimitFor(tier);
  let reservation: { day: string } | null = null;
  if (decision.pool === "free-pool" && limit !== null) {
    const held = await reserveChatMessage(sb, userId, limit);
    if (held.ok) {
      reservation = { day: held.day };
    } else if (held.reason === "limit") {
      return openAiError(
        429,
        `You have used all ${limit} of today's free messages. They reset at 00:00 UTC. Add your own free AI key for unlimited router calls.`,
        "daily_limit",
      );
    }
  }
  const refund = async () => {
    if (reservation) await refundChatMessage(sb, userId, reservation.day);
  };

  // Resolve the concrete model for the decided pool. The paid gateway is
  // constructed ONLY on the paid-gateway branch, which resolveRouterRoute
  // can only return for a paid tier with no BYOK key.
  let model: LanguageModel;
  let modelId: string;
  try {
    if (decision.pool === "byok" && byokSecret) {
      const built = buildByokModel(byokSecret);
      model = built.model;
      modelId = built.modelId;
    } else if (decision.pool === "free-pool") {
      if (decision.freeKind === "auto") {
        const lastUser = [...messages].reverse().find((m) => m.role === "user");
        const score = scoreRequest({
          lastUserText: lastUser?.content ?? "",
          messageCount: messages.length,
          historyChars: messages.reduce((n, m) => n + m.content.length, 0),
        });
        const route = getFreePoolRoute(score.complexity);
        if (!route) {
          await refund();
          return openAiError(
            503,
            "The free pool is not configured right now. Add your own free AI key, or try again later. Nothing was charged.",
            "free_pool_unavailable",
          );
        }
        model = route.model;
        modelId = route.modelId;
      } else if (decision.freeKind === "gemini") {
        const key = geminiFreeKey();
        if (!key) {
          await refund();
          return openAiError(503, "The Gemini free pool is not configured right now. Try model \"auto\" or add your own free AI key.", "free_pool_unavailable");
        }
        const geminiId = decision.modelId;
        if (!geminiId) {
          await refund();
          return openAiError(403, "That model is not on the free allowlist.", "model_not_free");
        }
        const bare = geminiId.replace(/^google\//, "");
        model = createGoogleGenerativeAI({ apiKey: key })(bare);
        modelId = geminiId;
      } else {
        // OpenRouter free: re-check the hard allowlist immediately before
        // constructing the client. Defense in depth, same as lib/ai/free-pool.
        if (!decision.modelId || !isFreeModel(decision.modelId)) {
          await refund();
          return openAiError(403, "That model is not on the free allowlist.", "model_not_free");
        }
        const key = openRouterKey();
        if (!key) {
          await refund();
          return openAiError(503, "The OpenRouter free pool is not configured right now. Try model \"auto\" or add your own free AI key.", "free_pool_unavailable");
        }
        model = createOpenAI({ name: "openrouter", baseURL: "https://openrouter.ai/api/v1", apiKey: key }).chat(decision.modelId);
        modelId = `openrouter/${decision.modelId}`;
      }
    } else {
      model = paidModel(decision.modelId);
      modelId = decision.modelId;
    }
  } catch {
    await refund();
    return openAiError(503, "That model route is not configured right now.", "model_not_configured");
  }

  try {
    const result = await generateText({
      model,
      messages,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      // Never export prompts or credentials via telemetry on router runs.
      telemetry: { isEnabled: false },
    });
    const promptTokens = result.usage?.inputTokens ?? 0;
    const completionTokens = result.usage?.outputTokens ?? 0;
    return NextResponse.json(
      {
        id: `chatcmpl-${randomUUID()}`,
        object: "chat.completion",
        created: Math.floor(Date.now() / 1000),
        model: modelId,
        choices: [
          {
            index: 0,
            message: { role: "assistant", content: result.text },
            finish_reason: result.finishReason === "length" ? "length" : "stop",
          },
        ],
        usage: {
          prompt_tokens: promptTokens,
          completion_tokens: completionTokens,
          total_tokens: promptTokens + completionTokens,
        },
      },
      { headers: { "Cache-Control": "no-store", "x-artispreneur-route-pool": decision.pool } },
    );
  } catch (err) {
    await refund();
    const mapped = providerError(err);
    return openAiError(mapped.status === 200 ? 502 : mapped.status, mapped.message, "provider_error");
  }
}
