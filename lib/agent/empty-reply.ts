import type { UIMessageChunk } from "ai";

export const EMPTY_REPLY_NOTICE = "The model stopped without a final answer. Review any tool results before trying again.";

/** Receipt line for a turn whose only output was a successful document save. */
export function savedReceiptNotice(title: string | null): string {
  return title ? `Saved "${title}" as a draft.` : "Saved as a draft.";
}

interface ToolOutputLike { output?: unknown }

/** Providers can finish successfully with reasoning tokens but no usable output. */
export function withEmptyReplyNotice(): TransformStream<UIMessageChunk, UIMessageChunk> {
  let visible = false;
  let terminalError = false;
  // undefined: no save in the current step; null: saved without a title.
  // A forced create_document final step can end with no text at all - the
  // saved document is the receipt, so the generic error notice would be a lie.
  let savedTitle: string | null | undefined;
  return new TransformStream({
    transform(chunk, controller) {
      if (chunk.type === "start-step") savedTitle = undefined; // receipt must come from the final step
      if (chunk.type === "tool-output-available") {
        const out = (chunk as ToolOutputLike).output;
        if (out && typeof out === "object" && "saved" in out) {
          const o = out as { saved: unknown; title?: unknown };
          savedTitle = o.saved === true
            ? (typeof o.title === "string" && o.title.trim() ? o.title.trim().slice(0, 120) : null)
            : undefined; // a failed save is not a receipt
        }
      }
      if (chunk.type === "text-delta" && chunk.delta.trim()) visible = true;
      if (chunk.type === "error" || chunk.type === "abort") terminalError = true;
      if (chunk.type === "finish" && !visible && !terminalError) {
        const id = "empty-reply-notice";
        controller.enqueue({ type: "text-start", id });
        controller.enqueue({ type: "text-delta", id, delta: savedTitle !== undefined ? savedReceiptNotice(savedTitle) : EMPTY_REPLY_NOTICE });
        controller.enqueue({ type: "text-end", id });
      }
      controller.enqueue(chunk);
    },
  });
}
