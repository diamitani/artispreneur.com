/**
 * Dynamic press kit types. One registry ties together what each kind of press
 * kit is for, which renderer template and audience spec it uses, which
 * template frames suit it, its default spacing, and the slide outline used when
 * the artist also wants a deck (lib/epk/presenton.ts). Pure data and pure
 * functions: client- and server-safe, no model or network calls.
 */
import type { EpkTemplateType } from "./epk-builder-engine";
import type { EpkVariant } from "./variants";
import { FAMILY_OPTIONS, type EpkCreativeBrief, type EpkDensity, type EpkDesignFamily } from "./creative/direction";

export type DeckSlideKind = "cover" | "story" | "music" | "proof" | "live" | "audience" | "rider" | "links" | "contact";

export interface KitTypeSpec {
  id: string;
  label: string;
  reader: string;
  /** Renderer template in lib/epk/epk-builder-engine.ts. */
  template: EpkTemplateType;
  /** Section order and required content in lib/epk/variants.ts. */
  variant: EpkVariant;
  /** First entry is the default frame for this kit type. */
  frames: EpkDesignFamily[];
  density: EpkDensity | "auto";
  /** Facts the kit cannot go out without. Missing ones are asked for, never filled. */
  required: string[];
  deck: DeckSlideKind[];
  cta: string;
  keywords: string[];
}

export const KIT_TYPES: KitTypeSpec[] = [
  { id: "general", label: "General EPK", reader: "Press, labels, playlist curators", template: "kit", variant: "general",
    frames: ["gold-editorial", "midnight-editorial", "swiss-grid"], density: "auto",
    required: ["artist name", "genre", "short bio", "one music link", "contact email"],
    deck: ["cover", "story", "music", "proof", "links", "contact"], cta: "Let's work", keywords: ["epk", "press kit", "general", "everything"] },
  { id: "booking", label: "Booking kit", reader: "Venues, promoters, talent buyers", template: "booking", variant: "booking",
    frames: ["signal-poster", "neon-club", "gold-editorial"], density: "compact",
    required: ["artist name", "home market", "set length", "live photo or video link", "booking email"],
    deck: ["cover", "live", "music", "rider", "contact"], cta: "Send the offer", keywords: ["book", "booking", "venue", "promoter", "gig", "show", "tour"] },
  { id: "festival", label: "Festival kit", reader: "Festival programmers", template: "booking", variant: "festival",
    frames: ["signal-poster", "neon-club", "bento-studio"], density: "compact",
    required: ["artist name", "live history with years", "set length", "stage and tech needs", "booking email"],
    deck: ["cover", "live", "proof", "music", "rider", "contact"], cta: "Send the offer", keywords: ["festival", "programmer", "lineup", "stage"] },
  { id: "dj", label: "DJ / club kit", reader: "Clubs, nights, residencies", template: "booking", variant: "booking",
    frames: ["neon-club", "signal-poster"], density: "compact",
    required: ["artist name", "home market", "set length", "a mix or set link", "booking email"],
    deck: ["cover", "live", "music", "rider", "contact"], cta: "Send the offer", keywords: ["dj", "club", "residency", "mix", "techno", "house", "nightlife"] },
  { id: "media", label: "Press kit", reader: "Journalists, editors, podcasts", template: "media", variant: "general",
    frames: ["swiss-grid", "paper-gallery", "midnight-editorial"], density: "airy",
    required: ["artist name", "long bio", "press photos", "contact email"],
    deck: ["cover", "story", "proof", "music", "contact"], cta: "Request an interview", keywords: ["press", "media", "journalist", "interview", "feature", "blog", "pr"] },
  { id: "brand", label: "Brand partnership kit", reader: "Brands, agencies, sponsors", template: "brand", variant: "partnerships",
    frames: ["bento-studio", "swiss-grid", "gold-editorial"], density: "balanced",
    required: ["artist name", "audience numbers the artist supplied", "partnerships email"],
    deck: ["cover", "audience", "story", "proof", "contact"], cta: "Let's build the campaign", keywords: ["brand", "sponsor", "partnership", "agency", "campaign", "collab"] },
  { id: "release", label: "Release campaign kit", reader: "Curators, blogs, radio for one release", template: "general", variant: "release_campaign",
    frames: ["bento-studio", "paper-gallery", "gold-editorial"], density: "balanced",
    required: ["artist name", "release title", "release date", "focus track link", "contact email"],
    deck: ["cover", "music", "story", "proof", "links", "contact"], cta: "Add it to your rotation", keywords: ["release", "single", "album", "ep", "drop", "rollout", "pitch"] },
  { id: "sync", label: "Sync / licensing kit", reader: "Music supervisors, editors", template: "media", variant: "general",
    frames: ["swiss-grid", "paper-gallery"], density: "airy",
    required: ["artist name", "catalog with release dates", "who controls the master and publishing", "contact email"],
    deck: ["cover", "music", "story", "contact"], cta: "Request stems and clearance", keywords: ["sync", "license", "licensing", "supervisor", "supervisors", "tv", "film", "placement"] },
  { id: "one-sheet", label: "One-sheet", reader: "A quick send to anyone", template: "one_sheeter", variant: "general",
    frames: ["swiss-grid", "gold-editorial"], density: "compact",
    required: ["artist name", "genre", "one music link", "contact email"],
    deck: ["cover", "music", "contact"], cta: "Get in touch", keywords: ["one sheet", "one-sheet", "onesheet", "quick", "summary"] },
];

export function getKitType(id: string): KitTypeSpec | undefined {
  return KIT_TYPES.find((k) => k.id === id);
}

/** Pick the kit type from what the artist said. Defaults to the general EPK and says so. */
export function detectKitType(goal: string | undefined): { kit: KitTypeSpec; matched: string | null } {
  const text = (goal || "").toLowerCase();
  let best: { kit: KitTypeSpec; score: number; word: string | null } = { kit: KIT_TYPES[0], score: 0, word: null };
  for (const kit of KIT_TYPES) {
    for (const word of kit.keywords) {
      if (!new RegExp(`(^|[^a-z])${word.replace(/[-]/g, "[- ]?")}($|[^a-z])`).test(text)) continue;
      const score = word.length + (kit.id === "general" ? -10 : 0);
      if (score > best.score) best = { kit, score, word };
    }
  }
  return { kit: best.kit, matched: best.word };
}

/**
 * The creative brief a kit type starts from. An explicit artist choice always
 * wins; the kit type only fills what the artist left open.
 */
export function kitCreativeBrief(kit: KitTypeSpec, chosen?: EpkCreativeBrief): EpkCreativeBrief {
  const family = chosen?.family && chosen.family !== "auto" ? chosen.family : kit.frames[0];
  const density = chosen?.density && chosen.density !== "auto" ? chosen.density : kit.density;
  return { ...chosen, family, density };
}

/** Frame picker rows for a kit type: its recommended frames first, the rest after. */
export function framesFor(kit: KitTypeSpec) {
  const rank = (id: EpkDesignFamily) => { const i = kit.frames.indexOf(id); return i === -1 ? 99 : i; };
  return [...FAMILY_OPTIONS].sort((a, b) => rank(a.id) - rank(b.id)).map((f) => ({ ...f, recommended: kit.frames.includes(f.id) }));
}
