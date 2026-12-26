/** Load the artist's roadmap + profile from the database (server-only). Shared by Home and Ask Artie. */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { readEin } from "@/lib/ein/status";
import { asIntakeProfile, type IntakeProfile } from "@/lib/intake";
import { listLibrary } from "@/lib/library/server";
import { factsFromLibrary } from "@/lib/home";
import { countArtistContracts } from "@/lib/vault/contracts";
import { CUSTOM_STEP_PREFIX, buildRoadmap, customStepsFromTasks, type CustomStep, type CustomStepStatus, type Roadmap, type RoadmapFacts } from "@/lib/roadmap";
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
  const [profileRow, library, tracks, audioTracks, contracts, connect, workspace, ein] = await Promise.all([
    sb.from("profiles").select("intake").eq("user_id", userId).maybeSingle(),
    listLibrary(sb, userId).catch(() => { unavailable.push("library"); return [] as LibraryItem[]; }),
    sb.from("catalog_tracks").select("id", { count: "exact", head: true }).eq("user_id", userId),
    sb.from("catalog_tracks").select("id", { count: "exact", head: true }).eq("user_id", userId).gt("audio_file_url", "").gt("audio_file_size", 0),
    countArtistContracts(sb, userId),
    sb.from("connect_accounts").select("id", { count: "exact", head: true }).eq("user_id", userId),
    sb.from("project_workspaces").select("tasks").eq("user_id", userId).maybeSingle(),
    readEin(sb, userId),
  ]);
  if (!ein) unavailable.push("EIN");
  if (profileRow.error) unavailable.push("profile");
  if (tracks.error) unavailable.push("catalog");
  if (audioTracks.error) unavailable.push("catalog audio");
  if (contracts === null) unavailable.push("contracts");
  if (connect.error) unavailable.push("payouts");
  if (workspace.error) unavailable.push("added steps");

  const profile = asIntakeProfile((profileRow.data as { intake?: unknown } | null)?.intake);
  const profileComplete = Boolean(profile?.artistName);
  const lib = factsFromLibrary(library, profileComplete);
  const facts: RoadmapFacts = {
    einDone: ein?.status === "done",
    hasProfile: profileComplete,
    trackCount: tracks.error ? 0 : tracks.count ?? 0,
    audioTrackCount: audioTracks.error ? 0 : audioTracks.count ?? 0,
    contractCount: contracts ?? 0,
    epkCount: library.filter((i) => i.kind === "epk" || i.typeLabel === "EPK").length,
    hasReadyEpk: lib.hasEpk,
    hasStripeConnect: !connect.error && (connect.count ?? 0) > 0,
  };
  const custom = customStepsFromTasks((workspace.data as { tasks?: unknown } | null)?.tasks);
  return { profile, profileComplete, roadmap: buildRoadmap(facts, custom), library, facts, unavailable };
}

// ---------------------------------------------------------------------------
// Writes: steps the artist adds live in project_workspaces.tasks (shown on
// Home and in /app/projects). Optimistic concurrency on `revision`.
// ---------------------------------------------------------------------------

export type WriteResult = { ok: true; step: CustomStep } | { ok: false; error: string };

function categoryFor(title: string): string {
  if (/\b(show|gig|tour|book|venue|festival|open mic)\b/i.test(title)) return "Live & Booking";
  if (/\b(track|release|upload|master|isrc|single|ep|album)\b/i.test(title)) return "Catalogue & Assets";
  if (/\b(pro|ascap|bmi|sesac|royalt|mlc|publish)\b/i.test(title)) return "PRO & Royalties";
  if (/\b(llc|ein|bank|entity|tax)\b/i.test(title)) return "Legal & Entity";
  if (/\b(merch|sell|store|sync|license)\b/i.test(title)) return "Monetization";
  return "Marketing & PR";
}

async function mutateTasks(
  sb: SupabaseClient,
  userId: string,
  change: (tasks: Record<string, unknown>[]) => { tasks: Record<string, unknown>[]; step: CustomStep } | { error: string },
): Promise<WriteResult> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data, error } = await sb.from("project_workspaces").select("tasks,revision").eq("user_id", userId).maybeSingle();
    if (error) return { ok: false, error: "Your roadmap storage isn't available right now." };
    const current = Array.isArray(data?.tasks) ? (data!.tasks as Record<string, unknown>[]) : [];
    const next = change(current);
    if ("error" in next) return { ok: false, error: next.error };
    const now = new Date().toISOString();
    if (!data) {
      const ins = await sb.from("project_workspaces").insert({ user_id: userId, tasks: next.tasks, agent_setup: null, revision: 1, updated_at: now });
      if (!ins.error) return { ok: true, step: next.step };
      continue; // created concurrently: re-read and retry
    }
    const rev = Number(data.revision) || 1;
    const upd = await sb.from("project_workspaces").update({ tasks: next.tasks, revision: rev + 1, updated_at: now })
      .eq("user_id", userId).eq("revision", rev).select("revision").maybeSingle();
    if (upd.error) return { ok: false, error: "Your roadmap couldn't be saved right now." };
    if (upd.data) return { ok: true, step: next.step };
  }
  return { ok: false, error: "Your roadmap changed while saving. Nothing was changed; try again." };
}

export function addRoadmapStep(sb: SupabaseClient, userId: string, input: { title: string; description?: string; due?: string }): Promise<WriteResult> {
  return mutateTasks(sb, userId, (tasks) => {
    if (customStepsFromTasks(tasks).length >= 50) return { error: "The roadmap holds up to 50 added steps." };
    const id = `${CUSTOM_STEP_PREFIX}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const dueOffset = input.due ? Math.max(0, Math.round((Date.parse(`${input.due}T00:00:00Z`) - Date.now()) / 86_400_000)) : 14;
    const task = {
      id, title: input.title, description: input.description ?? "", status: "todo",
      category: categoryFor(input.title), phase: "Phase 1: Foundation", priority: "medium",
      assignee: "Artist (You)", dueDateOffsetDays: dueOffset, starterPrompt: `Help me with: ${input.title}`,
      ...(input.due ? { due: input.due } : {}), source: "artie",
    };
    const step: CustomStep = { id, title: input.title, description: input.description ?? "", status: "todo", ...(input.due ? { due: input.due } : {}) };
    return { tasks: [...tasks, task], step };
  });
}

export function setRoadmapStepStatus(sb: SupabaseClient, userId: string, stepId: string, status: CustomStepStatus): Promise<WriteResult> {
  return mutateTasks(sb, userId, (tasks) => {
    const i = tasks.findIndex((t) => t?.id === stepId);
    if (i < 0 || !stepId.startsWith(CUSTOM_STEP_PREFIX)) return { error: "That step isn't on the roadmap." };
    const updated = { ...tasks[i], status };
    const step = customStepsFromTasks([updated])[0];
    return { tasks: tasks.map((t, j) => (j === i ? updated : t)), step };
  });
}
