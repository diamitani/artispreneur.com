/**
 * Which agents and skills A2A exposes: exactly the skills the app's run
 * harness can execute today (an agents/<slug>/ folder with no tools, whose
 * skill is a shop skill the app can entitlement-check). Nothing is listed
 * that would not run; adding a runnable skill to the harness adds it here.
 */
import { ROSTR_AGENTS } from "@/lib/rostr/agents";
import { rostrSkill } from "@/lib/rostr/skills";
import { getSkill } from "@/lib/skills/catalog";
import type { CardAgent, CardSkill } from "./protocol";

const ACRONYMS = new Set(["pro", "ein", "llc", "epk", "dsp"]);
export function agentName(slug: string): string {
  return slug.split("-").map((w) => (ACRONYMS.has(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1))).join(" ");
}

export function a2aAgents(): CardAgent[] {
  const byOwner = new Map<string, CardSkill[]>();
  for (const def of ROSTR_AGENTS) {
    if (def.manifest.allowedTools.length > 0) continue;
    const contract = rostrSkill(def.manifest.skillName);
    if (!contract || contract.kind !== "shop" || contract.availability !== "queued_only" || !contract.owner) continue;
    const pkg = getSkill(contract.id);
    const skill: CardSkill = {
      id: contract.id,
      name: contract.title,
      description: pkg?.tagline ?? contract.title,
      tags: [contract.owner, ...(pkg?.deliverables ?? []).slice(0, 3)],
      ...(pkg?.starter ? { examples: [pkg.starter] } : {}),
    };
    byOwner.set(contract.owner, [...(byOwner.get(contract.owner) ?? []), skill]);
  }
  return Array.from(byOwner, ([slug, skills]) => ({ slug, name: agentName(slug), skills })).sort((a, b) => a.slug.localeCompare(b.slug));
}

export function a2aAgent(slug: string): CardAgent | undefined {
  return a2aAgents().find((a) => a.slug === slug);
}

/** A2A is off unless both flags are set: its own, and the harness it runs on. */
export function a2aEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.A2A_ENABLED?.trim() === "true" && env.ARTISPRENEUR_HARNESS_ENABLED?.trim() === "true";
}
