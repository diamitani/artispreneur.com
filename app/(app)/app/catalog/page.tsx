import {catalogScopeError} from "@/lib/catana/workspace-safety";
import type { Metadata } from "next";
import {
  createServerAuthClient,
  createServiceClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { getUserStorageQuota, StorageQuotaInfo } from "@/lib/catana/storage";
import { CatalogTrack, StorageQuota } from "@/components/catalog/types";
import CatalogClient from "@/components/catalog/CatalogClient";

export const metadata: Metadata = {
  title: "Music Catalog | Artispreneur",
  description: "Your master audio vault, ISRC database, splits, and AI rights auditor.",
};

const COLUMNS =
  "id,user_id,title,isrc,status,duration_seconds,bpm,musical_key,primary_genre,sub_genres,audio_file_url,audio_file_size,audio_format,completeness_score,sync_ready,copyright_alert,lyrics,audio_features,metadata,created_at";

export default async function CatalogPage() {
  let tracks: CatalogTrack[] = [];
  let quota: StorageQuota | null = null;
  let error: string | null = null;

  if (!isSupabaseConfigured()) {
    error = "Catalog is not configured yet. Supabase env vars are missing.";
  } else {
    try {
      const supabase = createServerAuthClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const sb = createServiceClient();
        const scopeError=await catalogScopeError(sb,user.id);
        if(scopeError)throw new Error(scopeError.error);
        const [tracksRes, quotaRes] = await Promise.all([
          sb
            .from("catalog_tracks")
            .select(COLUMNS)
            .eq("user_id", user.id)
            .order("created_at", { ascending: false }),
          getUserStorageQuota(sb, user.id),
        ]);

        if (tracksRes.error) {
          error = `Catalog read failed: ${tracksRes.error.message}`;
        } else {
          tracks = (tracksRes.data ?? []) as CatalogTrack[];
        }

        quota = quotaRes;
      }
    } catch (err) {
      error = err instanceof Error ? err.message : "Catalog read failed";
    }
  }

  if (error) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="rounded-ap border border-brand/40 bg-brand/10 p-5 text-sm text-ink">
          {error}
        </div>
      </div>
    );
  }

  return <CatalogClient initialTracks={tracks} initialQuota={quota} />;
}
