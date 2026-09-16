import type { Metadata } from "next";
import AgentHomeClient from "@/components/agent/AgentHomeClient";

export const metadata: Metadata = {
  title: "Agent",
  description: "The Artispreneur artist-development agent. Every service, one chat.",
};

interface PageProps {
  searchParams?: { seed?: string; t?: string };
}

/**
 * Agent home: the console opens on the chat. `?seed=` pre-fills a service
 * prompt (from Services); `?t=` busts the thread for "New chat".
 */
export default function AppPage({ searchParams }: PageProps) {
  const seed = typeof searchParams?.seed === "string" ? searchParams.seed : null;
  const threadKey = typeof searchParams?.t === "string" ? searchParams.t : "default";
  return (
    <div className="h-[calc(100dvh-3.5rem)]">
      <AgentHomeClient key={threadKey} seed={seed} />
    </div>
  );
}
