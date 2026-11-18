/**
 * Server-only runtime tools for Master ROSTR Agent:
 * - list_or_activate_rostr_skill: browse all 48+ skills, activate/deactivate, or register custom skills
 * - save_workspace_task: persist actionable tasks into the user's saved Supabase workspace
 * - dispatch_cloudflare_agent: run background / edge workflows via Cloudflare Workers + Durable Objects
 * - run_rostr_skill_playbook: load an activated skill's exact playbook & deliverables into context
 */
import "server-only";
import { tool } from "ai";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  listWorkspaceRuntimeSkills,
  registerCustomSkill,
  setSkillActivation,
} from "./runtime-skills";
import {
  getActiveWorkspace,
  loadUserWorkspaces,
  saveUserWorkspaces,
  type WorkspaceTask,
} from "./workspaces";
import { dispatchCloudflareAgent } from "./cloudflare";

export interface RuntimeAgentContext {
  userId: string;
  sb: SupabaseClient;
  workspaceId?: string;
}

export function getRuntimeWorkspaceTools(ctx: RuntimeAgentContext) {
  return {
    list_or_activate_rostr_skill: tool({
      description:
        "Inspect registered ROSTR skills in this workspace, activate/deactivate a skill by slug, or register a new custom skill.",
      inputSchema: z.object({
        action: z.enum(["list", "activate", "deactivate", "register"]),
        slug: z.string().optional().describe("Skill slug (required for activate/deactivate/register)"),
        query: z.string().optional().describe("Optional filter keyword for list"),
        name: z.string().optional().describe("Custom skill title (for register)"),
        desk: z.string().optional().describe("Specialist desk: main, business, press, release, booking, outreach, content"),
        tagline: z.string().optional().describe("One-line summary (for register)"),
        playbook: z.string().optional().describe("Step-by-step instructions (for register)"),
      }),
      execute: async (args) => {
        if (args.action === "list") {
          const res = await listWorkspaceRuntimeSkills(ctx.sb, ctx.userId, ctx.workspaceId);
          const q = args.query?.toLowerCase().trim() || "";
          const filtered = q
            ? res.skills.filter(
                (s) =>
                  s.slug.includes(q) ||
                  s.name.toLowerCase().includes(q) ||
                  s.category.toLowerCase().includes(q) ||
                  s.tagline.toLowerCase().includes(q),
              )
            : res.skills;
          return {
            workspaceId: res.workspaceId,
            total: res.skills.length,
            activeCount: res.skills.filter((s) => s.active).length,
            skills: filtered.slice(0, 20).map((s) => ({
              slug: s.slug,
              name: s.name,
              desk: s.desk,
              active: s.active,
              source: s.source,
              tagline: s.tagline,
            })),
          };
        }

        if (args.action === "activate" || args.action === "deactivate") {
          if (!args.slug) return { ok: false, error: "slug is required" };
          const res = await setSkillActivation(ctx.sb, ctx.userId, {
            slug: args.slug,
            active: args.action === "activate",
            workspaceId: ctx.workspaceId,
          });
          return res;
        }

        if (!args.slug || !args.name || !args.playbook) {
          return { ok: false, error: "slug, name, and playbook are required to register a custom skill." };
        }
        return await registerCustomSkill(ctx.sb, ctx.userId, {
          slug: args.slug,
          name: args.name,
          desk: args.desk || "main",
          category: "Custom",
          tagline: args.tagline || args.name,
          playbook: args.playbook,
          deliverables: ["Verified workspace deliverable"],
          steps: ["Gather verified facts", "Execute playbook", "Verify output"],
          guardrails: ["Never invent contacts, stats, dates, or split percentages"],
          tools: [],
          activate: true,
        });
      },
    }),

    run_rostr_skill_playbook: tool({
      description:
        "Load the complete playbook, guardrails, and deliverables for a registered ROSTR skill so you can execute it accurately (and auto-activate it if inactive).",
      inputSchema: z.object({
        slug: z.string().describe("Canonical skill slug, e.g. create-an-epk, create-split-sheet-agreement, register-with-pro"),
      }),
      execute: async ({ slug }) => {
        const res = await listWorkspaceRuntimeSkills(ctx.sb, ctx.userId, ctx.workspaceId);
        const found = res.skills.find((s) => s.slug === slug);
        if (!found) {
          return { ok: false, error: `Skill "${slug}" not found.` };
        }
        if (!found.active) {
          await setSkillActivation(ctx.sb, ctx.userId, {
            slug,
            active: true,
            workspaceId: res.workspaceId,
          });
        }
        return {
          ok: true,
          activated: true,
          skill: {
            slug: found.slug,
            name: found.name,
            desk: found.desk,
            deliverables: found.deliverables,
            inputs: found.inputs,
            steps: found.steps,
            guardrails: found.guardrails,
            playbook: found.playbook,
          },
        };
      },
    }),

    save_workspace_task: tool({
      description:
        "Read or save actionable tasks inside the artist or label user's persistent backend workspace.",
      inputSchema: z.object({
        action: z.enum(["list", "add", "update_status"]),
        title: z.string().optional(),
        description: z.string().optional(),
        skillSlug: z.string().optional(),
        artistSlot: z.string().optional().describe("For enterprise/label workspaces: which artist this task belongs to"),
        taskId: z.string().optional(),
        status: z.enum(["todo", "in_progress", "review", "completed"]).optional(),
      }),
      execute: async (args) => {
        const bundle = await loadUserWorkspaces(ctx.sb, ctx.userId);
        const ws = ctx.workspaceId
          ? bundle.workspaces.find((w) => w.id === ctx.workspaceId) ?? getActiveWorkspace(bundle)
          : getActiveWorkspace(bundle);

        if (args.action === "list") {
          return {
            workspaceId: ws.id,
            workspaceName: ws.name,
            mode: ws.mode,
            tasks: ws.tasks,
          };
        }

        const now = new Date().toISOString();
        let nextTasks: WorkspaceTask[] = [...ws.tasks];

        if (args.action === "add") {
          if (!args.title) return { ok: false, error: "title is required" };
          const task: WorkspaceTask = {
            id: `task-${crypto.randomUUID().slice(0, 8)}`,
            title: args.title.slice(0, 300),
            description: (args.description || "").slice(0, 2000),
            status: args.status || "todo",
            skillSlug: args.skillSlug,
            artistSlot: args.artistSlot,
            updatedAt: now,
          };
          nextTasks = [task, ...nextTasks];
        } else if (args.action === "update_status") {
          if (!args.taskId || !args.status) return { ok: false, error: "taskId and status are required" };
          nextTasks = nextTasks.map((t) =>
            t.id === args.taskId ? { ...t, status: args.status!, updatedAt: now } : t,
          );
        }

        const saved = await saveUserWorkspaces(ctx.sb, ctx.userId, {
          ...bundle,
          workspaces: bundle.workspaces.map((w) =>
            w.id === ws.id ? { ...w, tasks: nextTasks, updatedAt: now } : w,
          ),
        });
        if (!saved.ok) return saved;
        return {
          ok: true,
          workspaceId: ws.id,
          totalTasks: nextTasks.length,
          latestTask: nextTasks[0] ?? null,
        };
      },
    }),

    dispatch_cloudflare_agent: tool({
      description:
        "Dispatch an edge or durable background agent task to the Cloudflare Workers + Durable Objects runtime (falls back cleanly to local DAG when Cloudflare env is not set).",
      inputSchema: z.object({
        taskType: z.enum(["skill_run", "catalog_audit", "outreach_prep", "enterprise_rollup", "custom"]),
        goal: z.string().min(3).max(2000),
      }),
      execute: async ({ taskType, goal }) => {
        return await dispatchCloudflareAgent({
          userId: ctx.userId,
          workspaceId: ctx.workspaceId || "default-artist-os",
          taskType,
          goal,
        });
      },
    }),
  };
}
