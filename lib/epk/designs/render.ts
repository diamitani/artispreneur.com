import type { EpkDesignFamily } from "../creative/direction";
import { goldEditorialCss } from "./gold-editorial/styles";
import { paperGalleryCss } from "./paper-gallery/styles";
import { signalPosterCss } from "./signal-poster/styles";
import { swissGridCss } from "./swiss-grid/styles";
import { bentoStudioCss } from "./bento-studio/styles";
import { neonClubCss } from "./neon-club/styles";
export { densityStyles } from "./density/styles";

const FAMILY_CSS: Partial<Record<EpkDesignFamily, string>> = {
  "gold-editorial": goldEditorialCss,
  "paper-gallery": paperGalleryCss,
  "signal-poster": signalPosterCss,
  "swiss-grid": swissGridCss,
  "bento-studio": bentoStudioCss,
  "neon-club": neonClubCss,
};

export function familyStyles(family: EpkDesignFamily): string {
  return FAMILY_CSS[family] || "";
}

/** Every slot is already escaped/URL-validated by the shared facts renderer. */
export function familyHero(family: EpkDesignFamily, slots: { original: string; image: string; name: string; eyebrow: string; tagline: string; actions: string; meta: string }): string {
  const { image, name, eyebrow, tagline, actions, meta } = slots;
  if (family === "paper-gallery") return `<header class="hero"><div class="wrap gallery-intro"><div class="gallery-copy"><p class="kicker">${eyebrow}</p>${name}${tagline}${actions}${meta}</div><div class="gallery-portrait">${image || '<div class="gallery-empty" aria-hidden="true">The artist.</div>'}</div></div></header>`;
  if (family === "signal-poster") return `<header class="hero"><div class="wrap poster-heading"><p class="kicker">${eyebrow}</p>${name}</div><div class="poster-stage">${image || '<div class="poster-empty" aria-hidden="true">ART / SOUND</div>'}<div class="poster-copy">${tagline}${actions}${meta}</div></div></header>`;
  if (family === "swiss-grid") return `<header class="hero"><div class="wrap swiss-hero${image ? "" : " swiss-hero--noimg"}"><div class="swiss-copy"><p class="kicker">${eyebrow}</p>${name}${tagline}${actions}</div>${image ? `<div class="swiss-figure">${image}</div>` : ""}${meta ? `<div class="swiss-meta">${meta}</div>` : ""}</div></header>`;
  if (family === "bento-studio") return `<header class="hero"><div class="wrap bento${image ? "" : " bento--noimg"}">${image ? `<div class="bento__tile bento__photo">${image}</div>` : ""}<div class="bento__tile bento__name"><p class="kicker">${eyebrow}</p>${name}</div><div class="bento__tile bento__story">${tagline}${actions}</div>${meta ? `<div class="bento__tile bento__meta">${meta}</div>` : ""}</div></header>`;
  if (family === "neon-club") return image ? slots.original.replace(image, `${image}<div class="neon-tint" aria-hidden="true"></div><div class="neon-scan" aria-hidden="true"></div>`) : slots.original;
  return slots.original;
}
