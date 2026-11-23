"use client";

import {
  AssistantRuntimeProvider,
  useAui,
  useAuiState,
  useLocalRuntime,
  type ChatModelAdapter,
  type FeedbackAdapter,
} from "@assistant-ui/react";
import { useEffect, useMemo, useRef } from "react";
import { artispreneurAdapter } from "@/lib/agent/adapter";
import { createAttachmentAdapter } from "@/lib/agent/attachment-adapter";
import type { StoredMessage } from "@/lib/agent/projects";
import ArtispreneurThread, { type ThreadOptions } from "./ArtispreneurThread";
import {
  ArtworkToolUI, WebSearchToolUI, WebReadToolUI, DocumentReadToolUI, SourceBuildToolUI,
  CreateDocumentToolUI, BuildEpkToolUI,
  CreateVideoToolUI,
  DeskChatContext,
  SearchDirectoryToolUI,
  SubAgentToolUI,
  UseSkillToolUI,
} from "./ToolWidgets";
import { ContactsToolUI, FindAppActionsToolUI, RunAppActionToolUI, SubmissionsToolUI } from "./AppActionWidgets";
import { BackgroundJobToolUI } from "./BackgroundJobWidget";

interface AgentChatProps {
  initialMessages?: StoredMessage[];
  onMessagesChange?: (messages: StoredMessage[]) => void;
  /** When set, sent as the first user message once (e.g. from Services). */
  seed?: string | null;
  className?: string;
  /** Custom model adapter (desks pass one that carries desk + conversation ids). */
  adapter?: ChatModelAdapter;
  /** Enables 👍/👎 on answers. */
  feedback?: FeedbackAdapter;
  threadOptions?: ThreadOptions;
  onItemSaved?: (itemId: string) => void;
  onOpenItem?: (itemId: string) => void;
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
    if (!seed) return;
    // Deferred + cancelled on cleanup: React's dev double-mount would
    // otherwise send into a runtime that's immediately thrown away.
    const t = setTimeout(() => {
      if (sentFor.current === seed) return;
      sentFor.current = seed;
      if (aui.thread.getState().messages.length === 0) {
        aui.thread.append({ role: "user", content: [{ type: "text", text: seed }] });
      }
    }, 0);
    return () => clearTimeout(t);
  }, [aui, seed]);

  return null;
}

/**
 * The Artispreneur agent chat: runtime provider + styled thread.
 * Mount with a stable `key` per thread so each thread gets its own runtime.
 */
export default function AgentChat({
  initialMessages,
  onMessagesChange,
  seed,
  className,
  adapter,
  feedback,
  threadOptions,
  onItemSaved,
  onOpenItem,
}: AgentChatProps) {
  // One attachment adapter per mounted chat: images, PDFs, DOCX, CSV, TXT.
  const attachments = useMemo(() => createAttachmentAdapter(), []);
  const runtime = useLocalRuntime(adapter ?? artispreneurAdapter, {
    initialMessages: (initialMessages ?? []) as { role: "user" | "assistant" | "system"; content: string }[],
    adapters: feedback ? { feedback, attachments } : { attachments },
  });
  const deskCtx = useMemo(() => ({ onItemSaved, onOpenItem }), [onItemSaved, onOpenItem]);

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <DeskChatContext.Provider value={deskCtx}>
        <SearchDirectoryToolUI />
        <ArtworkToolUI /><WebSearchToolUI /><WebReadToolUI /><DocumentReadToolUI /><SourceBuildToolUI />
        <CreateDocumentToolUI /><BuildEpkToolUI />
        <CreateVideoToolUI />
        <UseSkillToolUI />
        <SubAgentToolUI />
        <FindAppActionsToolUI />
        <RunAppActionToolUI />
        <ContactsToolUI />
        <SubmissionsToolUI />
        <BackgroundJobToolUI />
        {onMessagesChange ? <PersistenceBridge onMessagesChange={onMessagesChange} /> : null}
        {seed ? <SeedBridge seed={seed} /> : null}
        <ArtispreneurThread
          className={className}
          options={{ ...threadOptions, showFeedback: Boolean(feedback) || threadOptions?.showFeedback }}
        />
      </DeskChatContext.Provider>
    </AssistantRuntimeProvider>
  );
}
