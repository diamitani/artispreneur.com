import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { catalogScopeError } from "@/lib/catana/workspace-safety";
import { loadBusinessIdentity } from "@/lib/vault/contracts";
import { SongRegistration } from "@/components/catalog/SongRegistration";
import type { SheetSong } from "@/lib/royalties/song-registry";

export const metadata: Metadata = { title: "Song registration and key sheet | Artispreneur" };
export const dynamic = "force-dynamic";

export default async function RegistrationPage() {
  if (!isSupabaseConfigured()) return <p className="p-8 text-sm text-ink">Storage isn&apos;t configured.</p>;
  const user = await getRequestUser();
  if (!user) redirect("/login?next=/app/catalog/registration");
  const sb = createServiceClient();
  const scope = await catalogScopeError(sb, user.id);
  if (scope) return <p className="p-8 text-sm text-ink">{scope.error}</p>;

  const [{ identity }, tracks, regs] = await Promise.all([
    loadBusinessIdentity(sb, user.id),
    sb.from("catalog_tracks").select("id,title,isrc,metadata").eq("user_id", user.id).order("created_at", { ascending: false }).limit(500),
    sb.from("spine_registrations").select("id,track_id,registry,external_ref,lookup_date").eq("user_id", user.id).eq("source", "self_report").limit(2000),
  ]);
  if (tracks.error || regs.error) return <p className="p-8 text-sm text-ink">We couldn&apos;t load your songs just now. Refresh to try again.</p>;

  const songs: SheetSong[] = (tracks.data ?? []).map((t) => {
    const writers = (t.metadata as { writers?: unknown } | null)?.writers;
    return {
      trackId: String(t.id),
      title: String(t.title ?? "Untitled"),
      isrc: String(t.isrc ?? ""),
      writers: Array.isArray(writers) ? writers.join(", ") : typeof writers === "string" ? writers : "",
      filings: (regs.data ?? [])
        .filter((r) => r.track_id === t.id)
        .map((r) => ({ id: String(r.id), registry: String(r.registry), workId: String(r.external_ref ?? ""), date: String(r.lookup_date ?? "") })),
    };
  });

  return <SongRegistration identity={identity} initialSongs={songs} />;
}
