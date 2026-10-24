/**
 * Curated tools for the landing tools grid (components/marketing/ToolsShowcase).
 * Order is emphasis only; every catalog tool stays reachable via /services.
 * Kept in plain lib (no React) so the guard test can import it.
 */
export const TOOLS_SHOWCASE_SLUGS = [
  "create-an-epk",
  "create-split-sheet-agreement",
  "contract-intake",
  "upload-track-to-catalogue",
  "track-royalties-on-dsps",
  "release-music-with-dsp",
  "directory-search",
  "booking-outreach",
  "knowledge-ingestion",
] as const;
