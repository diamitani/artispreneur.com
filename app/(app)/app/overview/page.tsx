import type { Metadata } from "next";
import OverviewClient, { type AgentTask } from "@/components/dashboard/OverviewClient";
import { createServerAuthClient, createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { evaluateTaskPriority } from "@/lib/agent/jev";

export const metadata: Metadata = {
  title: "Overview",
  description: "Your Artispreneur console: catalog, courses, directory, and the artist-development agent.",
};

const RAW_TASKS = [
  { id: "task-1", title: "Write Press Release", context: "Needed for the upcoming single drop next week.", deskHref: "/app?seed=create-an-artist-bio", status: "In Progress" as const },
  { id: "task-2", title: "Spotify Playlist Pitch", context: "Pitching curators for the new R&B track.", deskHref: "/app?seed=add-music-to-collaborative-playlist", status: "Pending" as const },
  { id: "task-3", title: "Update EPK", context: "Update brand assets for the upcoming tour.", deskHref: "/app?seed=create-an-epk", status: "In Progress" as const },
  { id: "task-4", title: "Royalty Report Review", context: "Quarterly review of ASCAP statements.", deskHref: "/app?seed=claim-tracks-with-pro", status: "Complete" as const },
];

/**
 * Console overview. Stats read the real Supabase tables for the signed-in user.
 */
export default async function OverviewPage() {
  let catalogCount: number | null = null;

  if (isSupabaseConfigured()) {
    try {
      const supabase = createServerAuthClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const sb = createServiceClient();
        const { count } = await sb
          .from("catalog_tracks")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id);
        catalogCount = count ?? 0;
      }
    } catch {
      catalogCount = null;
    }
  }

  // TypeSafe AI Integration: Score and prioritize tasks
  const evaluatedPromises = RAW_TASKS.map(async (t) => {
    const evalResult = await evaluateTaskPriority(t.title, t.context);
    return {
      id: t.id,
      title: t.title,
      agent: evalResult.assignedDesk === "main" ? "HQ Agent" : 
             evalResult.assignedDesk.charAt(0).toUpperCase() + evalResult.assignedDesk.slice(1) + " Agent",
      deskHref: t.deskHref,
      priority: evalResult.priority,
      status: t.status,
      priorityScore: evalResult.priorityScore,
    } satisfies AgentTask & { priorityScore: number };
  });

  const resolvedTasks = await Promise.all(evaluatedPromises);
  resolvedTasks.sort((a, b) => b.priorityScore - a.priorityScore);

  return <OverviewClient catalogCount={catalogCount} initialTasks={resolvedTasks} />;
}
