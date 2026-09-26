"use client";

import type { FeedbackAdapter } from "@assistant-ui/react";
import { useMemo } from "react";
import AgentChat from "./AgentChat";

/**
 * Agent home client: a single ephemeral thread. A new thread is started
 * by remounting with a fresh `key` (sidebar New chat routes to /app?t=...).
 */
export default function AgentHomeClient({ seed }: { seed: string | null }) {
  const feedback = useMemo<FeedbackAdapter>(() => ({
    submit: ({ message, type }) => {
      const responseExcerpt = message.content
        .filter((part) => part.type === "text")
        .map((part) => ("text" in part ? part.text : ""))
        .join("")
        .slice(0, 4_000);
      if (!responseExcerpt) return;
      void fetch("/api/agent-feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sentiment: type, responseExcerpt, pagePath: window.location.pathname }),
      });
    },
  }), []);

  return <AgentChat seed={seed} feedback={feedback} className="h-full" />;
}
