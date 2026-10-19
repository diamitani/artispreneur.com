/** Load the artist's roadmap + profile from the database (server-only). Shared by Home and Ask Artie. */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { asIntakeProfile, type IntakeProfile } from "@/lib/intake";
import { listLibrary } from "@/lib/library/server";
import { factsFromLibrary } from "@/lib/home";
import { countArtistContracts } from "@/lib/vault/contracts";
import { buildRoadmap, customStepsFromTasks, type Roadmap, type RoadmapFacts } from "@/lib/roadmap";
import type { LibraryItem } from "@/lib/library/map";

export interface ArtistState {
  profile: IntakeProfile | null;
  /** Same rule as Home: a complete intake with an artist name. */
  profileComplete: boolean;
  roadmap: Roadmap;
  library: LibraryItem[];
  facts: RoadmapFacts;
  /** Tables that could not be read; the roadmap treats them as "not done" and says so. */
  unavailable: string[];
}

export async function loadArtistState(sb: SupabaseClient, userId: string): Promise<ArtistState> {
  const unavailable: string[] = [];
  const [profileRow, library, tracks, contracts, connect, workspace] = await Promise.all([
    sb.from("profiles").select("intake").eq("user_id", userId).maybeSingle(),
    listLibrary(sb, userId).catch(() => { unavailable.push("library"); return [] as LibraryItem[]; }),
    sb.from("catalog_tracks").select("id", { count: "exact", head: true }).eq("user_id", userId),
    countArtistContracts(sb, userId),
    sb.from("connect_accounts").select("id", { count: "exact", head: true }).eq("user_id", userId),
    sb.from("project_workspaces").select("tasks").eq("user_id", userId).maybeSingle(),
  ]);
  if (profileRow.error) unavailable.push("profile");
  if (tracks.error) unavailable.push("catalog");
  if (contracts === null) unavailable.push("contracts");
  if (connect.error) unavailable.push("payouts");
  if (workspace.error) unavailable.push("added steps");

  const profile = asIntakeProfile((profileRow.data as { intake?: unknown } | null)?.intake);
  const profileComplete = Boolean(profile?.artistName);
  const lib = factsFromLibrary(library, profileComplete);
  const facts: RoadmapFacts = {
    hasProfile: profileComplete,
    trackCount: tracks.error ? 0 : tracks.count ?? 0,
    contractCount: contracts ?? 0,
    epkCount: library.filter((i) => i.kind === "epk" || i.typeLabel === "EPK").length,
    hasReadyEpk: lib.hasEpk,
    hasStripeConnect: !connect.error && (connect.count ?? 0) > 0,
  };
  const custom = customStepsFromTasks((workspace.data as { tasks?: unknown } | null)?.tasks);
  return { profile, profileComplete, roadmap: buildRoadmap(facts, custom), library, facts, unavailable };
}
