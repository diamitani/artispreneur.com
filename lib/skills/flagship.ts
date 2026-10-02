/**
 * Featured ("flagship") skills: the curated start path shown first in the
 * Artist Shop and used by First Session. Every other catalog skill is equally
 * runnable — this list only decides order and emphasis, never access.
 * Full catalog: lib/products.ts + lib/skills/catalog.ts (+ packages-extended.ts).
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

/** Every other catalog skill (runnable; listed after the featured ones). */
export function getLabSkills(): Skill[] {
  return getSkills().filter((s) => !FLAGSHIP_SET.has(s.slug));
}

export const FLAGSHIP_COUNT = FLAGSHIP_SLUGS.length;
