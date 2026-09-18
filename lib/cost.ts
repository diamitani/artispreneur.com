/**
 * Phase 0 cost instrumentation — per-run cost logging.
 *
 * Every AI execution (streaming chat and Rostr service runs) records one row
 * in the `service_runs` table: tokens in/out, model, and any Rostr call cost.
 * Logging is best-effort and MUST never break the product: it never throws,
 * and it degrades silently when Supabase is unconfigured.
 *
 * Never log raw user input, credentials, or PII here — summaries only.
 */
import "server-only";
import { createServiceClient } from "./supabase/server";

export interface CostRunParams {
  /** API endpoint that executed, e.g. "/api/chat" or "/api/services/run". */
  endpoint: string;
  /** Service slug (for /api/services/run) or "chat". Defaults to endpoint. */
  service?: string;
  /** Signed-in user id, or null for anonymous runs. */
  userId?: string | null;
  /** Model id used, e.g. "openai/gpt-4o-mini". Null for mock/Rostr runs. */
  model?: string | null;
  /** Prompt tokens consumed. */
  tokensIn?: number | null;
  /** Completion tokens produced. */
  tokensOut?: number | null;
  /** Rostr call cost in USD (null when unknown / not a Rostr run). */
  rostrCostUsd?: number | null;
  /** True when the run was an honest mock (no real execution). */
  mock?: boolean;
  /** "complete" | "failed". */
  status?: string;
  /** Small summary metadata (counts, step counts, service name) — never secrets. */
  inputSummary?: Record<string, unknown>;
}

/** Safely coerce a token count to a non-negative integer. */
export function safeTokens(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.round(value)
    : 0;
}

/**
 * Pull a USD cost out of a Rostr response body, tolerating several shapes.
 * Returns null when the response carries no recognizable cost field.
 */
export function extractRostrCost(data: unknown): number | null {
  if (!data || typeof data !== "object") return null;
  const obj = data as Record<string, unknown>;
  const candidates = [obj.cost_usd, obj.cost, obj.total_cost_usd, obj.price_usd];
  for (const c of candidates) {
    if (typeof c === "number" && Number.isFinite(c) && c >= 0) return c;
    if (typeof c === "string" && c.trim() !== "" && Number.isFinite(Number(c))) {
      return Number(c);
    }
  }
  const usage = obj.usage;
  if (usage && typeof usage === "object") {
    const inner = (usage as Record<string, unknown>).cost_usd;
    if (typeof inner === "number" && Number.isFinite(inner) && inner >= 0) {
      return inner;
    }
  }
  return null;
}

/**
 * Insert one cost row into service_runs. Never throws — failures are logged
 * to the server console only, so instrumentation can never take down a route.
 */
export async function logRun(params: CostRunParams): Promise<void> {
  try {
    const supabase = createServiceClient();
    const { error } = await supabase.from("service_runs").insert({
      user_id: params.userId ?? null,
      endpoint: params.endpoint,
      service: params.service ?? params.endpoint,
      model: params.model ?? null,
      tokens_in: safeTokens(params.tokensIn),
      tokens_out: safeTokens(params.tokensOut),
      rostr_cost_usd: params.rostrCostUsd ?? null,
      mock: params.mock ?? false,
      status: params.status ?? "complete",
      input: params.inputSummary ?? {},
      output: {},
    });
    if (error) {
      console.error("[cost] service_runs insert failed:", error.message);
    }
  } catch (err) {
    // Supabase unconfigured or unreachable — keep the product running.
    console.error(
      "[cost] logRun skipped:",
      err instanceof Error ? err.message : "unknown error",
    );
  }
}
