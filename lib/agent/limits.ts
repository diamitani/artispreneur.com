/**
 * Per-turn run limits for /api/chat (Agent Standard §5 cost controls).
 *
 * The chat function may run for up to 300 s (vercel.json; Fluid compute plan
 * cap). Step and output-token caps are configurable with env vars
 * so long skills can take more tool steps without a redeploy:
 *   AGENT_MAX_STEPS            paid gateway turns (default 25, 1–50)
 *   AGENT_MAX_STEPS_FREE       free pool / BYOK turns (default 10, 1–25)
 *   AGENT_MAX_OUTPUT_TOKENS    per model step, paid (default 4096, 256–16000)
 * Free-pool turns get 4096 output tokens for complete document tool arguments.
 * BYOK keeps its existing 1800-token cost bound.
 */
export interface RunLimits {
  maxSteps: number;
  maxOutputTokens: number;
}

/** Keep in step with vercel.json → functions["app/api/chat/route.ts"].maxDuration. */
export const CHAT_MAX_DURATION_SECONDS = 300;

/**
 * Wall-clock budget for one live chat stream, below the platform hard kill
 * above. Vercel terminates the function at maxDuration without running stream
 * handlers, and free-pool stream retries (120s totalMs per attempt x 3 =
 * 360s worst case) pushed turns past the 300s kill, losing both the reply
 * and the message refund. The watchdog in lib/agent/stream-budget.ts aborts
 * the stream at this budget so cleanup always runs: persist a partial reply,
 * or refund the held message when nothing was answered.
 */
export const CHAT_STREAM_BUDGET_MS = 280_000;

/**
 * Free-pool turns run on Vercel Hobby, which kills the function at 60s even
 * when maxDuration asks for 300. One candidate must fail inside this window
 * so the next :free model can start, and the watchdog below can still persist
 * a partial reply or refund the message. The SDK default is two retries
 * (three attempts of the same model); free turns set maxRetries to 0 so a
 * provider error fails over instead of repeating "Failed after 3 attempts".
 */
export const FREE_CHAT_TIMEOUT = { totalMs: 18_000, stepMs: 15_000, chunkMs: 8_000 } as const;
export const FREE_CHAT_STREAM_BUDGET_MS = 45_000;
/** The large-context free model reasons before it writes, so it needs longer. */
export const FREE_LARGE_CHAT_TIMEOUT = { totalMs: 45_000, stepMs: 40_000, chunkMs: 20_000 } as const;
export const FREE_LARGE_CHAT_STREAM_BUDGET_MS = 52_000;
export const FREE_CHAT_MAX_RETRIES = 0;

function intEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name]?.trim();
  const n = raw ? Number.parseInt(raw, 10) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

export function chatRunLimits(route: "paid" | "free" | "byok"): RunLimits {
  if (route === "paid") {
    return {
      maxSteps: intEnv("AGENT_MAX_STEPS", 25, 1, 50),
      maxOutputTokens: intEnv("AGENT_MAX_OUTPUT_TOKENS", 4096, 256, 16000),
    };
  }
  return { maxSteps: intEnv("AGENT_MAX_STEPS_FREE", 10, 1, 25), maxOutputTokens: route === "free" ? 4096 : 1800 };
}

/**
 * Background jobs (LONG_RUN_BACKEND=cloudflare) have no request timeout, so
 * they may take more steps than a live turn:
 *   AGENT_JOB_MAX_STEPS        default 40, 1–50 (the runtime clamps to 50 too)
 *   AGENT_MAX_OUTPUT_TOKENS    shared with paid chat turns
 */
export function jobRunLimits(): RunLimits {
  return {
    maxSteps: intEnv("AGENT_JOB_MAX_STEPS", 40, 1, 50),
    maxOutputTokens: intEnv("AGENT_MAX_OUTPUT_TOKENS", 4096, 256, 16000),
  };
}
