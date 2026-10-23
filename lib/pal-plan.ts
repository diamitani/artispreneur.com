/**
 * WS7: PAL plan catalog + execution adapter.
 *
 * The runtime catalog comes from site-side data only:
 *   - getSkills() in lib/skills/catalog.ts (lib/products.ts joined with
 *     the skill packages) for shop skills and their starters/descriptions.
 *   - PUBLIC_TOOLS / PUBLIC_SKILL_SLUGS in lib/mcp/public.ts for the
 *     read-only tool core WS5 routes through (lib/router-core.ts decides
 *     model pools; this module never forks a tool implementation).
 * Sync path: when a skill is added to lib/products.ts plus a package in
 * lib/skills/catalog.ts, it appears here automatically. Erin Mitten's
 * Label OS slugs (ERIN_SKILL_MAP in lib/intent-router.ts) are canonical
 * intent skills; they execute today through their site-skill mapping
 * until dedicated registry MCP endpoints land in the app.
 *
 * Execution honesty: a step is "executed" only when an existing tool
 * actually ran (check_release_readiness, get_skill guide retrieval).
 * Everything else is "staged" with the reason stated, never faked.
 */
import { getSkills } from "./skills/catalog";
import { callPublicTool, PUBLIC_SKILL_SLUGS } from "./mcp/public";
import {
  INTENT_DEFINITIONS,
  stepDisposition,
  type PalStep,
  type SkillMeta,
} from "./intent-router";

export type { PalPlan, PalStep } from "./intent-router";
export { compilePalPlan, detectIntents } from "./intent-router";

export function getIntentCatalog(): SkillMeta[] {
  const curated: SkillMeta[] = INTENT_DEFINITIONS.map((d) => ({
    slug: d.skillSlug,
    name: d.name,
    description: d.description,
    examples: d.phrases.slice(0, 3),
    costTier: d.costTier,
    consequential: d.consequential,
    curatedTriggers: d.phrases,
    requiredInputs: d.requiredInputs,
  }));
  const site: SkillMeta[] = getSkills().map((s) => ({
    slug: s.slug,
    name: s.name,
    description: s.tagline,
    examples: [s.starter],
    costTier: s.amountCents === 0 ? "free" : "paid",
    consequential: false,
    curatedTriggers: [],
    requiredInputs: [],
  }));
  const seen = new Set(curated.map((c) => c.slug));
  return [...curated, ...site.filter((s) => !seen.has(s.slug))];
}

export interface StepExecution {
  skillSlug: string;
  status: "executed" | "staged" | "requires_confirmation";
  detail: string;
  tool: string | null;
}

const STAGED_REASONS: Record<string, string> = {
  "royalty-registry-lookups":
    "Registry lookups run on the Label OS registry connectors (MLC, SoundExchange, PRO repertoire). Those connectors are not wired into the app yet, so this step is a plan, not a lookup.",
  "royalty-coverage-audit":
    "Coverage audit guide retrieved. The per-registry coverage check itself is staged until the registry connectors land in the app.",
  "royalty-recovery-overview":
    "Recovery overview guide retrieved. Filing or claiming on your behalf never happens automatically and is not wired yet.",
  "artist-news-check":
    "News checking needs the Artist Daily News source wired into this runtime. This step is staged, not executed.",
  "artist-registration-plan":
    "Registration plan guide retrieved. Submitting a registration is consequential and never happens without your tap on the official site.",
  "contacts_pitch":
    "Pitch drafts come from the outreach skill guides. Sending a pitch is consequential and waits for your tap.",
  "contract-send":
    "Contract sends run in the Vault contract sender (WS10), where signer emails are collected and the split policy gate runs: splits must total 100% before a split sheet can go out. Open the contract sender in your Vault to send.",
};

/** Execute one plan step through the existing tool core, or stage it honestly. */
export function executePalStep(step: PalStep, opts: { confirmed?: boolean } = {}): StepExecution {
  if (stepDisposition(step, opts.confirmed ?? false) === "requires_confirmation") {
    return {
      skillSlug: step.skillSlug,
      status: "requires_confirmation",
      detail: "This step sends, files, or signs something, so it waits for your explicit tap.",
      tool: null,
    };
  }
  const def = INTENT_DEFINITIONS.find((d) => d.id === step.intentId);

  if (def?.mcpTool === "check_release_readiness") {
    const result = callPublicTool("check_release_readiness", {
      master: "unknown", artwork: "unknown", metadata: "unknown",
      rights: "unknown", distribution: "unknown", promotion: "unknown",
    });
    const sc = (result as { structuredContent?: { status?: string } }).structuredContent;
    return {
      skillSlug: step.skillSlug,
      status: "executed",
      detail: `Release readiness checklist ran through the public tool core. Status: ${sc?.status ?? "needs_confirmation"}. Every item starts as unconfirmed and is checked with you, nothing is assumed.`,
      tool: "check_release_readiness",
    };
  }

  const siteSlug = def?.siteSkillSlugs.find((s) => (PUBLIC_SKILL_SLUGS as readonly string[]).includes(s));
  if (siteSlug) {
    callPublicTool("get_skill", { slug: siteSlug });
    const staged = STAGED_REASONS[step.skillSlug];
    return {
      skillSlug: step.skillSlug,
      status: staged ? "staged" : "executed",
      detail: staged ?? `Skill guide for ${siteSlug} retrieved through the public tool core. The guide runs as a draft in chat, using only facts you supply.`,
      tool: "get_skill",
    };
  }

  return {
    skillSlug: step.skillSlug,
    status: "staged",
    detail: STAGED_REASONS[step.skillSlug] ?? "No executable tool exists for this skill in the app yet, so this step is plan only.",
    tool: null,
  };
}

export function executePalPlan(
  steps: PalStep[],
  opts: { confirmedSlugs?: Set<string> } = {},
): StepExecution[] {
  return steps.map((s) =>
    executePalStep(s, { confirmed: opts.confirmedSlugs?.has(s.skillSlug) ?? false }),
  );
}
