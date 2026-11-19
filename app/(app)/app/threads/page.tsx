import type { Metadata } from "next";
import ThreadsClient from "@/components/dashboard/threads/ThreadsClient";

export const metadata: Metadata = {
  title: "Threads",
  description:
    "Every agent chat across every project — pinned, grouped by day, ready to pick up.",
};

interface PageProps {
  searchParams?: { thread?: string };
}

/**
 * Threads shell. `?thread=` deep-links one chat (from the command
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
