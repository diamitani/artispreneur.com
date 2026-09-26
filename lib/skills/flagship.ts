/**
 * Weekend launch (WL-2): curated flagship skills.
 *
 * Full catalog stays in lib/products.ts + lib/skills/catalog.ts (33 skills).
 * Only FLAGSHIP_SLUGS appear in the primary Artist Shop grid with working
 * "Run it" deep-links to the correct desk. Everything else is Lab / coming —
 * pages stay reachable so old links don't soft-404 as "Service not found",
 * but CTAs do not open a runnable desk skill yet.
 *
 * Paid gate: All-Access unlocks every flagship skill under its configured
 * terms. One-time purchase remains available per skill. Lab skills are not
 * purchasable/runnable for weekend launch — request via Lab CTA.
 *
 * Do not invent Stripe products here. Workspace = desks + Library.
 */

import { getSkill, getSkills, type Skill } from "./catalog";

/** Ordered for the $100 music-business start path. */
export const FLAGSHIP_SLUGS = [
  "get-ein", // EIN guide — Business Desk
  "create-llc", // LLC formation — Business Desk
  "open-business-bank-account", // Bank after entity — Business Desk
  "register-with-pro", // PRO (ASCAP/BMI/SESAC) — Release Desk
  "create-an-epk", // EPK / one-sheet kit — Press Desk
  "create-an-artist-bio", // Bio / one-sheet copy — Press Desk
  "release-music-with-dsp", // Release plan — Release Desk
  "set-up-dsp", // DSP profiles — Release Desk
  "write-a-business-plan", // Business plan — Main Desk
  "create-split-sheet-agreement", // Split sheets — Business Desk
  "license-music", // Sync/press pitch brief — Business Desk
  "add-music-to-collaborative-playlist", // Directory playlist outreach — Booking Desk
] as const;

export type FlagshipSlug = (typeof FLAGSHIP_SLUGS)[number];

const FLAGSHIP_SET = new Set<string>(FLAGSHIP_SLUGS);

export function isFlagshipSkill(slug: string): boolean {
  return FLAGSHIP_SET.has(slug);
}

/** Flagship skills in launch order (skips any slug missing a package). */
export function getFlagshipSkills(): Skill[] {
  return FLAGSHIP_SLUGS.map((slug) => getSkill(slug)).filter((s): s is Skill => Boolean(s));
}

/** Non-flagship catalog skills — Lab / coming for weekend launch. */
export function getLabSkills(): Skill[] {
  return getSkills().filter((s) => !FLAGSHIP_SET.has(s.slug));
}

export const FLAGSHIP_COUNT = FLAGSHIP_SLUGS.length;
