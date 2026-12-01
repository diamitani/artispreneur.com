import type { UIMessageChunk } from "ai";

export interface FallbackStreamOptions<TRoute extends { modelId: string }> {
  candidates: readonly TRoute[];
  signal?: AbortSignal;
  startStream: (
    candidate: TRoute,
    index: number,
    isLast: boolean,
  ) => ReadableStream<UIMessageChunk> | Promise<ReadableStream<UIMessageChunk>>;
  onCandidateFailed?: (candidate: TRoute, errorText: string) => void | Promise<void>;
  onTerminalError?: (errorText: string) => string | Promise<string>;
}

function isVisibleChunk(chunk: UIMessageChunk): boolean {
  switch (chunk.type) {
    case "text-delta":
      return chunk.delta.length > 0;
    case "tool-input-start":
    case "tool-input-available":
    case "tool-output-available":
    case "file":
      return true;
    default:
      return false;
  }
}

/**
 * Try ordered free-pool candidates in sequence within a single HTTP stream.
 *
 * Non-visible preamble chunks (start, start-step, reasoning, text-start) are
 * buffered until the first visible text or tool chunk arrives. If a candidate
 * errors (or closes empty) before emitting any visible output, the preamble is
 * discarded and the next free candidate is started seamlessly. Once visible
 * output has been emitted to the client, the stream is committed to that
 * candidate and will not splice a second model mid-answer.
 */
export function createFallbackUIMessageStream<TRoute extends { modelId: string }>(
  opts: FallbackStreamOptions<TRoute>,
): ReadableStream<UIMessageChunk> {
  const { candidates, signal, startStream, onCandidateFailed, onTerminalError } = opts;
  let activeReader: ReadableStreamDefaultReader<UIMessageChunk> | null = null;
  let cancelled = false;

  return new ReadableStream<UIMessageChunk>({
    async start(controller) {
      let emittedStart = false;

      const emitChunk = (chunk: UIMessageChunk) => {
        if (chunk.type === "start") emittedStart = true;
        controller.enqueue(chunk);
      };

      const emitTerminal = async (rawError: string) => {
        if (cancelled) return;
        const message = onTerminalError ? await onTerminalError(rawError) : rawError;
        if (!emittedStart) {
          emitChunk({ type: "start" });
        }
        emitChunk({ type: "error", errorText: message });
        controller.close();
      };

      if (candidates.length === 0) {
        await emitTerminal("No free model available.");
        return;
      }

      let lastError = "The free model could not answer just now.";

      for (let i = 0; i < candidates.length; i++) {
        if (cancelled || signal?.aborted) break;
        const candidate = candidates[i];
        const isLast = i === candidates.length - 1;
        const preamble: UIMessageChunk[] = [];
        let committed = false;
        let candidateError: string | null = null;

        try {
          const stream = await startStream(candidate, i, isLast);
          const reader = stream.getReader();
          activeReader = reader;

          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            if (cancelled) {
              await reader.cancel().catch(() => {});
              return;
            }

            if (value.type === "error") {
              candidateError = value.errorText || "Provider returned error";
              if (committed) {
                const message = onTerminalError
                  ? await onTerminalError(candidateError)
                  : candidateError;
                emitChunk({ type: "error", errorText: message });
                controller.close();
                return;
              }
              break;
            }

            if (committed) {
              emitChunk(value);
              continue;
            }

            if (isVisibleChunk(value)) {
              committed = true;
              for (const buffered of preamble) emitChunk(buffered);
              preamble.length = 0;
              emitChunk(value);
            } else {
              preamble.push(value);
            }
          }

          await reader.cancel().catch(() => {});
          if (activeReader === reader) activeReader = null;

          if (committed) {
            controller.close();
            return;
          }

          lastError = candidateError ?? "The model closed the stream without an answer.";
          await onCandidateFailed?.(candidate, lastError);
        } catch (err) {
          if (activeReader) {
            await activeReader.cancel().catch(() => {});
            activeReader = null;
          }
          lastError = err instanceof Error ? err.message : String(err);
          if (committed) {
            const message = onTerminalError ? await onTerminalError(lastError) : lastError;
            emitChunk({ type: "error", errorText: message });
            controller.close();
            return;
          }
          await onCandidateFailed?.(candidate, lastError);
        }

        if (isLast || signal?.aborted) {
          await emitTerminal(lastError);
          return;
        }
      }

      if (!cancelled) {
        await emitTerminal(lastError);
      }
    },
    async cancel() {
      cancelled = true;
      if (activeReader) {
        await activeReader.cancel().catch(() => {});
        activeReader = null;
      }
    },
  });
}
