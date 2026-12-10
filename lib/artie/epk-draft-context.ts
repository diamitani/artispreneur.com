/** Draft-stage distillation of the existing EPK skill and booking reference.
 * Keep this aligned with agents/skills/create-an-epk/SKILL.md,
 * agents/skills/epk-build/SKILL.md and agents/references/epk/examples/pat-dia-bar/notes.md.
 * The example's artist facts and placeholder statistics are never passed to a model. */
export const EPK_DRAFT_CONTEXT = {
  lead: "Write for the stated reader. For a booker: artist and base, specific sound, featured release, and a booking contact. Use only supplied facts. List the missing required music link, then optional photos, press or rider when absent. No scores, press or live-history claims without evidence.",
  review: "Start with CORRECTIONS, then MISSING, as short bullets. Check that the lead included the city, artist type, genre, booking email and the exact supplied release title/date. A usable booking section tells a booker what to include (date, city, budget). Identify the missing Spotify or Apple Music link explicitly when none was supplied. Do not rewrite or repeat the draft.",
  delivery: "Return only unfenced Markdown, up to 120 words. Use one heading with the artist's name, then sections About, Featured release, Booking, and Before sharing. About must include the supplied city and artist type; Booking may request date, city and budget. Keep missing music link, photo or rider in Before sharing, separate from booker copy. Keep the exact names, release date and contact; never add unsupplied claims or placeholders as facts. This is a private draft, not a finished HTML/PDF kit.",
} as const;
