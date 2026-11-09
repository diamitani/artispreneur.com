/**
 * EPK audience variant specs and the material-claim policy. Pure data, client- and
 * server-safe: shared by the in-app chat tools and the public read-only MCP.
 */
/**
 * EPK audience variants (from the Artispreneur EPK Template System v1.0:
 * three production templates — General, Booking, Partnerships — each with
 * a proven section order, required content, and CTA). The agent calls this
 * BEFORE drafting so the document follows the right structure for the
 * artist's goal instead of a generic layout.
 */
export const EPK_VARIANTS = {
  general: {
    label: "General — press, labels, playlists",
    ordered_sections: [
      "Hero / positioning (name, genre, one-line story, photo)",
      "Key stats (4 figures the artist supplied — never invented)",
      "Bio (origin → breakout → current, 3 paragraphs max)",
      "Featured music (focus track + links)",
      "Releases",
      "Timeline (career milestones)",
      "Collaborations",
      "Press proof (real coverage only, with sources)",
      "Socials + streaming links",
      "Contact / CTA — \"Let's Work\"",
    ],
    required_content: ["artist name", "genre", "short bio", "≥1 music link", "contact for inquiries"],
    cta: "Let's Work — contact block with a reachable email",
    constraints: "Stats cells with no supplied number are dropped, not estimated.",
  },
  booking: {
    label: "Booking — venues, promoters, festivals",
    ordered_sections: [
      "Hero / positioning (live photo, set length, market)",
      "Live figures (draw, ticket history the artist supplied)",
      "Draw & markets",
      "Dates & routing (confirmed / on hold / available)",
      "The show (specs, stage plot needs)",
      "Bio + facts + condensed timeline",
      "Music & video (set-list source material)",
      "Tech & hospitality rider",
      "Socials",
      "Contact / CTA — \"Send the offer.\"",
    ],
    required_content: ["artist name", "set length", "home market", "booking contact email", "≥1 live photo or video link"],
    cta: "Send the offer — booking contact block",
    constraints: "Buyer-first: logistics before story. Never invent venue history or festival appearances.",
  },
  partnerships: {
    label: "Partnerships — brands, agencies, sponsors",
    ordered_sections: [
      "Hero / positioning (brand-facing one-liner)",
      "Reach figures (audience numbers the artist supplied)",
      "The opportunity (why brands work with this artist)",
      "Audience (age, traits, platform breakdown)",
      "Previous partners / brand wall (real only)",
      "Activation formats (what a brand can buy)",
      "Bio + timeline",
      "Collaborations",
      "Socials",
      "Contact / CTA — \"Let's build the campaign.\"",
    ],
    required_content: ["artist name", "audience demographics the artist supplied", "partnerships contact email"],
    cta: "Let's build the campaign — partnerships inquiry block",
    constraints: "Metrics-first. Never invent audience metrics, brand deals, or sync placements.",
  },
  festival: {
    label: "Festival — programmers and talent buyers",
    ordered_sections: [
      "Hero / positioning (live photo, genre, stage suitability)",
      "Live history (real festivals/venues played, with years)",
      "Draw & markets",
      "The show (set length, stage needs, crew size)",
      "Bio + condensed timeline",
      "Music (festival-set source material)",
      "Tech rider",
      "Socials + press proof",
      "Contact / CTA — \"Send the offer.\"",
    ],
    required_content: ["artist name", "live history with years", "set length", "stage/tech needs", "booking contact email"],
    cta: "Send the offer — booking contact block",
    constraints: "Programmer scanability first. Never invent festival appearances or draw numbers.",
  },
  release_campaign: {
    label: "Release campaign — EPK + one-sheet + pitch kit",
    ordered_sections: [
      "Hero / positioning (release title, date, genre)",
      "The story (why this release, 3 paragraphs max)",
      "Focus track + links",
      "Artist bio (condensed)",
      "Press proof (real coverage only)",
      "Target list (playlists, blogs, radio — via directory search)",
      "Outreach email templates",
      "Socials",
      "Contact / CTA",
    ],
    required_content: ["artist name", "release title", "release date", "focus track link", "contact email"],
    cta: "Contact block + pitch-ready target list",
    constraints: "A campaign, not just a document: pair with directory search for real pitch targets.",
  },
} as const;

export type EpkVariant = keyof typeof EPK_VARIANTS;
export const EPK_VARIANT_IDS = Object.keys(EPK_VARIANTS) as EpkVariant[];

/**
 * Material claims that must have a source or be excluded (EPK claim policy).
 * Each rule is a label plus the keywords that suggest the claim appears in a
 * draft. Heuristic by design — the model resolves every flag before delivery.
 */
export const MATERIAL_CLAIM_RULES: { label: string; keywords: string[] }[] = [
  { label: "stream count", keywords: ["streams", "monthly listeners", "plays", "spotify", "apple music"] },
  { label: "award", keywords: ["grammy", "award", "nominated", "winner", "platinum", "gold record", "riaa"] },
  { label: "playlist placement", keywords: ["playlist", "editorial playlist"] },
  { label: "press feature", keywords: ["featured in", "rolling stone", "billboard", "pitchfork", "xxl", "cover story", "interview"] },
  {
    label: "venue/festival appearance",
    keywords: ["festival", "headlined", "opened for", "performed at", "played at", "sold out", "sold-out", "venue", "tour"],
  },
  { label: "collaboration", keywords: ["collaboration", "collab", "featuring", " ft. "] },
  { label: "sales figure", keywords: ["revenue", "grossed", "copies sold", "units sold"] },
  { label: "chart position", keywords: ["chart", "hot 100", "billboard 200", "number one", "debuted at"] },
  { label: "support slot", keywords: ["support slot", "opening act", "tour support"] },
  { label: "social-audience metric", keywords: ["followers", "subscribers", "views", "viral", "tiktok"] },
];
