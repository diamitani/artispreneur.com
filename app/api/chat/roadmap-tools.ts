/**
 * Ask Artie tools for the artist's own roadmap and profile (live reads).
 * Writes live in this file too (see the confirmation flow below).
 */
import { tool } from "ai";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadArtistState } from "@/lib/roadmap-server";
import { INTAKE_FIELDS, INTAKE_LABELS } from "@/lib/intake";

export const GET_ROADMAP_TOOL_NAME = "get_roadmap";
export const GET_PROFILE_TOOL_NAME = "get_profile";

export interface RoadmapToolCtx {
  sb: SupabaseClient;
  userId: string;
}

export function createGetRoadmapTool(ctx: RoadmapToolCtx) {
  return tool({
    description:
      "Read the artist's real roadmap from /app/home: the five built-in steps (done or not, and how each completes) plus steps they added. Call this whenever they ask about their roadmap, progress or next step. Never describe a roadmap without it.",
    inputSchema: z.object({}),
    execute: async () => {
      try {
        const s = await loadArtistState(ctx.sb, ctx.userId);
        const r = s.roadmap;
        return {
          ok: true,
          done: r.doneCount,
          total: r.total,
          next: r.next ? { step: r.next.n, title: r.next.title, link: r.next.href } : null,
          steps: r.steps.map((x) => ({ id: x.id, step: x.n, title: x.title, done: x.done, completes_when: x.completesWhen, link: x.href })),
          added_steps: r.custom.map((c) => ({ id: c.id, title: c.title, status: c.status, due: c.due ?? null })),
          unavailable: s.unavailable,
          view_at: "/app/home",
        };
      } catch {
        return { ok: false, error: "Your roadmap couldn't be loaded right now. Tell the artist plainly and point them to /app/home." };
      }
    },
  });
}

export function createGetProfileTool(ctx: RoadmapToolCtx) {
  return tool({
    description: "Read the artist's saved profile (intake answers: name, genre, city, career stage, PRO, EPK status, goal, bottleneck…). Use it instead of asking for facts you already have.",
    inputSchema: z.object({}),
    execute: async () => {
      try {
        const s = await loadArtistState(ctx.sb, ctx.userId);
        if (!s.profile) return { ok: true, complete: false, note: "The profile isn't complete. Ask the artist to finish /intake (about 3 minutes).", edit_at: "/intake" };
        const fields = Object.fromEntries(INTAKE_FIELDS.map((k) => [INTAKE_LABELS[k], s.profile![k] || null]));
        return { ok: true, complete: true, profile: fields, edit_at: "/app/vault/identity" };
      } catch {
        return { ok: false, error: "The profile couldn't be loaded right now. Say so plainly." };
      }
    },
  });
}
