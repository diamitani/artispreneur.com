/**
 * Information Architecture v5 — ten core sections (2026-12-02).
 *
 * Single source of truth for signed-in navigation. The app shell, the
 * command palette, the Ask Artie chat sidebar and docs all read this file,
 * so the menu, search, and site map can never drift apart.
 *
 * Patrick's rule: the core areas are top-level doors, never tucked inside
 * another section. Each one opens its own pages (sub-links / tabs).
 * Contracts used to live inside the Vault; the Vault is now just Files.
 *
 *   Home         what to do next, projects in flight
 *   Agent        Artie (the main agent) and the specialist team
 *   Profile      who the artist is: profile facts and EPKs
 *   Catalog      songs, audio, imports and snapshots
 *   Contracts    agreements: made from templates or uploaded, in sections
 *   Files        uploads and everything the agents made, in sections
 *   Directory    the industry contact graph plus free artist resources
 *   Artist Shop  everything the artist can GET DONE: playbooks, services
 *   Academy      courses and learning progress
 *   Settings     account, keys, memory and connected tools
 *
 * Old routes keep working (/app/vault/* forwards in next.config.mjs). Each
 * section claims the routes it owns
 * (`owns`), so deep links keep working and the right item lights up.
 * /app/record and /app/marketplace redirect (next.config.mjs).
 * Client-safe: no server imports.
 */
import { PRODUCT_AREAS } from "./brand";

export type SectionId =
  | "home"
  | "agents"
  | "profile"
  | "catalog"
  | "contracts"
  | "files"
  | "directory"
  | "shop"
  | "academy"
  | "docs"
  | "more"
  | "settings";

export interface IaLink {
  href: string;
  label: string;
  description: string;
}

export interface IaSection {
  id: SectionId;
  label: string;
  /** Compact label for the mobile tab bar. */
  shortLabel: string;
  href: string;
  /** One-line purpose, shown in the command palette and docs. */
  purpose: string;
  /** Path prefixes this section owns (new + legacy routes). */
  owns: string[];
  /** Pages inside the section (destinations for search and deep links). */
  links: IaLink[];
  /**
   * When true, the section's links are NOT rendered as nested navigation
   * (no sidebar sub-menu, no page tab bar) - the section is one page that
   * links out to its areas. Destinations stay reachable via the section
   * page, the command palette, and their own routes.
   */
  flatNav?: boolean;
}

export const IA_SECTIONS: IaSection[] = [
  {
    id: "home",
    label: "Home",
    shortLabel: "Home",
    href: "/app/home",
    purpose: "Your next moves, career progress and projects in flight.",
    owns: ["/app/ein", "/app/home", "/app/overview", "/app/projects"],
    links: [
      { href: "/app/ein", label: "EIN setup", description: "Step 1: your business tax number" },
      { href: "/app/home", label: "Today", description: "Next actions and progress" },
      { href: "/app/projects", label: "Projects", description: "Plans, tasks and roadmaps" },
    ],
  },
  {
    id: "agents",
    label: "Agent",
    shortLabel: "Agent",
    href: "/app/agents",
    purpose: "Artie and your AI agent team: the specialists that do the work.",
    owns: ["/app/agents", "/app/desks", "/app/rostr", "/app/threads", "/app/booking-follow-up"],
    links: [
      { href: "/app/agents", label: "All agents", description: "Artie and your seven-agent team" },
      { href: "/app", label: "Ask Artie", description: "Chat with your main agent" },
      { href: "/app/booking-follow-up", label: "Booking follow-up", description: "Prepare a follow-up with your press kit for review" },
      { href: "/app/desks", label: "Your AI team", description: "Manager, Publicist, Booking Agent and more" },
      { href: "/app/rostr", label: "Artist tools", description: "Run playbooks with your agent team" },
      { href: "/app/threads", label: "Threads", description: "Every saved agent chat, one tap back in" },
    ],
  },
  {
    id: "profile",
    label: "Profile",
    shortLabel: "Profile",
    href: "/app/profile",
    purpose: "Who you are as an artist: the facts agents use, and your press kits.",
    owns: ["/app/profile", "/app/record", "/intake", "/app/epk"],
    links: [
      { href: "/app/profile", label: "Artist profile", description: "The facts and source files your agents use" },
      { href: "/app/epk", label: "EPKs", description: "Press kits with readiness scores" },
    ],
  },
  {
    id: "catalog",
    label: "Catalog",
    shortLabel: "Catalog",
    href: "/app/catalog",
    purpose: "Your songs: masters, ISRCs, splits, audio and imports.",
    owns: ["/app/catalog", "/app/onboarding"],
    links: [
      { href: "/app/catalog", label: "Catalog", description: "Your saved recording records" },
      { href: "/app/catalog/registration", label: "Song registration", description: "PRO work IDs and your artist key sheet" },
      { href: "/app/catalog/upload", label: "Audio upload", description: "Add a master audio file" },
      { href: "/app/catalog/links", label: "Streaming link", description: "Preview and review public track metadata" },
      { href: "/app/catalog/import", label: "CSV import", description: "Match a distributor export before saving" },
      { href: "/app/onboarding/website", label: "Website & social", description: "Review public source candidates" },
      { href: "/app/catalog/snapshots", label: "Saved snapshots", description: "Dated documents, not a second catalog" },
    ],
  },
  {
    id: "contracts",
    label: "Contracts",
    shortLabel: "Contracts",
    href: "/app/contracts",
    purpose: "Agreements made from templates or uploaded, kept in sections you set up.",
    owns: ["/app/contracts", "/app/vault/contracts", "/app/vault/identity"],
    links: [
      { href: "/app/contracts", label: "Overview", description: "Your sections, recent contracts and quick adds" },
      { href: "/app/contracts/all", label: "All contracts", description: "Every contract, filtered by status or section" },
      { href: "/app/contracts/new", label: "New contract", description: "Pick a template, pre-filled from your record" },
      { href: "/app/contracts/review", label: "Review a contract", description: "Check a deal someone sent you before you sign" },
      { href: "/app/contracts/identity", label: "Business details", description: "Legal name, company and PRO details used in every contract" },
    ],
  },
  {
    id: "files",
    label: "Files",
    shortLabel: "Files",
    href: "/app/files",
    purpose: "Everything you uploaded and everything your agents made, in sections you set up.",
    owns: ["/app/files", "/app/library", "/app/workspace", "/app/vault"],
    links: [
      { href: "/app/files", label: "All files", description: "Uploads, press kits and documents, in sections" },
      { href: "/app/library", label: "Agent outputs", description: "Docs, bios, pitches, plans and more" },
    ],
  },
  {
    id: "directory",
    label: "Directory",
    shortLabel: "Directory",
    href: "/app/shop/directory",
    purpose: "Industry contacts to pitch, plus free resources every artist can use.",
    // Longest prefix wins, so this beats "/app/shop" for directory pages.
    owns: ["/app/shop/directory", "/app/stagecraft", "/app/crm", "/app/outreach", "/app/booking", "/app/submit"],
    links: [
      { href: "/app/shop/directory", label: "Industry contacts", description: "Venues, press, radio, curators and more" },
      { href: "/app/booking", label: "Get booked", description: "Venues near you, emails and follow-ups" },
      { href: "/app/submit", label: "Submit music", description: "Send your song to playlists, radio and blogs" },
      { href: "/app/stagecraft", label: "Stagecraft", description: "Book venues, or list your own and take bookings" },
      { href: "/app/shop/directory/resources", label: "Free resources", description: "Verified free tools and services for artists" },
      { href: "/app/workspace?tab=contacts", label: "My contacts (CRM)", description: "Everyone you're pitching, with stages and follow-ups" },
      { href: "/app/workspace?tab=submissions", label: "Submissions", description: "Where you've pitched and what came back" },
    ],
  },
  {
    id: "shop",
    label: "Artist Shop",
    shortLabel: PRODUCT_AREAS.shop.short,
    href: "/app/shop",
    purpose: PRODUCT_AREAS.shop.tagline,
    owns: ["/app/shop", "/app/marketplace", "/app/agent-services"],
    links: [
      { href: "/app/shop", label: "Playbooks", description: "Run a playbook, get a finished deliverable" },
      { href: "/app/shop/services", label: "Services", description: "Book human experts" },
    ],
  },
  {
    id: "academy",
    label: "Academy",
    shortLabel: "Academy",
    href: "/academy/dashboard",
    purpose: "Courses and lessons that explain how the industry actually works.",
    owns: ["/academy", "/learn"],
    links: [
      { href: "/academy/dashboard", label: "My learning", description: "Your progress, streak and certificates" },
      { href: "/academy", label: "Courses", description: "Browse every course and lesson" },
    ],
  },
  {
    id: "docs",
    label: "Docs",
    shortLabel: "Docs",
    href: "/app/docs",
    purpose: "How Artie works, the modules, skills, approvals and how to get your free AI key.",
    owns: ["/app/docs"],
    links: [
      { href: "/app/docs", label: "Overview", description: "All guides" },
      { href: "/app/docs/how-artie-works", label: "How Artie works", description: "The seven steps behind every request" },
      { href: "/app/docs/modules", label: "Modules", description: "What each page in the menu does" },
      { href: "/app/docs/sub-apps", label: "Sub apps", description: "Separate front doors on the same account" },
      { href: "/app/docs/skills", label: "Skills", description: "One skill is one job Artie can do" },
      { href: "/app/docs/approvals", label: "Approvals", description: "What Artie asks before doing" },
      { href: "/app/docs/get-your-key", label: "Get your free AI key", description: "Google AI Studio, OpenRouter or Ollama" },
    ],
  },
  {
    id: "more",
    label: "More",
    shortLabel: "More",
    href: "/app/worth",
    purpose: "Extra tools: what your catalog may be worth, and royalty checks.",
    owns: ["/app/worth", "/app/royalties", "/app/label-os", "/app/roster"],
    links: [
      { href: "/app/worth", label: "Catalog worth", description: "See what your catalog may be worth" },
      { href: "/app/royalties", label: "Royalty check", description: "Run a royalty check on your recordings" },
      { href: "/app/label-os", label: "Roster", description: "Every artist you manage, and what to fix first" },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    shortLabel: "Settings",
    href: "/app/settings",
    purpose: "Account, plan, billing, AI keys and connected tools.",
    owns: ["/app/settings", "/app/connections", "/app/connect-ai"],
    links: [
      { href: "/app/settings", label: "Account & preferences", description: "Account, plan and billing" },
      { href: "/app/settings/keys", label: "AI keys", description: "Manage your own AI keys" },
      { href: "/app/settings/memory", label: "Artist memory", description: "Review facts Artie remembers" },
      { href: "/app/connections", label: "Connected tools", description: "Apps and MCP servers your team can use" },
      { href: "/app/connect-ai", label: "Connect your AI", description: "Connect a free AI key so Artie can work" },
    ],
  },
];

/** Which primary section owns a path. `/app` itself is the Artie chat → Agents. */
export function sectionForPath(path: string): SectionId | null {
  if (path === "/app") return "agents";
  let best: { id: SectionId; len: number } | null = null;
  for (const section of IA_SECTIONS) {
    for (const prefix of section.owns) {
      if ((path === prefix || path.startsWith(`${prefix}/`)) && (!best || prefix.length > best.len)) {
        best = { id: section.id, len: prefix.length };
      }
    }
  }
  return best?.id ?? null;
}

export function getSection(id: SectionId): IaSection {
  return IA_SECTIONS.find((s) => s.id === id) ?? IA_SECTIONS[0];
}

/** Where a signed-in artist lands by default. */
export const APP_HOME = "/app/home";
