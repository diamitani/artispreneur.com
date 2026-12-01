import type { EpkDesignFamily } from "../creative/direction";
import { goldEditorialCss } from "./gold-editorial/styles";
import { paperGalleryCss } from "./paper-gallery/styles";
import { signalPosterCss } from "./signal-poster/styles";
export function familyStyles(family: EpkDesignFamily): string {
  return family === "gold-editorial" ? goldEditorialCss : family === "paper-gallery" ? paperGalleryCss : family === "signal-poster" ? signalPosterCss : "";
}
/** Every slot is already escaped/URL-validated by the shared facts renderer. */
export function familyHero(family: EpkDesignFamily, slots: { original: string; image: string; name: string; eyebrow: string; tagline: string; actions: string; meta: string }): string {
  const { image, name, eyebrow, tagline, actions, meta } = slots;
  if (family === "paper-gallery") return `<header class="hero"><div class="wrap gallery-intro"><div class="gallery-copy"><p class="kicker">${eyebrow}</p>${name}${tagline}${actions}${meta}</div><div class="gallery-portrait">${image || '<div class="gallery-empty" aria-hidden="true">The artist.</div>'}</div></div></header>`;
  if (family === "signal-poster") return `<header class="hero"><div class="wrap poster-heading"><p class="kicker">${eyebrow}</p>${name}</div><div class="poster-stage">${image || '<div class="poster-empty" aria-hidden="true">ART / SOUND</div>'}<div class="poster-copy">${tagline}${actions}${meta}</div></div></header>`;
  return slots.original;
}
