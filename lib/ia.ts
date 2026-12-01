/**
 * Information Architecture v3 — "Vault + Shop" model (2026-10-06).
 *
 * Single source of truth for signed-in navigation. The app shell, the
 * command palette, and docs all read this file, so the menu, search, and
 * site map can never drift apart.
 *
 *   Home              what to do next, career progress, recent outputs
 *   The Artist Vault  everything the artist OWNS: record, catalog, contracts,
 *                     files, outputs, EPKs, projects (was Record + Library)
 *   Directory         the industry contact graph (venues, press, radio, curators)
 *                     plus free artist resources. Its own door since 2026-10-07.
 *   The Artist Shop   everything the artist can GET DONE: skills, services
 *                     (was Marketplace)
 *   Agents            Artie (the main agent) and the specialist teams
 *
 * Old routes are NOT removed. Each section claims the legacy routes it now
 * owns (`owns`), so deep links keep working and the right tab lights up.
 * /app/record and /app/marketplace redirect (next.config.mjs).
 * Client-safe: no server imports.
 */
import { PRODUCT_AREAS } from "./brand";

export type SectionId = "home" | "vault" | "directory" | "shop" | "agents";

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
    purpose: "Your next moves, career progress and latest work.",
    owns: ["/app/home", "/app/overview"],
    links: [
      { href: "/app/home", label: "Today", description: "Next actions and progress" },
      { href: "/academy/dashboard", label: "Learning", description: "Academy progress and lessons" },
    ],
  },
  {
    id: "vault",
    flatNav: true,
    label: PRODUCT_AREAS.vault.name,
    shortLabel: PRODUCT_AREAS.vault.short,
    href: "/app/vault",
    purpose: PRODUCT_AREAS.vault.tagline,
    owns: [
      "/app/vault",
      "/app/record",
      "/app/profile",
      "/app/workspace",
      "/app/catalog",
      "/app/connections",
      "/intake",
      "/app/library",
      "/app/epk",
      "/app/projects",
    ],
    links: [
      { href: "/app/vault", label: "Overview", description: "Your Vault at a glance" },
      { href: "/app/vault/contracts", label: "Contracts", description: "Private agreements, pre-filled from your record" },
      { href: "/app/catalog", label: "Catalog", description: "Masters, ISRCs, splits and audio" },
      { href: "/app/workspace?tab=record", label: "Files & profile", description: "Private files and facts agents use" },
      { href: "/app/library", label: "Outputs", description: "Docs, bios, pitches, plans and more" },
      { href: "/app/epk", label: "EPKs", description: "Press kits with readiness scores" },
      { href: "/app/projects", label: "Projects", description: "Plans, tasks and roadmaps" },
      { href: "/app/connections", label: "Add your tools", description: "Apps and MCP servers your team can use" },
    ],
  },
  {
    id: "directory",
    label: "Directory",
    shortLabel: "Directory",
    href: "/app/shop/directory",
    purpose: "Industry contacts to pitch, plus free resources every artist can use.",
    // Longest prefix wins, so this beats "/app/shop" for directory pages.
    owns: ["/app/shop/directory", "/app/stagecraft"],
    links: [
      { href: "/app/shop/directory", label: "Industry contacts", description: "Venues, press, radio, curators and more" },
      { href: "/app/stagecraft", label: "Stagecraft", description: "Book venues, or list your own and take bookings" },
      { href: "/app/shop/directory/resources", label: "Free resources", description: "Verified free tools and services for artists" },
      { href: "/app/workspace?tab=contacts", label: "My contacts (CRM)", description: "Everyone you're pitching, with stages and follow-ups" },
      { href: "/app/workspace?tab=submissions", label: "Submissions", description: "Where you've pitched and what came back" },
    ],
  },
  {
    id: "shop",
    label: PRODUCT_AREAS.shop.name,
    shortLabel: PRODUCT_AREAS.shop.short,
    href: "/app/shop",
    purpose: PRODUCT_AREAS.shop.tagline,
    owns: ["/app/shop", "/app/marketplace", "/app/agent-services", "/learn"],
    links: [
      { href: "/app/shop", label: "Playbooks", description: "Run a playbook, get a finished deliverable" },
      { href: "/app/shop/services", label: "Services", description: "Book human experts" },
    ],
  },
  {
    id: "agents",
    label: "Agents",
    shortLabel: "Agents",
    href: "/app/agents",
    purpose: "Artie and your AI agent team: the specialists that do the work.",
    owns: ["/app/agents", "/app/desks", "/app/rostr"],
    links: [
      { href: "/app/agents", label: "All agents", description: "Artie and your seven-agent team" },
      { href: "/app/rostr", label: "Artist tools", description: "Run playbooks with your agent team" },
      { href: "/app", label: "Ask Artie", description: "Chat with your main agent" },
      { href: "/app/threads", label: "Threads", description: "Every saved agent chat, one tap back in" },
      { href: "/app/desks", label: "Your AI team", description: "Manager, Publicist, Booking Agent and more" },
    ],
  },
];

export const SETTINGS_LINK: IaLink = {
  href: "/app/settings",
  label: "Settings",
  description: "Account, plan and billing",
};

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
