/**
 * Where "Run it" goes for a skill — one rule for the marketplace, Home,
 * the command palette and the marketing site.
 *
 * Flagship skills deep-link straight into the desk that runs them
 * (/app/desks/go resolves the desk and queues the starter prompt).
 * Every other skill opens its detail page, which carries its own CTA,
 * so we never promise a run the backend doesn't support yet.
 * Client-safe.
 */
import { isFlagshipSkill } from "./flagship";

export function skillRunHref(slug: string): string {
  return isFlagshipSkill(slug) ? `/app/desks/go?skill=${encodeURIComponent(slug)}` : `/services/${slug}`;
}

export function skillRunLabel(slug: string): string {
  return isFlagshipSkill(slug) ? "Run it" : "View skill";
}
