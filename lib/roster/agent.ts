/** The roster as Ask Artie and MCP clients read it. One shape, built from the same snapshot as the page. */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SCOPE_COPY } from "./model";
import { loadRosterSnapshot } from "./server";

const MAX_ACTIONS = 50;

export async function readRosterForAgent(sb: SupabaseClient, ownerId: string): Promise<Record<string, unknown> & { ok: boolean }> {
  try {
    const r = await loadRosterSnapshot(sb, ownerId);
    if (!r) return { ok: true, has_roster: false, note: "No roster yet. They can set one up at /app/label-os." };
    return {
      ok: true,
      has_roster: true,
      roster: r.workspace.name,
      seats: r.seats,
      open_invites: r.invites.length,
      artists: r.artists.map((a) => ({
        name: a.name,
        shares: a.scopes.map((s) => SCOPE_COPY[s].label),
        songs: a.songs,
        things_to_fix: a.actionCount,
        ...(a.paused ? { paused: "More artists than seats, so these records were not read." } : {}),
        ...(a.unavailable.length ? { could_not_load: a.unavailable.map((s) => SCOPE_COPY[s].label) } : {}),
      })),
      fix_first: r.actions.slice(0, MAX_ACTIONS).map((a) => ({ artist: a.artist, what: a.title, detail: a.detail, deadline: a.deadline })),
      more_to_fix: Math.max(0, r.actions.length - MAX_ACTIONS),
      view_at: "/app/label-os",
    };
  } catch {
    return { ok: false, error: "The roster couldn't be loaded right now. Say so plainly; don't guess." };
  }
}
