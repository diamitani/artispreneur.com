import type { Metadata } from "next";
import AgentHomeClient from "@/components/agent/AgentHomeClient";

export const metadata: Metadata = {
  title: "Agent",
  description: "The Artispreneur artist-development agent. Every service, one chat.",
};

interface PageProps {
  searchParams?: { seed?: string; t?: string; c?: string };
}

/**
 * Agent home: the console opens on the chat. `?seed=` pre-fills a service
 * prompt (from Services); `?t=` busts the thread for "New chat"; `?c=`
 * reopens a saved chat (kept in the URL so a reload restores it).
 */
export default function AppPage({ searchParams }: PageProps) {
  const seed = typeof searchParams?.seed === "string" ? searchParams.seed : null;
  const threadKey = typeof searchParams?.t === "string" ? searchParams.t : "default";
  const conversationId = typeof searchParams?.c === "string" && /^[0-9a-f-]{36}$/i.test(searchParams.c) ? searchParams.c : null;
  return (
    <div className="h-[calc(100dvh-3.5rem)]">
      <AgentHomeClient key={threadKey} seed={seed} conversationId={conversationId} />
    </div>
  );
}
