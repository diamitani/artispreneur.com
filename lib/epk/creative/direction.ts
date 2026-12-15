import type { EpkSubmissionInputs } from "../epk-builder-engine";

/**
 * Template frames ("design families"). Each frame is a full layout: a hero
 * structure plus a style layer on the shared, fact-only renderer. Swapping a
 * frame never changes the artist's facts. The last three are modeled on
 * common Framer site archetypes (Swiss portfolio, bento studio, club night);
 * no Framer template code or assets are used.
 */
export const DESIGN_FAMILIES = [
  "gold-editorial",
  "midnight-editorial",
  "paper-gallery",
  "signal-poster",
  "swiss-grid",
  "bento-studio",
  "neon-club",
] as const;
export type EpkDesignFamily = typeof DESIGN_FAMILIES[number];

/** Dynamic spacing: how much air the frame gets. Auto picks it from how much the artist supplied. */
export const DENSITIES = ["compact", "balanced", "airy"] as const;
export type EpkDensity = typeof DENSITIES[number];

export const MOODS = ["cinematic", "intimate", "electric", "minimal", "modern", "nocturnal"] as const;
export type EpkMood = typeof MOODS[number];

export interface EpkCreativeBrief {
  family?: EpkDesignFamily | "auto";
  mood?: EpkMood;
  focus?: "story" | "catalog" | "live";
  density?: EpkDensity | "auto";
  notes?: string;
}

export interface EpkFrameOption {
  id: EpkDesignFamily;
  name: string;
  description: string;
  /** Press kit types this frame reads best for (see lib/epk/kit-types.ts). */
  bestFor: string[];
  tone: "dark" | "light";
}

export const FAMILY_OPTIONS: EpkFrameOption[] = [
  { id: "gold-editorial", name: "Gold editorial", tone: "dark", bestFor: ["general", "media", "release"], description: "Dark charcoal and gold, serif headlines, a full photo gallery grid and banded stats. The default." },
  { id: "midnight-editorial", name: "Midnight editorial", tone: "dark", bestFor: ["media", "general"], description: "Full-bleed monochrome portrait, large type and a dark magazine rhythm." },
  { id: "paper-gallery", name: "Paper gallery", tone: "light", bestFor: ["media", "release", "sync"], description: "Warm paper, serif typography, framed portrait and a record-sleeve gallery." },
  { id: "signal-poster", name: "Signal poster", tone: "light", bestFor: ["booking", "festival"], description: "High-contrast event-poster type, color photography and a stacked release index." },
  { id: "swiss-grid", name: "Swiss grid", tone: "light", bestFor: ["media", "sync", "general"], description: "Clean white page, strict grid, numbered sections, hairline rules and one red accent." },
  { id: "bento-studio", name: "Bento studio", tone: "light", bestFor: ["brand", "release", "general"], description: "Soft rounded tiles: photo, name, story and contact arranged as a bento grid. Modern and friendly." },
  { id: "neon-club", name: "Neon club", tone: "dark", bestFor: ["booking", "festival", "dj"], description: "Black club-night look, acid accent, monospace details and a full-bleed duotone portrait." },
];

const MOOD_FAMILY: Record<EpkMood, EpkDesignFamily> = {
  cinematic: "midnight-editorial",
  intimate: "paper-gallery",
  electric: "signal-poster",
  minimal: "swiss-grid",
  modern: "bento-studio",
  nocturnal: "neon-club",
};

export function normalizeCreativeBrief(raw: unknown): EpkCreativeBrief | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const b = raw as Record<string, unknown>;
  return {
    family: DESIGN_FAMILIES.includes(b.family as EpkDesignFamily) ? b.family as EpkDesignFamily : "auto",
    mood: MOODS.includes(b.mood as EpkMood) ? b.mood as EpkMood : undefined,
    focus: ["story", "catalog", "live"].includes(String(b.focus)) ? b.focus as EpkCreativeBrief["focus"] : undefined,
    density: DENSITIES.includes(b.density as EpkDensity) ? b.density as EpkDensity : "auto",
    // Notes inform the human review, not executable CSS/HTML or a factual source.
    notes: typeof b.notes === "string" ? b.notes.trim().slice(0, 700) : undefined,
  };
}

/**
 * How much real material the artist supplied. Sparse kits get more air so the
 * page reads intentional, not empty; full kits tighten so nothing sprawls.
 * Counts only supplied facts, so it can never reward invented content.
 */
export function contentVolume(inputs: Partial<EpkSubmissionInputs>): number {
  const photos = new Set([inputs.heroImageUrl, inputs.bioImageUrl, ...(inputs.photoUrls || [])].filter(Boolean)).size;
  const bioWords = String(inputs.draftBio || "").trim().split(/\s+/).filter(Boolean).length;
  return Math.min(photos, 6)
    + Math.min(inputs.releases?.length || 0, 6)
    + 2 * Math.min(inputs.pressQuotes?.length || 0, 3)
    + Math.min(inputs.shows?.length || 0, 4)
    + Math.min(inputs.highlights?.length || 0, 4)
    + (bioWords > 180 ? 2 : bioWords > 60 ? 1 : 0)
    + (inputs.technicalRider || inputs.performanceRider || inputs.hospitalityRider ? 2 : 0);
}

export function selectDensity(inputs: Partial<EpkSubmissionInputs>, requested?: EpkDensity | "auto"): { density: EpkDensity; source: "artist" | "content" } {
  if (requested && requested !== "auto") return { density: requested, source: "artist" };
  const v = contentVolume(inputs);
  return { density: v <= 4 ? "airy" : v >= 16 ? "compact" : "balanced", source: "content" };
}

export function selectArtDirection(inputs: EpkSubmissionInputs): {
  family: EpkDesignFamily; reason: string; source: "artist" | "brief" | "default";
  density: EpkDensity; densitySource: "artist" | "content";
  revisionLimit: 2; review: "visual_review_required";
} {
  const brief = normalizeCreativeBrief(inputs.creativeBrief);
  const { density, source: densitySource } = selectDensity(inputs, brief?.density);
  const base = { density, densitySource, revisionLimit: 2 as const, review: "visual_review_required" as const };
  if (brief?.family && brief.family !== "auto") return { ...base, family: brief.family, reason: "Artist selected this template frame.", source: "artist" };
  if (brief?.mood && brief.mood in MOOD_FAMILY && !["cinematic", "intimate", "electric"].includes(brief.mood)) {
    return { ...base, family: MOOD_FAMILY[brief.mood], reason: `The brief asks for a ${brief.mood} look.`, source: "brief" };
  }
  let family: EpkDesignFamily = "gold-editorial";
  let reason = "Gold editorial default - dark and gold with the photo gallery grid. You can change it without changing your facts.";
  let source: "brief" | "default" = "default";
  if (brief?.mood === "intimate" || brief?.focus === "catalog") { family = "paper-gallery"; reason = "The brief favors an intimate gallery and catalog-led presentation."; source = "brief"; }
  else if (brief?.mood === "electric" || brief?.focus === "live") { family = "signal-poster"; reason = "The brief favors electric energy or a live-show presentation."; source = "brief"; }
  else if (brief?.mood === "cinematic" || brief?.focus === "story") { family = "midnight-editorial"; reason = "The brief favors cinematic portraiture and a story-led presentation."; source = "brief"; }
  return { ...base, family, reason, source };
}
