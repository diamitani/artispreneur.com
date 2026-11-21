import type { UIMessageChunk } from "ai";

export const EMPTY_REPLY_NOTICE = "The model stopped without a final answer. Review any tool results before trying again.";

/** Providers can finish successfully with reasoning tokens but no usable output. */
export function withEmptyReplyNotice(): TransformStream<UIMessageChunk, UIMessageChunk> {
  let visible = false;
  let terminalError = false;
  return new TransformStream({
    transform(chunk, controller) {
      if (chunk.type === "text-delta" && chunk.delta.trim()) visible = true;
      if (chunk.type === "error" || chunk.type === "abort") terminalError = true;
      if (chunk.type === "finish" && !visible && !terminalError) {
        const id = "empty-reply-notice";
        controller.enqueue({ type: "text-start", id });
        controller.enqueue({ type: "text-delta", id, delta: EMPTY_REPLY_NOTICE });
        controller.enqueue({ type: "text-end", id });
      }
      controller.enqueue(chunk);
    },
  });
}
