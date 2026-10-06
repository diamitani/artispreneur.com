/**
 * Public EPK kits served at /epk/<slug> (static HTML in public/epk-showcase).
 * Pat Dia is built from content/epk/pat-dia/intake.json with `npm run epk:pat-dia`. Real artists only — no sample or template content.
 * Every artist's own EPK is built in /app/epk and shared from their page.
 */
export const EPK_SLUGS = ["pat-dia"] as const;
export type EpkSlug = (typeof EPK_SLUGS)[number];

export function isEpkSlug(value: string): value is EpkSlug {
  return (EPK_SLUGS as readonly string[]).includes(value);
}

export const EPK_META: Record<EpkSlug, { title: string; description: string }> = {
  "pat-dia": {
    title: "Pat Dia — Electronic Press Kit",
    description: "Official EPK for Pat Dia (Patrick Diamitani) — Chicago producer and songwriter.",
  },
};
