/**
 * User-scoped ROSTR Workspaces (Independent Artist + Enterprise/Agency Roster).
 *
 * Persisted securely in Supabase (`project_workspaces` with strict user_id
 * ownership and optimistic revision locking; optionally mirrored to
 * `rostr_workspaces` when migration 027 is applied).
 */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getSkills } from "@/lib/skills/catalog";

export type WorkspaceMode = "independent" | "enterprise";

export interface WorkspaceTask {
  id: string;
  title: string;
  description: string;
  status: "todo" | "in_progress" | "review" | "completed";
  skillSlug?: string;
  artistSlot?: string;
  updatedAt?: string;
}

export interface CustomSkillRecord {
  slug: string;
  name: string;
  desk: string;
  category: string;
  tagline: string;
  playbook: string;
  deliverables: string[];
  steps: string[];
  guardrails: string[];
  tools: string[];
  active: boolean;
  registeredAt: string;
}

export interface WorkspaceProfile {
  id: string;
  name: string;
  mode: WorkspaceMode;
  artistName: string;
  rosterSeats: number;
  rosterArtists: string[];
  activeSkills: string[];
  tasks: WorkspaceTask[];
  createdAt: string;
  updatedAt: string;
}

export interface UserWorkspaceBundle {
  activeWorkspaceId: string;
  workspaces: WorkspaceProfile[];
  customSkills: CustomSkillRecord[];
  revision: number;
}

export const CreateWorkspaceSchema = z.object({
  name: z.string().min(2).max(120),
  mode: z.enum(["independent", "enterprise"]).default("independent"),
  artistName: z.string().max(120).optional().default(""),
  rosterSeats: z.number().int().min(1).max(250).optional().default(1),
  rosterArtists: z.array(z.string().max(120)).max(50).optional().default([]),
});

export const UpdateWorkspaceSchema = z.object({
  workspaceId: z.string().min(1).max(80),
  name: z.string().min(2).max(120).optional(),
  mode: z.enum(["independent", "enterprise"]).optional(),
  artistName: z.string().max(120).optional(),
  rosterSeats: z.number().int().min(1).max(250).optional(),
  rosterArtists: z.array(z.string().max(120)).max(50).optional(),
  tasks: z
    .array(
      z.object({
        id: z.string().min(1).max(120),
        title: z.string().min(1).max(300),
        description: z.string().max(2000).default(""),
        status: z.enum(["todo", "in_progress", "review", "completed"]),
        skillSlug: z.string().max(80).optional(),
        artistSlot: z.string().max(120).optional(),
        updatedAt: z.string().optional(),
      }),
    )
    .max(200)
    .optional(),
  setActive: z.boolean().optional(),
});

const DEFAULT_ACTIVE_SLUGS = [
  "create-an-epk",
  "create-an-artist-bio",
  "create-split-sheet-agreement",
  "register-with-pro",
  "release-music-with-dsp",
  "booking-outreach",
  "generate-social-media-content",
  "artist-profile",
];

function defaultActiveSkills(): string[] {
  const known = new Set(getSkills().map((s) => s.slug));
  return DEFAULT_ACTIVE_SLUGS.filter((s) => known.has(s));
}

function makeDefaultWorkspace(artistName = ""): WorkspaceProfile {
  const now = new Date().toISOString();
  return {
    id: "default-artist-os",
    name: artistName ? `${artistName} Workspace` : "My Artist Workspace",
    mode: "independent",
    artistName,
    rosterSeats: 1,
    rosterArtists: artistName ? [artistName] : [],
    activeSkills: defaultActiveSkills(),
    tasks: [],
    createdAt: now,
    updatedAt: now,
  };
}

function sanitizeBundle(rawRow: {
  tasks?: unknown;
  agent_setup?: unknown;
  revision?: number;
} | null): UserWorkspaceBundle {
  const setup = (rawRow?.agent_setup && typeof rawRow.agent_setup === "object"
    ? rawRow.agent_setup
    : {}) as Record<string, unknown>;
  const rostr = (setup.rostrRuntime && typeof setup.rostrRuntime === "object"
    ? setup.rostrRuntime
    : {}) as Record<string, unknown>;

  const legacyTasks = Array.isArray(rawRow?.tasks) ? (rawRow.tasks as WorkspaceTask[]) : [];
  const rawWorkspaces = Array.isArray(rostr.workspaces) ? (rostr.workspaces as WorkspaceProfile[]) : [];

  const workspaces: WorkspaceProfile[] =
    rawWorkspaces.length > 0
      ? rawWorkspaces.map((w) => ({
          id: String(w.id || "default-artist-os"),
          name: String(w.name || "My Artist Workspace"),
          mode: w.mode === "enterprise" ? "enterprise" : "independent",
          artistName: String(w.artistName || ""),
          rosterSeats: Number.isFinite(Number(w.rosterSeats)) ? Math.max(1, Number(w.rosterSeats)) : 1,
          rosterArtists: Array.isArray(w.rosterArtists) ? w.rosterArtists.map(String) : [],
          activeSkills: Array.isArray(w.activeSkills) ? w.activeSkills.map(String) : defaultActiveSkills(),
          tasks: Array.isArray(w.tasks) ? w.tasks : [],
          createdAt: String(w.createdAt || new Date().toISOString()),
          updatedAt: String(w.updatedAt || new Date().toISOString()),
        }))
      : [
          {
            ...makeDefaultWorkspace(),
            tasks: legacyTasks,
          },
        ];

  const activeIdRaw = typeof rostr.activeWorkspaceId === "string" ? rostr.activeWorkspaceId : workspaces[0].id;
  const activeWorkspaceId = workspaces.some((w) => w.id === activeIdRaw) ? activeIdRaw : workspaces[0].id;
  const customSkills = Array.isArray(rostr.customSkills) ? (rostr.customSkills as CustomSkillRecord[]) : [];

  return {
    activeWorkspaceId,
    workspaces,
    customSkills,
    revision: typeof rawRow?.revision === "number" && rawRow.revision > 0 ? rawRow.revision : 0,
  };
}

export async function loadUserWorkspaces(
  sb: SupabaseClient,
  userId: string,
): Promise<UserWorkspaceBundle> {
  const { data } = await sb
    .from("project_workspaces")
    .select("tasks,agent_setup,revision")
    .eq("user_id", userId)
    .maybeSingle();

  if (data) {
    return sanitizeBundle(data);
  }

  // Provision initial saved workspace on first read so every signed-in user has a real record.
  const { data: profile } = await sb
    .from("profiles")
    .select("intake")
    .eq("user_id", userId)
    .maybeSingle();
  const intake = (profile?.intake && typeof profile.intake === "object"
    ? profile.intake
    : {}) as Record<string, unknown>;
  const artistName = typeof intake.artistName === "string" ? intake.artistName.trim() : "";

  const initialWorkspace = makeDefaultWorkspace(artistName);
  const initialSetup = {
    rostrRuntime: {
      activeWorkspaceId: initialWorkspace.id,
      workspaces: [initialWorkspace],
      customSkills: [],
    },
  };

  const { data: inserted } = await sb
    .from("project_workspaces")
    .insert({
      user_id: userId,
      tasks: [],
      agent_setup: initialSetup,
      revision: 1,
      updated_at: new Date().toISOString(),
    })
    .select("tasks,agent_setup,revision")
    .maybeSingle();

  if (inserted) {
    return sanitizeBundle(inserted);
  }

  return {
    activeWorkspaceId: initialWorkspace.id,
    workspaces: [initialWorkspace],
    customSkills: [],
    revision: 0,
  };
}

export async function saveUserWorkspaces(
  sb: SupabaseClient,
  userId: string,
  bundle: UserWorkspaceBundle,
): Promise<{ ok: true; bundle: UserWorkspaceBundle } | { ok: false; status: number; error: string }> {
  const { data: existingRow } = await sb
    .from("project_workspaces")
    .select("agent_setup,revision")
    .eq("user_id", userId)
    .maybeSingle();

  const existingSetup = (existingRow?.agent_setup && typeof existingRow.agent_setup === "object"
    ? existingRow.agent_setup
    : {}) as Record<string, unknown>;

  const activeWs = bundle.workspaces.find((w) => w.id === bundle.activeWorkspaceId) ?? bundle.workspaces[0];
  const nextSetup = {
    ...existingSetup,
    rostrRuntime: {
      activeWorkspaceId: activeWs.id,
      workspaces: bundle.workspaces,
      customSkills: bundle.customSkills,
    },
  };

  const now = new Date().toISOString();
  if (!existingRow) {
    const { data, error } = await sb
      .from("project_workspaces")
      .insert({
        user_id: userId,
        tasks: activeWs.tasks,
        agent_setup: nextSetup,
        revision: 1,
        updated_at: now,
      })
      .select("tasks,agent_setup,revision")
      .maybeSingle();
    if (error || !data) {
      return { ok: false, status: 503, error: "Could not create user workspace." };
    }
    return { ok: true, bundle: sanitizeBundle(data) };
  }

  const expectedRev = existingRow.revision ?? bundle.revision;
  const { data, error } = await sb
    .from("project_workspaces")
    .update({
      tasks: activeWs.tasks,
      agent_setup: nextSetup,
      revision: expectedRev + 1,
      updated_at: now,
    })
    .eq("user_id", userId)
    .eq("revision", expectedRev)
    .select("tasks,agent_setup,revision")
    .maybeSingle();

  if (error) return { ok: false, status: 503, error: "Could not save user workspace." };
  if (!data) return { ok: false, status: 409, error: "Workspace changed elsewhere. Reload and retry." };
  return { ok: true, bundle: sanitizeBundle(data) };
}

export function getActiveWorkspace(bundle: UserWorkspaceBundle): WorkspaceProfile {
  return bundle.workspaces.find((w) => w.id === bundle.activeWorkspaceId) ?? bundle.workspaces[0];
}
