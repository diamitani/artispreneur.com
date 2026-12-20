/**
 * Downloadable IP: agents and skills people install in their own AI tools
 * (Claude, ChatGPT, Cursor, Codex, Grok, any harness). Pure catalog; the zip
 * is built by lib/downloads/package.ts.
 *
 * Running a skill inside Artispreneur stays free. Taking it with you is the
 * product. Prices set 2026-10-17 (Patrick can change them here; the Stripe
 * sync script reads the same list).
 */
import { getMarketplaceSkillProducts } from "@/lib/products";

export type DownloadKind = "skill" | "agent" | "bundle";

export interface DownloadItem {
  sku: string;
  kind: DownloadKind;
  name: string;
  blurb: string;
  priceCents: number;
  /** Stripe price lookup key; scripts/stripe/sync-products.ts creates it. */
  lookupKey: string;
  /** Repo folders packed into the zip (agents and bundles). */
  sources?: string[];
  /** Skill slug (skills). */
  skill?: string;
  flagship?: boolean;
}

export const SKILL_DOWNLOAD_CENTS = 900;
export const AGENT_DOWNLOAD_CENTS = 2900;
export const FLAGSHIP_AGENT_CENTS = 4900;
/** One-time lifetime library: every agent and skill, yours to keep (Patrick, 2026-12-07: $19.99). */
export const LIBRARY_CENTS = 1999;

const AGENTS: { slug: string; name: string; blurb: string }[] = [
  { slug: "artist-success-orchestrator", name: "Artie, the Orchestrator", blurb: "The manager agent: keeps the artist's context, plans the week and hands work to specialists." },
  { slug: "epk-builder", name: "EPK Builder Agent", blurb: "Press kits with bios in three lengths, a readiness score and a claims audit." },
  { slug: "brand-strategist", name: "Brand Strategist", blurb: "Positioning, narrative and visual identity guidelines." },
  { slug: "content-producer", name: "Content Producer", blurb: "Content calendars and posts in the artist's voice." },
  { slug: "pr-manager", name: "PR Manager", blurb: "Press campaigns and media pitching built on a real hook." },
  { slug: "distribution-manager", name: "Distribution Manager", blurb: "Release plans, distribution readiness and royalty setup." },
  { slug: "booking-manager", name: "Booking Manager", blurb: "Venue and promoter outreach for the right cities and dates." },
  { slug: "outreach-manager", name: "Outreach & CRM Manager", blurb: "Playlist, press and booking outreach with a follow-up pipeline." },
  { slug: "finance-manager", name: "Finance Manager", blurb: "Budgets, runway and the money side of releases and tours." },
  { slug: "contracts-agent", name: "Contracts Agent", blurb: "Explains music contracts and drafts split sheets." },
  { slug: "legal-business-setup-agent", name: "Legal & Business Setup Agent", blurb: "Entity, EIN, PRO and copyright basics, in order." },
  { slug: "career-strategist", name: "Career Strategist", blurb: "Goals, weekly wins and the single next move." },
];

function buildCatalog(): DownloadItem[] {
  const flagship: DownloadItem = {
    sku: "agent:epk-agent-pro",
    kind: "agent",
    name: "EPK Agent Pro (Grok Bot competition winner)",
    blurb: "The full EPK agent package: its covenant, 11 sub-agents, 15 skills and the design templates.",
    priceCents: FLAGSHIP_AGENT_CENTS,
    lookupKey: "download_agent_epk_agent_pro",
    sources: ["cloudflare/agents/epk-builder"],
    flagship: true,
  };
  const agents: DownloadItem[] = AGENTS.map((a) => ({
    sku: `agent:${a.slug}`,
    kind: "agent",
    name: a.name,
    blurb: a.blurb,
    priceCents: AGENT_DOWNLOAD_CENTS,
    lookupKey: `download_agent_${a.slug.replace(/-/g, "_")}`,
    sources: [`cloudflare/agents/${a.slug}`],
  }));
  const skills: DownloadItem[] = getMarketplaceSkillProducts().map((p) => ({
    sku: `skill:${p.slug}`,
    kind: "skill",
    name: p.name,
    blurb: p.blurb,
    priceCents: SKILL_DOWNLOAD_CENTS,
    lookupKey: `download_skill_${p.slug.replace(/-/g, "_")}`,
    skill: p.slug,
  }));
  const library: DownloadItem = {
    sku: "bundle:complete-library",
    kind: "bundle",
    name: "Complete library: every agent and skill",
    blurb: `All ${agents.length + 1} agents, including EPK Agent Pro, and all ${skills.length} skills in one download.`,
    priceCents: LIBRARY_CENTS,
    lookupKey: "download_bundle_complete_library",
    sources: ["cloudflare/agents/epk-builder", ...agents.flatMap((a) => a.sources ?? [])],
  };
  return [flagship, library, ...agents, ...skills];
}

export const DOWNLOADS: readonly DownloadItem[] = buildCatalog();

export function getDownload(sku: unknown): DownloadItem | undefined {
  return typeof sku === "string" ? DOWNLOADS.find((d) => d.sku === sku) : undefined;
}

/** A purchase of `owned` grants `sku`: the library includes everything. */
export function purchaseCovers(owned: readonly string[], sku: string): boolean {
  return owned.includes(sku) || owned.includes("bundle:complete-library");
}
