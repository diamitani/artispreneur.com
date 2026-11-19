import type { Metadata } from "next";
import ThreadsClient from "@/components/dashboard/threads/ThreadsClient";

export const metadata: Metadata = {
  title: "Agent Workspace",
  description:
    "The Agent Workspace: projects, chat threads, and thread history — every agent chat across every project, ready to pick up.",
};

interface PageProps {
  searchParams?: { thread?: string };
}

/**
 * Agent Workspace. `?thread=` deep-links one chat (from the command
 * palette and the Overview continue card). Additive route: /app and
 * /app/projects/[id] keep their existing behavior.
 */
export default function ThreadsPage({ searchParams }: PageProps) {
  const threadId =
    typeof searchParams?.thread === "string" ? searchParams.thread : null;
  return (
    <div className="h-[calc(100dvh-3.5rem)]">
      <ThreadsClient initialThreadId={threadId} />
    </div>
  );
}
