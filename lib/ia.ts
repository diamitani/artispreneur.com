/**
 * Information Architecture v4 — "Dashboard first" model (2026-11-10).
 *
 * Single source of truth for signed-in navigation. The app shell, the
 * command palette, and docs all read this file, so the menu, search, and
 * site map can never drift apart.
 *
 * The agents now run as MCP tools inside any AI app, so the dashboard is the
 * artist's system of record. Six sections:
 *
 *   Overview            what to do next, progress, recent work (landing page)
 *   Database            the artist's data: catalog, files, contacts, pitches,
 *                       plus the industry directory
 *   CMS                 the content made from that data: outputs, EPKs,
 *                       contracts, profile and business identity
 *   Parse Sandbox       turn uploaded files into structured data (coming)
 *   Agents & MCP        Artie, the tools, human services, connected apps and
 *                       the MCP setup for outside AI apps
 *   Settings & Billing  account, plan and AI keys (shown at the foot of the rail)
 *
 * Artie (the chat) is no longer a menu destination: it opens as a side drawer
 * from the top bar on every page. /app still serves the full-screen chat for
 * deep links (?seed=, ?c=).
 *
 * Hidden from the menu, routes kept: /app/desks (the seven teams),
 * /app/worth, /app/label-os and the /connect storefront. Old routes are NOT
 * removed. Each section claims the legacy routes it now owns (`owns`), so
 * deep links keep working and the right tab lights up.
 * Client-safe: no server imports.
 */

export type SectionId = "overview" | "database" | "cms" | "parse" | "agents" | "settings";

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
  /** Pages inside the section (shown as the sidebar sub-menu). */
  links: IaLink[];
}

export const IA_SECTIONS: IaSection[] = [
  {
    id: "overview",
    label: "Overview",
    shortLabel: "Overview",
    href: "/app/home",
    purpose: "Your next moves, career progress and latest work.",
    owns: ["/app/home", "/app/overview", "/app/projects", "/academy"],
    links: [
      { href: "/app/home", label: "Today", description: "Next actions and progress" },
      { href: "/app/projects", label: "Projects", description: "Plans, tasks and roadmaps" },
      { href: "/academy/dashboard", label: "Learning", description: "Academy progress and lessons" },
    ],
  },
  {
    id: "database",
    label: "Database",
    shortLabel: "Database",
    href: "/app/catalog",
    purpose: "Your music business data: songs, files, contacts and pitches, in one place.",
    // Longest prefix wins, so "/app/shop/directory" beats "/app/shop" (Agents & MCP).
    owns: ["/app/catalog", "/app/workspace", "/app/shop/directory"],
    links: [
      { href: "/app/catalog", label: "Catalog", description: "Masters, ISRCs, splits and audio" },
      { href: "/app/workspace?tab=record", label: "Files & facts", description: "Private files and facts agents use" },
      { href: "/app/workspace?tab=contacts", label: "My contacts (CRM)", description: "Everyone you're pitching, with stages and follow-ups" },
      { href: "/app/workspace?tab=submissions", label: "Submissions", description: "Where you've pitched and what came back" },
      { href: "/app/shop/directory", label: "Industry directory", description: "Venues, press, radio, curators and more" },
      { href: "/app/shop/directory/resources", label: "Free resources", description: "Verified free tools and services for artists" },
    ],
  },
  {
    id: "cms",
    label: "CMS",
    shortLabel: "CMS",
    href: "/app/library",
    purpose: "Everything you publish or send: documents, press kits, contracts and your profile.",
    owns: ["/app/library", "/app/epk", "/app/vault", "/app/record", "/app/profile", "/intake"],
    links: [
      { href: "/app/library", label: "Documents", description: "Docs, bios, pitches, plans and more" },
      { href: "/app/epk", label: "EPKs", description: "Press kits with readiness scores" },
      { href: "/app/vault/contracts", label: "Contracts", description: "Private agreements, pre-filled from your record" },
      { href: "/app/profile", label: "Artist profile", description: "Your story, goals and public profile" },
      { href: "/app/vault/identity", label: "Business identity", description: "Legal name, company and PRO for contracts" },
      { href: "/app/vault", label: "Vault overview", description: "Everything you own at a glance" },
    ],
  },
  {
    id: "parse",
    label: "Parse Sandbox",
    shortLabel: "Parse",
    href: "/app/parse",
    purpose: "Upload statements, split sheets and contracts and get structured data back.",
    owns: ["/app/parse"],
    links: [{ href: "/app/parse", label: "Parse Sandbox", description: "Turn files into structured data (coming soon)" }],
  },
  {
    id: "agents",
    label: "Agents & MCP",
    shortLabel: "Agents",
    href: "/app/agents",
    purpose: "Artie, the tools and the connections that let any AI app use your data.",
    owns: ["/app/agents", "/app/desks", "/app/shop", "/app/marketplace", "/app/agent-services", "/learn", "/app/connections"],
    links: [
      { href: "/app/agents", label: "All agents", description: "Artie and the specialist agents" },
      { href: "/app/shop", label: "Tools", description: "Run a tool, get a finished deliverable" },
      { href: "/app/shop/services", label: "Services", description: "Book human experts" },
      { href: "/app/connections", label: "Connections", description: "Linked accounts and integrations" },
      { href: "/developers", label: "Connect an AI app (MCP)", description: "Use Artispreneur from Claude, ChatGPT and other MCP apps" },
    ],
  },
  {
    id: "settings",
    label: "Settings & Billing",
    shortLabel: "Settings",
    href: "/app/settings",
    purpose: "Account, plan, billing and AI keys.",
    owns: ["/app/settings"],
    links: [
      { href: "/app/settings", label: "Account & plan", description: "Account, plan and billing" },
      { href: "/app/settings/keys", label: "AI keys", description: "Bring your own AI key" },
    ],
  },
];

/** Sections shown in the main rail and the mobile tab bar (Settings sits at the foot). */
export const PRIMARY_SECTIONS: IaSection[] = IA_SECTIONS.filter((s) => s.id !== "settings");

export const SETTINGS_LINK: IaLink = {
  href: "/app/settings",
  label: "Settings & Billing",
  description: "Account, plan and billing",
};

/** Routes that still work but are deliberately left out of every menu. */
export const HIDDEN_FROM_MENU = ["/app/desks", "/app/worth", "/app/label-os", "/connect"] as const;

/** Which section owns a path. `/app` itself is the full-screen Artie chat → Agents & MCP. */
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
