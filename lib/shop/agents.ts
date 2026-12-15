/**
 * The Artist Shop: one card per agent the artist can add to their AI agent
 * team. Free basics (PRO setup, EIN, catalog starter) and paid agents tied to
 * the existing plans (lib/tiers.ts: Free $0, All-Access $20/mo, Pro $200/mo).
 * No per-agent prices are invented: a paid agent is "included with
 * All-Access" (or Pro), and the button goes to the plan page.
 *
 * Every agent runs on one of the seven team members (runsAs = internal kind),
 * and every Start button launches that agent with a skill through
 * /app/desks/go?skill=<slug>, which signs the artist in first if needed.
 */
import { getSkill } from "@/lib/skills/catalog";
import type { Tier } from "@/lib/tiers";
import type { AgentKind } from "@/lib/agents/workflows";

export type ShopTier = Extract<Tier, "free" | "all_access" | "pro">;

export interface ShopSkillRef {
  slug: string;
  /** Card title override (e.g. "Register your tracks with a PRO"). */
  title?: string;
}

export interface ShopAgent {
  id: string;
  name: string;
  /** One line under the name. */
  role: string;
  runsAs: AgentKind;
  tier: ShopTier;
  description: string;
  whatYouGet: string[];
  skills: ShopSkillRef[];
  /** The skill the Start button opens. */
  startSkill: string;
  /** Patrick's source for the agent's workflow. */
  workflowId?: string;
  icon: "microphone" | "id" | "vinyl" | "newspaper" | "coins" | "chart" | "calendar" | "megaphone" | "handshake" | "robot";
}

export const TIER_LABEL: Record<ShopTier, string> = {
  free: "Free",
  all_access: "All-Access · $20/mo",
  pro: "Pro · $200/mo",
};

export const SHOP_AGENTS: ShopAgent[] = [
  /* --------------------------- Free basics --------------------------- */
  {
    id: "pro-setup",
    name: "PRO Setup Agent",
    role: "Join BMI or ASCAP and register your songs",
    runsAs: "release",
    tier: "free",
    description: "Picks the right PRO for you, fills the application with you, and registers your songs so performance royalties can find you.",
    whatYouGet: ["Which PRO fits you, and why", "Writer (and publisher) application, filled with you", "Song registration sheet with splits checked", "Your tax ID kept in a secure vault, never in chat"],
    skills: [{ slug: "register-with-pro", title: "Register with a PRO" }, { slug: "register-tracks-with-pro", title: "Register your tracks with a PRO" }, { slug: "create-split-sheet-agreement" }],
    startSkill: "register-with-pro",
    workflowId: "pro-artist-registration",
    icon: "microphone",
  },
  {
    id: "business-basics",
    name: "Business Basics Agent",
    role: "EIN, LLC, bank account and split sheets",
    runsAs: "business",
    tier: "free",
    description: "Gets your music business official: a free EIN from the IRS, an LLC checklist, a business bank account and split sheets that add up to 100%.",
    whatYouGet: ["EIN answer sheet (the IRS charges nothing)", "LLC and bank account checklists", "Split sheet agreement", "Business setup checklist"],
    skills: [{ slug: "get-ein", title: "Get an EIN" }, { slug: "create-llc" }, { slug: "open-business-bank-account" }, { slug: "legal-business-checklist" }],
    startSkill: "get-ein",
    workflowId: "get-ein",
    icon: "id",
  },
  {
    id: "catalog-starter",
    name: "Catalog Agent",
    role: "Upload tracks, extract metadata, see what's missing",
    runsAs: "release",
    tier: "free",
    description: "Reads every file you upload: tags, format, duration, tempo and key (WAV), plus an ISRC lookup. Every value shows where it came from, and you get a completeness score.",
    whatYouGet: ["Metadata from the file with sources", "Tempo and key from audio analysis", "Completeness score and next fixes", "Catalog export"],
    skills: [{ slug: "upload-track-to-catalogue" }, { slug: "extract-metadata-from-track" }],
    startSkill: "upload-track-to-catalogue",
    workflowId: "catalog-ingest",
    icon: "vinyl",
  },
  /* ----------------------- All-Access agents ------------------------- */
  {
    id: "royalty-claims",
    name: "Royalty Claims Agent",
    role: "Claim your royalties at your PRO, The MLC and SoundExchange",
    runsAs: "release",
    tier: "all_access",
    description: "Checks every royalty stream, finds songs that aren't collecting, and files claims and registrations with you, using a secure portal runner you confirm step by step.",
    whatYouGet: ["Royalty readiness map: performance, mechanical, digital", "Claims at The MLC, SoundExchange and your PRO", "Assisted portal runs with masked screenshots and an audit log", "Claim tracker with follow-up dates"],
    skills: [{ slug: "claim-tracks-with-pro", title: "Claim your royalties" }, { slug: "royalty-readiness" }, { slug: "track-royalties-on-dsps" }],
    startSkill: "claim-tracks-with-pro",
    workflowId: "royalty-claiming",
    icon: "coins",
  },
  {
    id: "epk",
    name: "EPK Agent",
    role: "Your Publicist builds the full press kit",
    runsAs: "press",
    tier: "all_access",
    description: "Builds a designed EPK from your real facts: Engagement Score, Sound Summary from your catalog, bios, discography and booking, media and brand views, checked by seven quality gates.",
    whatYouGet: ["Designed EPK web page + PDF", "Engagement Score and Sound Summary computed from your data", "Bios in every length", "Gate report with next fixes"],
    skills: [{ slug: "create-an-epk", title: "Build my EPK" }, { slug: "create-an-artist-bio" }, { slug: "pr-campaign" }],
    startSkill: "create-an-epk",
    workflowId: "epk-build",
    icon: "newspaper",
  },
  {
    id: "release-manager",
    name: "Release Manager",
    role: "Rollouts, distribution and DSP setup",
    runsAs: "release",
    tier: "all_access",
    description: "Counts your rollout back from release day, gets your metadata distributor-ready and keeps every deadline.",
    whatYouGet: ["Dated release plan", "Distribution readiness check", "DSP profile setup"],
    skills: [{ slug: "release-music-with-dsp" }, { slug: "distribution-readiness" }, { slug: "set-up-dsp" }],
    startSkill: "release-music-with-dsp",
    icon: "calendar",
  },
  {
    id: "business-manager",
    name: "Business Manager",
    role: "Contracts, budgets, taxes and licensing",
    runsAs: "business",
    tier: "all_access",
    description: "Explains contracts in plain English, keeps your budget and expenses straight and preps your taxes.",
    whatYouGet: ["Contract Agent: draft, review and explain", "Budget and runway", "Tax prep folder", "Licensing briefs"],
    skills: [{ slug: "music-contract-agent" }, { slug: "contract-intake" }, { slug: "budget-planning" }, { slug: "file-business-taxes" }, { slug: "license-music" }],
    startSkill: "contract-intake",
    icon: "chart",
  },
  {
    id: "booking-agent",
    name: "Booking Agent",
    role: "Venues, pitches and follow-ups",
    runsAs: "booking",
    tier: "all_access",
    description: "Finds venues that fit your draw, pitches them with your booking kit and keeps the follow-ups going.",
    whatYouGet: ["Venue list with sources", "Booking emails", "Follow-up schedule"],
    skills: [{ slug: "booking-outreach" }],
    startSkill: "booking-outreach",
    icon: "handshake",
  },
  {
    id: "content-director",
    name: "Content Director",
    role: "Social content and calendars",
    runsAs: "content",
    tier: "all_access",
    description: "Plans 30 days of posts around your release and writes the hooks and captions.",
    whatYouGet: ["30-day content calendar", "Hooks and captions", "Engagement read-out"],
    skills: [{ slug: "create-content-calendar" }, { slug: "generate-social-media-content" }, { slug: "analyze-social-media-engagement" }],
    startSkill: "create-content-calendar",
    icon: "megaphone",
  },
  {
    id: "outreach-manager",
    name: "Outreach Manager",
    role: "Playlists, press and radio submissions",
    runsAs: "outreach",
    tier: "all_access",
    description: "Finds the right curators, press and radio, writes the pitches and runs the sequence after you approve.",
    whatYouGet: ["Matched targets", "Personal pitches", "Follow-up sequence"],
    skills: [{ slug: "playlist-outreach" }, { slug: "media-outreach" }],
    startSkill: "playlist-outreach",
    icon: "robot",
  },
];

/** Core skills featured on the site: the royalties trio, each launching the right agent. */
export const CORE_SKILLS: { slug: string; title: string; agentId: string; description: string; whatYouGet: string[] }[] = [
  {
    slug: "register-tracks-with-pro",
    title: "Register your tracks with a PRO",
    agentId: "pro-setup",
    description: "Every song registered with your PRO and The MLC, splits checked to 100%, so performance and mechanical royalties can find you.",
    whatYouGet: ["Work registration sheet per song", "Split and IPI check", "Assisted registration you confirm", "Registration tracker"],
  },
  {
    slug: "register-with-pro",
    title: "Register with a PRO",
    agentId: "pro-setup",
    description: "Join BMI or ASCAP as a writer, and as a publisher if it makes sense. SESAC and GMR are invite-only; we tell you how to approach them.",
    whatYouGet: ["Which PRO fits you", "Writer/publisher application filled with you", "Tax ID in a secure vault, never in chat", "Member and IPI numbers saved"],
  },
  {
    slug: "claim-tracks-with-pro",
    title: "Claim your royalties",
    agentId: "royalty-claims",
    description: "Find money already owed to you at your PRO, The MLC (mechanicals), SoundExchange (digital performance) and through a publishing admin.",
    whatYouGet: ["Royalty readiness map", "Claims filed with your confirmation", "Masked screenshots and an audit log", "Claim tracker"],
  },
];

export function shopAgent(id: string): ShopAgent | undefined {
  return SHOP_AGENTS.find((a) => a.id === id);
}

export function startHref(slug: string): string {
  return `/app/desks/go?skill=${encodeURIComponent(slug)}`;
}

export function skillTitle(ref: ShopSkillRef): string {
  return ref.title ?? getSkill(ref.slug)?.name ?? ref.slug;
}

/** Can a member on `tier` start this agent? Free agents: everyone signed in. */
export function canStart(agent: Pick<ShopAgent, "tier">, tier: Tier): boolean {
  const rank: Record<Tier, number> = { free: 0, all_access: 1, pro: 2, label: 3 };
  return rank[tier] >= rank[agent.tier];
}
