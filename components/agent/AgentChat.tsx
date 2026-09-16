"use client";

import {
  AssistantRuntimeProvider,
  useAui,
  useAuiState,
  useLocalRuntime,
} from "@assistant-ui/react";
import { useEffect, useRef } from "react";
import { artispreneurAdapter } from "@/lib/agent/adapter";
import type { StoredMessage } from "@/lib/agent/projects";
import ArtispreneurThread from "./ArtispreneurThread";
import { CreateDocumentToolUI, SearchDirectoryToolUI } from "./ToolWidgets";

interface AgentChatProps {
  initialMessages?: StoredMessage[];
  onMessagesChange?: (messages: StoredMessage[]) => void;
  /** When set, sent as the first user message once (e.g. from Services). */
  seed?: string | null;
  className?: string;
}

/**
 * Bridges runtime message state out to the host for persistence.
 * Only text parts are stored; tool calls re-run from history isn't needed
 * because deliverables download directly from the chat card.
 */
function PersistenceBridge({ onMessagesChange }: { onMessagesChange: (m: StoredMessage[]) => void }) {
  // Re-runs only when the store's messages array reference changes.
  const messages = useAuiState((s) => s.thread.messages);
  const cbRef = useRef(onMessagesChange);
  cbRef.current = onMessagesChange;

  useEffect(() => {
    const stored: StoredMessage[] = messages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map((m) => ({
        role: m.role as StoredMessage["role"],
        content: m.content
          .filter((p) => p.type === "text")
          .map((p) => (p as { text?: string }).text ?? "")
          .join(""),
      }));
    cbRef.current(stored);
  }, [messages]);

  return null;
}

/** Sends the seed prompt as the first user message, exactly once per seed. */
function SeedBridge({ seed }: { seed: string | null | undefined }) {
  const aui = useAui();
  const sentFor = useRef<string | null>(null);

  useEffect(() => {
    if (!seed || sentFor.current === seed) return;
    sentFor.current = seed;
    if (aui.thread.getState().messages.length === 0) {
      aui.thread.append({ role: "user", content: [{ type: "text", text: seed }] });
    }
  }, [aui, seed]);

  return null;
}

/**
 * The Artispreneur agent chat: runtime provider + styled thread.
 * Mount with a stable `key` per thread so each thread gets its own runtime.
 */
export default function AgentChat({ initialMessages, onMessagesChange, seed, className }: AgentChatProps) {
  const runtime = useLocalRuntime(artispreneurAdapter, {
    initialMessages: (initialMessages ?? []) as { role: "user" | "assistant" | "system"; content: string }[],
  });

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <SearchDirectoryToolUI />
      <CreateDocumentToolUI />
      {onMessagesChange ? <PersistenceBridge onMessagesChange={onMessagesChange} /> : null}
      {seed ? <SeedBridge seed={seed} /> : null}
      <ArtispreneurThread className={className} />
    </AssistantRuntimeProvider>
  );
}
