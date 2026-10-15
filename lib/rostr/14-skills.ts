/** Typed, source-linked catalog for PAL reservation. Generated from the 51
 * tracked agents/manifests/skill-registry.yaml entries. This is NOT a runnable
 * worker or permission for the instructions contained in SKILL.md packages. */
import registry from "./skill-registry.json";
import { getProduct, isFreeSkillProduct } from "@/lib/products";
import { getSkill } from "@/lib/skills/catalog";
import { agentForSkill } from "./agents";
import type { Manifest } from "./types";

export type SkillKind = "shop" | "internal";
export type SkillAvailability = "queued_only" | "artifact_missing" | "unsupported";
export interface RostrSkillContract {
  id: string;
  source: string;
  title: string;
  owner: string | null;
  desk: string | null;
  outputSchema: string;
  version: string;
  kind: SkillKind;
  availability: SkillAvailability;
  entitlement: "product_or_subscription_or_preview" | "subscription_only";
  criteria: readonly string[];
}

const CRITERIA: Record<string, readonly string[]> = {
  "get-ein": [
    "Provide a checklist and IRS.gov walkthrough, not a filed EIN",
    "Never request, transmit, save, or echo SSN/ITIN; responsible party enters it only on IRS.gov",
    "Artist reviews and submits the IRS application themselves; status remains pending until they confirm",
  ],
  "contract-intake": [
    "Classify and explain the supplied contract, identify red flags and unknowns",
    "Recommend a licensed entertainment attorney review before signing; do not present legal advice",
  ],
  "create-split-sheet-agreement": [
    "Require contributor names, roles, and agreed writer percentages summing exactly to 100 before drafting",
    "A draft is not signed or legally reviewed; recommend an entertainment attorney before signing",
  ],
  "license-music": [
    "Distinguish master and publishing ownership, and mark unclear clearance as unknown",
    "Do not claim licenses were granted or send a pitch without the artist's review",
  ],
};

const contracts: RostrSkillContract[] = registry.map((entry) => {
  const product = getProduct(entry.id);
  const shop = entry.kind === "shop";
  return {
    ...entry,
    kind: shop ? "shop" : "internal",
    availability: !entry.sourcePresent || !entry.schemaPresent ||
      (shop && (!product || !getSkill(entry.id))) ? "artifact_missing" : "queued_only",
    entitlement: shop ? "product_or_subscription_or_preview" : "subscription_only",
    // An agents/<slug>/manifest.json is the contract for skills that have one.
    criteria: agentForSkill(entry.id)?.manifest.completionCriteria ?? CRITERIA[entry.id] ??
      ["Produce a checkable result, mark unknowns, and do not claim external work was completed"],
  };
});

export const ROSTR_SKILLS: readonly RostrSkillContract[] = contracts;
export function rostrSkill(id: string): RostrSkillContract | undefined {
  return contracts.find((contract) => contract.id === id);
}
export function applySkillContract(manifest: Manifest, contract: RostrSkillContract): Manifest {
  if (contract.availability !== "queued_only") throw new Error("skill artifact unavailable");
  return {
    ...manifest,
    skillName: contract.id,
    completionCriteria: [...contract.criteria],
    constraints: [...(manifest.constraints ?? []), "No outside send, filing, signing, charge, or generated legal advice without a separate verified user approval"],
  };
}
/** Explicitly not an alias for contract-intake. No separate artifact in this tree. */
export const MUSIC_CONTRACT_FINDER = {
  id: "music-contract-skill-finder",
  availability: "artifact_missing" as const,
  reason: "A distinct music contract skill finder package was not present in the checked repository",
};

export type RostrAccessReason = "free" | "purchase" | "subscription" | "preview" | "none";

/** Internal skills never inherit shop purchases or previews. The artist's
 * active All-Access/Label subscription is the only current product grant.
 * Free marketplace skills ($0 products) run for every signed-in member,
 * mirroring authorizeServiceRun — they never consume a preview. */
export async function checkRostrSkillAccess(
  sb: import("@supabase/supabase-js").SupabaseClient,
  userId: string,
  contract: RostrSkillContract,
): Promise<{ allowed: boolean; reason: RostrAccessReason }> {
  const { hasPurchase, hasTierAtLeast, getPreviewsLeft } = await import("@/lib/entitlements");
  if (contract.availability !== "queued_only") return { allowed: false, reason: "none" };
  const { aiAllowance } = await import("@/lib/ai/entitlement");
  if (process.env.ARTISPRENEUR_AI_PLANS_ENABLED === "true" && await aiAllowance(userId) > 0) return { allowed: true, reason: "subscription" };
  if (await hasTierAtLeast(sb, userId, "all_access")) return { allowed: true, reason: "subscription" };
  if (contract.kind === "internal") return { allowed: false, reason: "none" };
  const product = getProduct(contract.id);
  if (!product || !getSkill(contract.id)) return { allowed: false, reason: "none" };
  if (isFreeSkillProduct(product)) return { allowed: true, reason: "free" };
  if (await hasPurchase(sb, userId, product.slug)) return { allowed: true, reason: "purchase" };
  if (await getPreviewsLeft(sb, userId, product.slug) > 0) return { allowed: true, reason: "preview" };
  return { allowed: false, reason: "none" };
}
