/**
 * Artispreneur Router v1 routing decisions (pure, no I/O, unit-tested).
 *
 * This is the single decision point the OpenAI-compatible endpoint
 * (app/api/router/v1/chat/completions) uses. It reuses lib/model-router.ts
 * and preserves the chat router's guarantees:
 *   1. The artist's own key (BYOK) first. Their quota, $0 to Artispreneur.
 *   2. The free pool second: Gemini free models and the OpenRouter :free
 *      ALLOWLIST only. A requested model that is not allowlisted can never
 *      reach the free pool, in any spelling.
 *   3. The paid gateway ONLY for paid tiers that explicitly request a paid
 *      model. A free tier asking for a paid model is rejected here, before
 *      any provider call, so a free request can never spend
 *      AI_GATEWAY_API_KEY.
 */
import {
  GEMINI_FREE_MODELS,
  isFreeModel,
  type Complexity,
} from "./model-router";
import { DEFAULT_AGENT_MODEL } from "./agent/model";

export type RouterTier = "free" | "all_access" | "pro" | "label";

export function isPaidRouterTier(tier: string | null | undefined): boolean {
  return tier === "all_access" || tier === "pro" || tier === "label";
}

export interface RouterRouteInput {
  tier: RouterTier | string | null | undefined;
  /** The `model` field from the request. Null, empty, or "auto" means auto. */
  requestedModel?: string | null;
  /** True when the artist has a saved BYOK key (lib/byok.ts). */
  hasByok: boolean;
  /** The model id the saved BYOK key serves, when known. */
  byokModelId?: string | null;
}

export type RouterDecision =
  | { ok: true; pool: "byok"; modelId: string; requestedModelIgnored: boolean }
  | {
      ok: true;
      pool: "free-pool";
      /** Null means auto: the caller resolves the pool model by complexity. */
      modelId: string | null;
      freeKind: "auto" | "gemini" | "openrouter";
    }
  | { ok: true; pool: "paid-gateway"; modelId: string }
  | { ok: false; status: 403; code: "paid_model_requires_paid_plan"; message: string };

const PAID_REJECT_MESSAGE =
  "That model runs on the paid gateway, which is only available on paid plans. " +
  "Free plans can use any free model in the router catalog, model \"auto\", or their own free AI key.";

/** Strip a pool prefix a client may add, e.g. "openrouter/<id>", "google/<id>". */
export function normalizeRequestedModel(raw: string | null | undefined): string | null {
  const m = (raw ?? "").trim();
  if (!m || m.toLowerCase() === "auto" || m.toLowerCase() === "artispreneur/auto") return null;
  return m;
}

function geminiBareId(model: string): string | null {
  const bare = model.startsWith("google/") ? model.slice("google/".length) : model;
  return (GEMINI_FREE_MODELS as readonly string[]).includes(bare) ? bare : null;
}

function openRouterFreeId(model: string): string | null {
  const bare = model.startsWith("openrouter/") ? model.slice("openrouter/".length) : model;
  return isFreeModel(bare) ? bare : null;
}

/**
 * Decide the pool for one router request. Pure and total: every input maps
 * to exactly one decision, and a paid-gateway decision is only reachable
 * with a paid tier and no BYOK key.
 */
export function resolveRouterRoute(input: RouterRouteInput): RouterDecision {
  const requested = normalizeRequestedModel(input.requestedModel);

  // 1. BYOK first. The artist's key serves its own saved model; a requested
  // model name never reroutes a BYOK run onto our keys.
  if (input.hasByok) {
    return {
      ok: true,
      pool: "byok",
      modelId: input.byokModelId || "byok/default",
      requestedModelIgnored: requested !== null && requested !== input.byokModelId,
    };
  }

  // 2a. Auto: the free pool, picked by complexity at call time.
  if (requested === null) {
    return { ok: true, pool: "free-pool", modelId: null, freeKind: "auto" };
  }

  // 2b. An explicitly requested free model, in any accepted spelling.
  const gemini = geminiBareId(requested);
  if (gemini) {
    return { ok: true, pool: "free-pool", modelId: `google/${gemini}`, freeKind: "gemini" };
  }
  const orFree = openRouterFreeId(requested);
  if (orFree) {
    return { ok: true, pool: "free-pool", modelId: orFree, freeKind: "openrouter" };
  }

  // 3. Anything else is a paid model. Paid tiers may use the gateway;
  // free tiers are rejected before any provider is constructed.
  if (!isPaidRouterTier(input.tier)) {
    return { ok: false, status: 403, code: "paid_model_requires_paid_plan", message: PAID_REJECT_MESSAGE };
  }
  return { ok: true, pool: "paid-gateway", modelId: requested };
}

/** The paid gateway model a paid tier gets when it names the default. */
export function routerDefaultPaidModel(): string {
  return DEFAULT_AGENT_MODEL;
}

/** Complexity bands the free pool understands (re-exported for callers). */
export type { Complexity };
