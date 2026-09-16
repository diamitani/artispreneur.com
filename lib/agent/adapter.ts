import type { ChatModelAdapter, TextMessagePart } from "@assistant-ui/react";

interface ApiMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

function threadMessagesToApi(messages: readonly { role: string; content: readonly { type: string; text?: string }[] }[]): ApiMessage[] {
  return messages
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content
        .filter((p) => p.type === "text" && typeof p.text === "string")
        .map((p) => p.text as string)
        .join(""),
    }))
    .filter((m) => m.content.trim().length > 0);
}

/**
 * ChatModelAdapter for the Artispreneur artist-development agent.
 * POSTs the thread to /api/chat and streams the plain-text response,
 * yielding cumulative content per assistant-ui's run contract.
 */
export const artispreneurAdapter: ChatModelAdapter = {
  async *run({ messages, abortSignal }) {
    const payload = threadMessagesToApi(
      messages as readonly { role: string; content: readonly { type: string; text?: string }[] }[],
    );

    let res: Response;
    try {
      res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: payload }),
        signal: abortSignal,
      });
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      yield {
        content: [{ type: "text", text: "The request was cancelled before it reached the agent." } satisfies TextMessagePart],
      };
      return;
    }

    if (!res.ok || !res.body) {
      let detail = "";
      try {
        const data = await res.json();
        detail = typeof data?.error === "string" ? data.error : "";
      } catch {
        /* not JSON, fall through */
      }
      yield {
        content: [
          {
            type: "text",
            text: detail
              ? `The agent hit an error: ${detail}`
              : `The agent returned HTTP ${res.status}. Try again in a moment.`,
          } satisfies TextMessagePart,
        ],
      };
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let accumulated = "";
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        yield {
          content: [{ type: "text", text: accumulated } satisfies TextMessagePart],
        };
      }
      accumulated += decoder.decode();
      yield {
        content: [{ type: "text", text: accumulated } satisfies TextMessagePart],
      };
    } finally {
      reader.releaseLock();
    }
  },
};
