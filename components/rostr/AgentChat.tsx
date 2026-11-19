"use client";

import ArtispreneurAgentChat from "@/components/agent/AgentChat";
import { ReadinessBadge } from "./ReadinessBadge";

/**
 * Artispreneur agent console: the workspace agent chat (same /api/chat backend,
 * tools and approval cards) with the Artispreneur header.
 *
 * Previously built on `useChat` from "ai/react", which no longer exists in
 * AI SDK v7; it now reuses the app's assistant-ui chat instead.
 */
export function AgentChat() {
  return (
    <div className="mx-auto flex h-[600px] w-full max-w-3xl flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xl">
      <div className="flex items-center justify-between border-b bg-muted/40 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="text-sm font-semibold">Artie</div>
          <span className="text-xs text-muted-foreground">One Must Act + Jev</span>
        </div>
        <ReadinessBadge score={100} foundationWhole={true} />
      </div>
      <div className="min-h-0 flex-1">
        <ArtispreneurAgentChat className="h-full" />
      </div>
    </div>
  );
}
