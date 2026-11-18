/**
 * ROSTR Runtime Skill Registry & Activation Engine.
 *
 * Unifies all 48+ Artispreneur music-business skills (`lib/skills/catalog.ts`)
 * plus ROSTR Registry contracts (`lib/rostr/skill-registry.json`) and user-registered
 * custom skills into a live, activatable runtime per workspace.
 */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getSkills, type Skill } from "@/lib/skills/catalog";
import { rostrSkill } from "./skills";
import {
  getActiveWorkspace,
  loadUserWorkspaces,
  saveUserWorkspaces,
  type CustomSkillRecord,
  type UserWorkspaceBundle,
} from "./workspaces";

export interface RuntimeSkillEntry {
  slug: string;
  name: string;
  desk: string;
  category: string;
  tagline: string;
  blurb: string;
  deliverables: string[];
  inputs: string[];
  steps: string[];
  guardrails: string[];
  tools: string[];
  playbook: string;
  active: boolean;
  source: "core" | "custom";
  rostrContractVersion: string | null;
}

export const RegisterSkillSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{1,79}$/, "Slug must be lowercase kebab-case (2-80 chars)"),
  name: z.string().trim().min(2).max(120),
  desk: z.string().trim().min(2).max(40).default("main"),
  category: z.string().trim().min(2).max(60).default("Custom"),
  tagline: z.string().trim().min(4).max(200),
  playbook: z.string().trim().min(10).max(8000),
  deliverables: z.array(z.string().trim().min(1).max(200)).max(12).default([]),
  steps: z.array(z.string().trim().min(1).max(300)).max(15).default([]),
  guardrails: z.array(z.string().trim().min(1).max(300)).max(12).default([]),
  tools: z.array(z.string().trim().min(1).max(80)).max(12).default([]),
  activate: z.boolean().optional().default(true),
});

export const ToggleSkillSchema = z.object({
  slug: z.string().trim().min(2).max(80),
  active: z.boolean(),
  workspaceId: z.string().optional(),
});

function coreToRuntimeEntry(skill: Skill, activeSet: Set<string>): RuntimeSkillEntry {
  const contract = rostrSkill(skill.slug);
  return {
    slug: skill.slug,
    name: skill.name,
    desk: skill.desk,
    category: skill.category,
    tagline: skill.tagline,
    blurb: skill.blurb,
    deliverables: skill.deliverables,
    inputs: skill.inputs,
    steps: skill.steps,
    guardrails: skill.guardrails,
    tools: skill.tools,
    playbook: skill.playbook,
    active: activeSet.has(skill.slug),
    source: "core",
    rostrContractVersion: contract?.version ?? "2.0.0",
  };
}

function customToRuntimeEntry(skill: CustomSkillRecord, activeSet: Set<string>): RuntimeSkillEntry {
  return {
    slug: skill.slug,
    name: skill.name,
    desk: skill.desk,
    category: skill.category,
    tagline: skill.tagline,
    blurb: skill.tagline,
    deliverables: skill.deliverables,
    inputs: ["Artist profile and workspace context"],
    steps: skill.steps,
    guardrails: skill.guardrails.length > 0
      ? skill.guardrails
      : ["Never invent facts, contacts, stats, or split percentages"],
    tools: skill.tools,
    playbook: skill.playbook,
    active: activeSet.has(skill.slug) || skill.active,
    source: "custom",
    rostrContractVersion: "custom-1.0.0",
  };
}

export function listCatalogSkillsReadOnly(): RuntimeSkillEntry[] {
  const defaultSet = new Set([
    "create-an-epk",
    "create-an-artist-bio",
    "create-split-sheet-agreement",
    "register-with-pro",
    "release-music-with-dsp",
    "booking-outreach",
    "generate-social-media-content",
    "artist-profile",
  ]);
  return getSkills().map((s) => coreToRuntimeEntry(s, defaultSet));
}

export async function listWorkspaceRuntimeSkills(
  sb: SupabaseClient,
  userId: string,
  workspaceId?: string,
): Promise<{
  bundle: UserWorkspaceBundle;
  workspaceId: string;
  skills: RuntimeSkillEntry[];
}> {
  const bundle = await loadUserWorkspaces(sb, userId);
  const ws = workspaceId
    ? bundle.workspaces.find((w) => w.id === workspaceId) ?? getActiveWorkspace(bundle)
    : getActiveWorkspace(bundle);

  const activeSet = new Set(ws.activeSkills);
  const core = getSkills().map((s) => coreToRuntimeEntry(s, activeSet));
  const custom = bundle.customSkills.map((c) => customToRuntimeEntry(c, activeSet));

  return {
    bundle,
    workspaceId: ws.id,
    skills: [...custom, ...core],
  };
}

export async function setSkillActivation(
  sb: SupabaseClient,
  userId: string,
  input: { slug: string; active: boolean; workspaceId?: string },
): Promise<{ ok: true; activeSkills: string[]; skill: RuntimeSkillEntry } | { ok: false; status: number; error: string }> {
  const bundle = await loadUserWorkspaces(sb, userId);
  const ws = input.workspaceId
    ? bundle.workspaces.find((w) => w.id === input.workspaceId)
    : getActiveWorkspace(bundle);
  if (!ws) return { ok: false, status: 404, error: "Workspace not found." };

  const core = getSkills().find((s) => s.slug === input.slug);
  const custom = bundle.customSkills.find((s) => s.slug === input.slug);
  if (!core && !custom) {
    return { ok: false, status: 404, error: `Skill "${input.slug}" is not registered.` };
  }

  const set = new Set(ws.activeSkills);
  if (input.active) set.add(input.slug);
  else set.delete(input.slug);

  const nextWorkspaces = bundle.workspaces.map((w) =>
    w.id === ws.id
      ? { ...w, activeSkills: Array.from(set), updatedAt: new Date().toISOString() }
      : w,
  );
  const nextCustom = bundle.customSkills.map((c) =>
    c.slug === input.slug ? { ...c, active: input.active } : c,
  );

  const saved = await saveUserWorkspaces(sb, userId, {
    ...bundle,
    workspaces: nextWorkspaces,
    customSkills: nextCustom,
  });
  if (!saved.ok) return saved;

  const updatedSet = new Set(set);
  const skill = core
    ? coreToRuntimeEntry(core, updatedSet)
    : customToRuntimeEntry(nextCustom.find((c) => c.slug === input.slug)!, updatedSet);

  return { ok: true, activeSkills: Array.from(set), skill };
}

export async function registerCustomSkill(
  sb: SupabaseClient,
  userId: string,
  rawInput: z.infer<typeof RegisterSkillSchema>,
): Promise<{ ok: true; skill: RuntimeSkillEntry } | { ok: false; status: number; error: string }> {
  const bundle = await loadUserWorkspaces(sb, userId);
  const ws = getActiveWorkspace(bundle);

  if (getSkills().some((s) => s.slug === rawInput.slug)) {
    return { ok: false, status: 409, error: `Built-in skill "${rawInput.slug}" already exists.` };
  }

  const now = new Date().toISOString();
  const record: CustomSkillRecord = {
    slug: rawInput.slug,
    name: rawInput.name,
    desk: rawInput.desk,
    category: rawInput.category,
    tagline: rawInput.tagline,
    playbook: rawInput.playbook,
    deliverables: rawInput.deliverables.length > 0 ? rawInput.deliverables : ["Verified Markdown deliverable"],
    steps: rawInput.steps.length > 0 ? rawInput.steps : ["Gather verified artist inputs", "Draft deliverable", "Run Calibrated Truth check"],
    guardrails: rawInput.guardrails.length > 0
      ? rawInput.guardrails
      : ["Never invent contacts, stats, dates, or split percentages"],
    tools: rawInput.tools,
    active: rawInput.activate,
    registeredAt: now,
  };

  const filteredCustom = bundle.customSkills.filter((c) => c.slug !== record.slug);
  const nextCustom = [record, ...filteredCustom];

  const activeSet = new Set(ws.activeSkills);
  if (record.active) activeSet.add(record.slug);
  else activeSet.delete(record.slug);

  const nextWorkspaces = bundle.workspaces.map((w) =>
    w.id === ws.id
      ? { ...w, activeSkills: Array.from(activeSet), updatedAt: now }
      : w,
  );

  const saved = await saveUserWorkspaces(sb, userId, {
    ...bundle,
    workspaces: nextWorkspaces,
    customSkills: nextCustom,
  });
  if (!saved.ok) return saved;

  return { ok: true, skill: customToRuntimeEntry(record, activeSet) };
}
