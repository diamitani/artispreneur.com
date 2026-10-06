/**
 * Information Architecture v2 — "Artist Record" model (2026-10-02).
 *
 * Single source of truth for signed-in navigation. The app shell, the
 * command palette, and docs/redesign-v2 all read this file, so the menu,
 * search, and site map can never drift apart.
 *
 *   Home         what to do next, career progress, recent outputs
 *   Record       the artist's system of record: profile, materials, catalog, connections
 *   Library      every saved output: documents, EPKs, projects
 *   Marketplace  everything an artist can run: skills, human services, lessons
 *   Agents       Artie (the main agent) and the seven specialist teams
 *
 * Old routes are NOT removed. Each section claims the legacy routes it now
 * owns (`owns`), so deep links keep working and the right tab lights up.
 * Client-safe: no server imports.
 */

export type SectionId = "home" | "record" | "library" | "marketplace" | "agents";

export interface IaLink {
  href: string;
  label: string;
  description: string;
}

export interface IaSection {
  id: SectionId;
  label: string;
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
    id: "home",
    label: "Home",
    href: "/app/home",
    purpose: "Your next moves, career progress and latest work.",
    owns: ["/app/home", "/app/overview"],
    links: [
      { href: "/app/home", label: "Today", description: "Next actions and progress" },
      { href: "/academy/dashboard", label: "Learning", description: "Academy progress and lessons" },
    ],
  },
  {
    id: "record",
    label: "Record",
    href: "/app/record",
    purpose: "The one record every agent reads: who you are, your music, your materials.",
    owns: ["/app/record", "/app/profile", "/app/catalog", "/app/connections", "/intake"],
    links: [
      { href: "/app/record", label: "Overview", description: "Your artist record at a glance" },
      { href: "/app/profile", label: "Profile & materials", description: "Facts and private files agents use" },
      { href: "/app/catalog", label: "Catalog", description: "Masters, ISRCs, splits and audio" },
      { href: "/app/connections", label: "Connections", description: "Linked accounts and integrations" },
    ],
  },
  {
    id: "library",
    label: "Library",
    href: "/app/library",
    purpose: "Every deliverable you have saved, in one place.",
    owns: ["/app/library", "/app/epk", "/app/projects"],
    links: [
      { href: "/app/library", label: "All outputs", description: "Docs, bios, pitches, plans and more" },
      { href: "/app/epk", label: "EPKs", description: "Press kits with readiness scores" },
      { href: "/app/projects", label: "Projects", description: "Plans, tasks and roadmaps" },
    ],
  },
  {
    id: "marketplace",
    label: "Marketplace",
    href: "/app/marketplace",
    purpose: "Skills you can run, human services and lessons.",
    owns: ["/app/marketplace", "/app/agent-services", "/learn"],
    links: [
      { href: "/app/marketplace", label: "Skills", description: "Run a skill, get a finished deliverable" },
      { href: "/app/marketplace/services", label: "Services", description: "Book human experts" },
      { href: "/app/marketplace/directory", label: "Industry directory", description: "Curators, venues, press and more" },
    ],
  },
  {
    id: "agents",
    label: "Agents",
    href: "/app/agents",
    purpose: "Artie and the specialist teams that do the work.",
    owns: ["/app/agents", "/app/desks"],
    links: [
      { href: "/app/agents", label: "All agents", description: "Artie and the seven teams" },
      { href: "/app", label: "Ask Artie", description: "Chat with your main agent" },
      { href: "/app/desks", label: "Teams", description: "Specialist workspaces" },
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
