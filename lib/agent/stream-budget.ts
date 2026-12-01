/**
 * Wall-clock budget for a live chat stream (CHAT_STREAM_BUDGET_MS), sitting
 * below the platform hard kill (CHAT_MAX_DURATION_SECONDS).
 *
 * The AI SDK's stream `onEnd` handler only fires when every step completes.
 * When a run dies mid-stream — a hung provider, or stream retries stretching
 * past the old hard cap — the platform can kill the function before any
 * terminal handler runs, which loses the assistant reply AND the held-message
 * refund. This watchdog aborts the stream at the budget and runs cleanup
 * in-process while there is still time: persist any partial reply text, or
 * refund the held message when nothing was answered.
 */
export interface StreamBudgetCleanup {
  /** Persist the partial reply text (trimmed, non-empty). */
  persistPartial: (text: string) => Promise<void> | void;
  /** Refund the held message. Must be idempotent. */
  refund: () => Promise<void> | void;
  /** Structured log line for the abort. */
  log?: (event: Record<string, unknown>) => void;
}

export interface StreamBudget {
  /** Pass to streamText's abortSignal. */
  signal: AbortSignal;
  /** True once the budget fired; terminal handlers defer refund to the watchdog. */
  fired: () => boolean;
  /** Accumulate streamed reply text for the partial-persist path. */
  noteText: (delta: string) => void;
  /** Trimmed reply text accumulated so far (may be empty). */
  partialText: () => string;
  /** Stop the clock on normal completion or an early terminal error. */
  cancel: () => void;
}

export function startStreamBudget(budgetMs: number, cleanup: StreamBudgetCleanup): StreamBudget {
  const controller = new AbortController();
  let fired = false;
  let cleaned = false;
  let text = "";
  const timer = setTimeout(() => {
    fired = true;
    cleanup.log?.({ event: "chat_stream_budget_abort", budgetMs });
    controller.abort();
    if (cleaned) return;
    cleaned = true;
    const partial = text.trim();
    void Promise.resolve()
      .then(async () => {
        if (partial) await cleanup.persistPartial(partial);
        else await cleanup.refund();
      })
      .catch(() => {
        /* cleanup is best effort; the stream error path stays authoritative */
      });
  }, budgetMs);
  return {
    signal: controller.signal,
    fired: () => fired,
    noteText: (delta) => {
      text += delta;
    },
    partialText: () => text.trim(),
    cancel: () => clearTimeout(timer),
  };
}
