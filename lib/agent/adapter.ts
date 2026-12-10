import type {
  ChatModelAdapter,
  TextMessagePart,
  ThreadAssistantMessagePart,
} from "@assistant-ui/react";
import { EMPTY_REPLY_NOTICE } from "./empty-reply";
import { formatReset } from "./usage";
import { attachmentIdsOf } from "./attachment-adapter";

interface ApiMessage {
  role: "user" | "assistant" | "system";
  content: string;
  /** Server attachment ids (user turns). The file itself never goes in the request. */
  attachments?: string[];
}

type ThreadMessageLite = {
  role: string;
  content: readonly { type: string; text?: string; data?: unknown }[];
  attachments?: readonly { content?: readonly { type: string; data?: unknown }[] }[];
};

export function threadMessagesToApi(messages: readonly ThreadMessageLite[]): ApiMessage[] {
  return messages
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => {
      const attachments = m.role === "user" ? attachmentIdsOf(m) : [];
      return {
        role: m.role as "user" | "assistant",
        content: m.content
          .filter((p) => p.type === "text" && typeof p.text === "string")
          .map((p) => p.text as string)
          .join(""),
        ...(attachments.length ? { attachments } : {}),
      };
    })
    .filter((m) => m.content.trim().length > 0 || (m.attachments?.length ?? 0) > 0);
}

type ToolBlock = {
  kind: "tool";
  toolCallId: string;
  toolName: string;
  args: unknown;
  result?: unknown;
};

type Block = { kind: "text"; id: string } | { kind: "reasoning"; id: string } | ToolBlock;

function blockToPart(block: Block, textById: Map<string, string>): ThreadAssistantMessagePart {
  if (block.kind === "text") {
    return { type: "text", text: textById.get(block.id) ?? "" };
  }
  if (block.kind === "reasoning") {
    return { type: "reasoning", text: textById.get(block.id) ?? "" } as unknown as ThreadAssistantMessagePart;
  }
  return {
    type: "tool-call",
    toolCallId: block.toolCallId,
    toolName: block.toolName,
    args: block.args ?? {},
    argsText: typeof block.args === "string" ? block.args : JSON.stringify(block.args ?? null),
    result: block.result,
  } as unknown as ThreadAssistantMessagePart;
}

/**
 * ChatModelAdapter for the Artispreneur artist-development agent.
 *
 * Live mode: /api/chat streams an AI SDK UI message stream (SSE). This
 * adapter parses it into assistant-ui content parts — text plus tool calls
 * (directory search, document creation) so tool UIs can render.
 *
 * Mock mode (no gateway key): the API returns plain text; the adapter
 * falls back to cumulative plain-text streaming.
 */
export interface AdapterOptions {
  /** Extra JSON fields sent with every request (e.g. deskId, conversationId). */
  extraBody?: () => Record<string, unknown>;
  /** Called with the raw response before streaming (reads x-conversation-id). */
  onResponse?: (res: Response) => void;
  /** Called once each reply finishes streaming (successfully or not). */
  onRunEnd?: () => void;
}

export function createArtispreneurAdapter(opts: AdapterOptions = {}): ChatModelAdapter {
  return {
    async *run(args) {
      try {
        yield* runChat(args, opts);
      } finally {
        opts.onRunEnd?.();
      }
    },
  };
}

export const artispreneurAdapter: ChatModelAdapter = createArtispreneurAdapter();

async function* runChat(
  { messages, abortSignal }: Parameters<ChatModelAdapter["run"]>[0],
  opts: AdapterOptions,
) {
  const payload = threadMessagesToApi(messages as unknown as readonly ThreadMessageLite[]);

  // The Artie 7-step path gets first try on plain text messages (no
  // attachments). It plans against the artist's memory, runs one skill and
  // delivers a file. General questions and anything with attachments fall
  // through to the streaming /api/chat runtime below.
  const lastUser = [...payload].reverse().find((m) => m.role === "user");
  const hasAttachments = payload.some((m) => (m.attachments?.length ?? 0) > 0);
  if (lastUser && !hasAttachments) {
    try {
      const ares = await fetch("/api/artie/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: lastUser.content }),
        signal: abortSignal,
      });
      if (ares.status === 201) {
        const r = await ares.json().catch(() => ({}));
        const lines: string[] = [];
        if (typeof r?.plan === "string" && r.plan) lines.push(r.plan);
        if (r?.document?.download_url) {
          lines.push(`**Your file is ready:** [${r.document.file_name ?? "Download"}](${r.document.download_url})`);
        }
        if (lines.length === 0) lines.push("Done. Check your Library for the result.");
        yield { content: [{ type: "text", text: lines.join("\n\n") } satisfies TextMessagePart] };
        return;
      }
      // A job may have been accepted even if the acknowledgement is missing.
      // Never turn an Artie 202 into a second request to the chat runtime.
      if (ares.status === 202) {
        const data = await ares.json().catch(() => ({}));
        const id = typeof data.job_id === "string" && /^job_[a-f0-9]{32}$/.test(data.job_id) ? data.job_id : null;
        const text = data.state === "unconfirmed"
          ? `I couldn't confirm whether the background job started. ${id ? `[Check its status](/api/agent-jobs/${id})` : "Check its status"} before retrying.`
          : "The background job was accepted. Check its status for the result.";
        const part = { type: "text", text } satisfies TextMessagePart;
        const parts: ThreadAssistantMessagePart[] = [part];
        if (id && data.state !== "unconfirmed") {
          parts.push({ type: "tool-call", toolCallId: `bg_${id}`, toolName: "background_job",
            args: { jobId: id, title: data.title ?? "Background job", agent: data.team?.name ?? "Artie" },
            argsText: JSON.stringify({ jobId: id }), result: { jobId: id, state: "queued", status_url: `/api/agent-jobs/${id}` },
          } as unknown as ThreadAssistantMessagePart);
        }
        yield { content: parts };
        return;
      }
      if (ares.status === 402) {
        const d = await ares.json().catch(() => ({}));
        const reason = typeof d?.reason === "string" && d.reason
          ? d.reason
          : "Your free runs on the shared pool are used. Add your own free AI key and Artie runs on your key with no trial cap.";
        yield {
          content: [{
            type: "text",
            text: `**${reason}**\n\n- [Add your free key](/app/settings/keys#add-key)`,
          } satisfies TextMessagePart],
        };
        return;
      }
      // 404 (no matching skill = a general question) and anything else fall
      // through to the full chat runtime.
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      // Network hiccup on the Artie path: fall through to /api/chat.
    }
  }

  let res: Response;
  try {
    res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...(opts.extraBody?.() ?? {}), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, messages: payload }),
      signal: abortSignal,
    });
    opts.onResponse?.(res);
  } catch (err) {
    if ((err as Error).name === "AbortError") return;
    yield {
      content: [{ type: "text", text: "The request was cancelled before it reached the agent." } satisfies TextMessagePart],
    };
    return;
  }

  if (!res.ok || !res.body) {
    let detail = "";
    let actions: { label: string; href: string }[] = [];
    let resetsAt = "";
    let code = "";
    try {
      const data = await res.json();
      detail = typeof data?.error === "string" ? data.error : "";
      resetsAt = typeof data?.resetsAt === "string" ? data.resetsAt : "";
      code = typeof data?.code === "string" ? data.code : "";
      if (Array.isArray(data?.actions)) {
        actions = data.actions.filter((a: unknown): a is { label: string; href: string } =>
          !!a && typeof (a as { label?: unknown }).label === "string" &&
          typeof (a as { href?: unknown }).href === "string" && (a as { href: string }).href.startsWith("/"));
      }
    } catch {
      /* not JSON, fall through */
    }
    // Daily limit: a friendly card with the reset time in the artist's own timezone.
    if (res.status === 429 && (code === "daily_limit" || code === "FREE_CAP")) {
      const when = resetsAt ? ` It resets ${formatReset(resetsAt)} (your time).` : "";
      yield {
        content: [{
          type: "text",
          text: `**Daily limit reached.** ${detail}${when} Your chats are saved, so you can pick up right here.\n\n${actions.map((a) => `- [${a.label}](${a.href})`).join("\n")}`,
        } satisfies TextMessagePart],
      };
      return;
    }
    // No AI available (no credits / no key): say so plainly and offer every way forward.
    if (res.status === 402 && detail) {
      yield {
        content: [{
          type: "text",
          text: `${detail}\n\n${actions.map((a) => `- [${a.label}](${a.href})`).join("\n")}`,
        } satisfies TextMessagePart],
      };
      return;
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

  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("text/event-stream")) {
    // Mock mode: plain text stream, cumulative yields.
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
    return;
  }

  // Live mode: parse the UI message SSE stream.
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const textById = new Map<string, string>();
  const blocks: Block[] = [];
  const toolByCallId = new Map<string, ToolBlock>();
  let buffer = "";
  let streamError: string | null = null;

  const snapshot = () => ({
    content: blocks.map((b) => blockToPart(b, textById)),
  });

  const handleChunk = (chunk: Record<string, unknown>) => {
    switch (chunk.type) {
      case "text-start": {
        const id = String(chunk.id);
        if (!textById.has(id)) {
          textById.set(id, "");
          blocks.push({ kind: "text", id });
        }
        break;
      }
      case "text-delta": {
        const id = String(chunk.id);
        textById.set(id, (textById.get(id) ?? "") + String(chunk.delta ?? ""));
        break;
      }
      case "reasoning-start": {
        const id = String(chunk.id);
        if (!textById.has(id)) {
          textById.set(id, "");
          blocks.push({ kind: "reasoning", id });
        }
        break;
      }
      case "reasoning-delta": {
        const id = String(chunk.id);
        textById.set(id, (textById.get(id) ?? "") + String(chunk.delta ?? ""));
        break;
      }
      case "tool-input-available": {
        const toolCallId = String(chunk.toolCallId);
        const block: ToolBlock = {
          kind: "tool",
          toolCallId,
          toolName: String(chunk.toolName),
          args: chunk.input,
        };
        blocks.push(block);
        toolByCallId.set(toolCallId, block);
        break;
      }
      case "tool-output-available": {
        const toolCallId = String(chunk.toolCallId);
        const block = toolByCallId.get(toolCallId);
        if (block) block.result = chunk.output;
        break;
      }
      case "error": {
        streamError = String(chunk.errorText ?? "The stream errored.");
        break;
      }
      default:
        break;
    }
  };

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let idx: number;
      while ((idx = buffer.indexOf("\n\n")) !== -1) {
        const event = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);
        for (const line of event.split("\n")) {
          if (!line.startsWith("data:")) continue;
          const data = line.slice(5).trim();
          if (!data || data === "[DONE]") continue;
          try {
            handleChunk(JSON.parse(data) as Record<string, unknown>);
          } catch {
            /* ignore malformed chunks */
          }
        }
        yield snapshot();
      }
    }
    // Flush any trailing partial event.
    const tail = buffer.trim();
    if (tail.startsWith("data:")) {
      try {
        handleChunk(JSON.parse(tail.slice(5).trim()) as Record<string, unknown>);
      } catch {
        /* ignore */
      }
    }
    if (streamError) {
      const text = Array.from(textById.values()).join("");
      yield {
        content: [
          {
            type: "text",
            text: text
              ? `${text}\n\nThe agent hit an error: ${streamError}`
              : `The agent hit an error: ${streamError}`,
          } satisfies TextMessagePart,
        ],
      };
    } else if (!Array.from(textById.values()).some(text => text.trim())) {
      yield { content: [...snapshot().content, { type: "text", text: EMPTY_REPLY_NOTICE } satisfies TextMessagePart] };
    } else {
      yield snapshot();
    }
  } finally {
    reader.releaseLock();
  }
}
