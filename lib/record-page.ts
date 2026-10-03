import "server-only";
import { createServerAuthClient, createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { getArtistRecord, type ArtistRecord } from "@/lib/record";

/** Load the signed-in artist's record for a server page. Null = unavailable. */
export async function loadRecordForPage(): Promise<{ record: ArtistRecord | null; userId: string | null; email: string | null }> {
  if (!isSupabaseConfigured()) return { record: null, userId: null, email: null };
  try {
    const {
      data: { user },
    } = await createServerAuthClient().auth.getUser();
    if (!user) return { record: null, userId: null, email: null };
    const record = await getArtistRecord(createServiceClient(), user.id);
    return { record, userId: user.id, email: user.email ?? null };
  } catch {
    return { record: null, userId: null, email: null };
  }
}

export function formatRelative(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const mins = Math.round((Date.now() - then) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
