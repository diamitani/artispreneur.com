import type { Metadata } from "next";
import OverviewClient from "@/components/dashboard/OverviewClient";
import { createServerAuthClient, createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Overview",
  description: "Your Artispreneur console: catalog, courses, directory, and the artist-development agent.",
};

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
        const { count, error } = await sb
          .from("catalog_tracks")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id);
        catalogCount = error ? null : count;
      }
    } catch {
      catalogCount = null;
    }
  }

  return <OverviewClient catalogCount={catalogCount} />;
}
