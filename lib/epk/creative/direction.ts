import type { EpkSubmissionInputs } from "../epk-builder-engine";
export const DESIGN_FAMILIES = ["gold-editorial", "midnight-editorial", "paper-gallery", "signal-poster"] as const;
export type EpkDesignFamily = typeof DESIGN_FAMILIES[number];
export interface EpkCreativeBrief {
  family?: EpkDesignFamily | "auto";
  mood?: "cinematic" | "intimate" | "electric";
  focus?: "story" | "catalog" | "live";
  notes?: string;
}
export const FAMILY_OPTIONS: { id: EpkDesignFamily; name: string; description: string }[] = [
  { id: "gold-editorial", name: "Gold editorial", description: "Dark charcoal and gold, serif headlines, a full photo gallery grid and banded stats. The default." },
  { id: "midnight-editorial", name: "Midnight editorial", description: "Full-bleed monochrome portrait, large type and a dark magazine rhythm." },
  { id: "paper-gallery", name: "Paper gallery", description: "Warm paper, serif typography, framed portrait and a record-sleeve gallery." },
  { id: "signal-poster", name: "Signal poster", description: "High-contrast event-poster type, color photography and a stacked release index." },
];
export function normalizeCreativeBrief(raw: unknown): EpkCreativeBrief | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const b = raw as Record<string, unknown>;
  return {
    family: DESIGN_FAMILIES.includes(b.family as EpkDesignFamily) ? b.family as EpkDesignFamily : "auto",
    mood: ["cinematic", "intimate", "electric"].includes(String(b.mood)) ? b.mood as EpkCreativeBrief["mood"] : undefined,
    focus: ["story", "catalog", "live"].includes(String(b.focus)) ? b.focus as EpkCreativeBrief["focus"] : undefined,
    // Notes inform the human review, not executable CSS/HTML or a factual source.
    notes: typeof b.notes === "string" ? b.notes.trim().slice(0, 700) : undefined,
  };
}
export function selectArtDirection(inputs: EpkSubmissionInputs): { family: EpkDesignFamily; reason: string; source: "artist" | "brief" | "default"; revisionLimit: 2; review: "visual_review_required" } {
  const brief = normalizeCreativeBrief(inputs.creativeBrief);
  if (brief?.family && brief.family !== "auto") return { family: brief.family, reason: "Artist selected this layout family.", source: "artist", revisionLimit: 2, review: "visual_review_required" };
  let family: EpkDesignFamily = "gold-editorial";
  let reason = "Gold editorial default - dark and gold with the photo gallery grid. You can change it without changing your facts.";
  let source: "brief" | "default" = "default";
  if (brief?.mood === "intimate" || brief?.focus === "catalog") { family = "paper-gallery"; reason = "The brief favors an intimate gallery and catalog-led presentation."; source = "brief"; }
  else if (brief?.mood === "electric" || brief?.focus === "live") { family = "signal-poster"; reason = "The brief favors electric energy or a live-show presentation."; source = "brief"; }
  else if (brief?.mood === "cinematic" || brief?.focus === "story") { family = "midnight-editorial"; reason = "The brief favors cinematic portraiture and a story-led presentation."; source = "brief"; }
  return { family, reason, source, revisionLimit: 2, review: "visual_review_required" };
}
