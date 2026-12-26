/**
 * Ask Artie tools for the artist's own roadmap and profile (live reads).
 * Writes live in this file too (see the confirmation flow below).
 */
import { tool } from "ai";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addRoadmapStep, loadArtistState, setRoadmapStepStatus } from "@/lib/roadmap-server";
import { confirmField, gateWrite, type WriteTurn } from "./write-gate";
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
      "Read the artist's real roadmap from /app/home: the six built-in steps (EIN first) (done or not, and how each completes) plus steps they added. Call this whenever they ask about their roadmap, progress or next step. Never describe a roadmap without it.",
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
        return { ok: true, complete: true, profile: fields, edit_at: "/app/contracts/identity" };
      } catch {
        return { ok: false, error: "The profile couldn't be loaded right now. Say so plainly." };
      }
    },
  });
}

// ---------------------------------------------------------------------------
// Writes. Every write is two-turn (lib/agent/confirm.ts + proposals.ts): the
// first call stores a proposal and returns "Go ahead?"; after the artist says
// yes, the next turn repeats the same call with confirm=true. Replies must
// come from the returned state, never from intent.
// ---------------------------------------------------------------------------

export const ADD_ROADMAP_STEP_TOOL_NAME = "add_roadmap_step";
export const UPDATE_ROADMAP_STEP_TOOL_NAME = "update_roadmap_step";

export interface RoadmapWriteCtx extends RoadmapToolCtx, WriteTurn {}

async function liveRoadmap(ctx: RoadmapToolCtx) {
  const r = (await loadArtistState(ctx.sb, ctx.userId)).roadmap;
  return {
    done: r.doneCount, total: r.total,
    next: r.next ? `${r.next.n}. ${r.next.title}` : null,
    added_steps: r.custom.map((c) => ({ id: c.id, title: c.title, status: c.status, due: c.due ?? null })),
    view_at: "/app/home",
  };
}

const dueSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD").optional();
const confirmSchema = z.boolean().optional().describe(confirmField);

export function createAddRoadmapStepTool(ctx: RoadmapWriteCtx) {
  return tool({
    description:
      "Add a step to the artist's roadmap (shown on /app/home and /app/projects). Not for submissions or contacts. Two turns: call without confirm to propose, ask the artist \"Go ahead?\", then after they agree call again with the same arguments and confirm=true. Report only what the result says.",
    inputSchema: z.object({
      title: z.string().min(3).max(120),
      description: z.string().max(400).optional(),
      due: dueSchema,
      confirm: confirmSchema,
    }),
    execute: async ({ title, description, due, confirm }) => {
      const payload = { title: title.trim(), description: description?.trim() ?? "", due: due ?? null };
      const summary = `I'll add "${payload.title}"${due ? ` (due ${due})` : ""} to your roadmap.`;
      const gated = await gateWrite(ctx, ADD_ROADMAP_STEP_TOOL_NAME, payload, summary, confirm);
      if (gated) return gated;
      try {
        const res = await addRoadmapStep(ctx.sb, ctx.userId, { title: payload.title, description: payload.description, due: due ?? undefined });
        if (!res.ok) return { ok: false, changed: false, error: res.error };
        return { ok: true, changed: true, added: res.step, roadmap_now: await liveRoadmap(ctx) };
      } catch {
        return { ok: false, changed: false, error: "The roadmap couldn't be saved. Nothing was changed." };
      }
    },
  });
}

const BUILT_IN = new Set<string>(["ein", "profile", "catalog", "splits", "epk", "storefront"]);

export function createUpdateRoadmapStepTool(ctx: RoadmapWriteCtx) {
  return tool({
    description:
      "Change the status of a roadmap step. Built-in steps (profile, catalog, splits, epk, storefront) complete automatically from real records and can't be ticked by hand: this tool says how to complete them. Steps the artist added (ids starting step-) can be updated with the same two-turn confirmation as add_roadmap_step.",
    inputSchema: z.object({
      step_id: z.string().min(2).max(60).describe("Built-in id (e.g. catalog) or an added step id (step-…), from get_roadmap"),
      status: z.enum(["todo", "in_progress", "review", "completed"]),
      confirm: confirmSchema,
    }),
    execute: async ({ step_id, status, confirm }) => {
      try {
        if (BUILT_IN.has(step_id)) {
          const s = (await loadArtistState(ctx.sb, ctx.userId)).roadmap.steps.find((x) => x.id === step_id)!;
          return {
            ok: false, changed: false, cannot_mark_manually: true,
            step: `${s.n}. ${s.title}`, currently: s.done ? "done" : "not done",
            completes_when: s.completesWhen, do_it_here: s.href,
            instruction: "Tell the artist this step completes on its own when the real thing exists, and link where to do it. Don't claim it changed.",
          };
        }
        const payload = { step_id, status };
        const current = (await loadArtistState(ctx.sb, ctx.userId)).roadmap.custom.find((c) => c.id === step_id);
        if (!current) return { ok: false, changed: false, error: "That step isn't on the roadmap. Call get_roadmap for the ids." };
        const summary = `I'll mark "${current.title}" as ${status.replace("_", " ")}.`;
        const gated = await gateWrite(ctx, UPDATE_ROADMAP_STEP_TOOL_NAME, payload, summary, confirm);
        if (gated) return gated;
        const res = await setRoadmapStepStatus(ctx.sb, ctx.userId, step_id, status);
        if (!res.ok) return { ok: false, changed: false, error: res.error };
        return { ok: true, changed: true, updated: res.step, roadmap_now: await liveRoadmap(ctx) };
      } catch {
        return { ok: false, changed: false, error: "The roadmap couldn't be saved. Nothing was changed." };
      }
    },
  });
}
