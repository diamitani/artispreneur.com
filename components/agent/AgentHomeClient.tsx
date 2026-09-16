"use client";

import AgentChat from "./AgentChat";

/**
 * Agent home client: a single ephemeral thread. A new thread is started
 * by remounting with a fresh `key` (sidebar New chat routes to /app?t=...).
 */
export default function AgentHomeClient({ seed }: { seed: string | null }) {
  return <AgentChat seed={seed} className="h-full" />;
}
