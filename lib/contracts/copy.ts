/**
 * Contracts UX copy: one source for the public home page section, the
 * signed-in Home panel, and docs/27-ux-copy-contracts.md.
 *
 * Voice (matches the rest of the home page): plain words, no jargon, short
 * sentences, "you" first. The public site calls Artie "your assistant";
 * inside the app it is "Artie". Numbers come from code, never from here.
 * Client-safe: plain data only.
 */

export const HOME_CONTRACTS = {
  id: "contracts",
  eyebrow: "Music contracts",
  headline: "Contracts that already know you.",
  subhead: (count: number) =>
    `Pick from ${count} agreements, from split sheets to management deals. Your name, company and songs fill in for you, so you review instead of retype.`,
  benefits: [
    {
      title: "Filled in for you",
      body: "Your legal name, company and PRO come from your profile. Pick a song and its title, ISRC and each writer’s split come from your catalog. You check the details instead of typing them again.",
      cta: "Start a pre-filled split sheet",
      href: "/signup?next=%2Fapp%2Fvault%2Fcontracts%2Fnew%3Ftemplate%3Dsplit-sheet",
    },
    {
      title: "Warnings in plain English",
      body: "Every agreement in the library carries its own watch-fors, marked red, yellow or green, so you know what to push back on before you sign, like a management commission with no end date.",
      cta: "Browse the templates",
      href: "/split-sheets",
    },
    {
      title: "Kept private, kept together",
      body: "Every contract lives in your Artist Vault behind your sign-in. Upload the signed copy next to the draft, and each send is logged, so you can always show who got what and when.",
      cta: "Open your Vault",
      href: "/app/vault",
    },
    {
      title: "An assistant that fills the blanks",
      body: "Once your facts are in, your assistant can draft the remaining blanks using only what you’ve supplied, never inventing names, dates or percentages. Anything it can’t confirm is marked [TO CONFIRM], and you read every word before it’s kept.",
      cta: "Try the assistant free",
      href: "#try",
    },
  ],
  /** The mock document: every row says where the value comes from. No invented artist, names or numbers. */
  mock: {
    title: "Split sheet",
    caption: "What you fill in, and what we fill in for you",
    rows: [
      { label: "Your legal name", source: "From your profile", auto: true },
      { label: "Your company and PRO", source: "From your profile", auto: true },
      { label: "Song title and ISRC", source: "From your catalog", auto: true },
      { label: "Each writer’s share", source: "From your catalog", auto: true },
      { label: "Co-writer’s name", source: "You type it", auto: false },
    ],
  },
  primaryCta: "Create a free split sheet",
  secondaryCta: (count: number) => `Browse all ${count} templates`,
  trust: "Only you can see your contracts. Your assistant reads one only when you ask it to.",
  disclaimer: "Templates are starting points, not legal advice. Have an entertainment lawyer read it before you sign.",
} as const;

export const APP_HOME_CONTRACTS = {
  title: "Contracts",
  /** No contracts yet and no tracks: introduce the feature. */
  intro: "Split sheets, beat licenses, management deals and more. Your details fill in for you.",
  /** Has tracks, no contracts: the nudge. */
  nudge: (trackCount: number) =>
    trackCount === 1
      ? "You have 1 song in your catalog and no split sheet. Lock in who owns what while everyone remembers."
      : `You have ${trackCount} songs in your catalog and no split sheet. Lock in who owns what while everyone remembers.`,
  nudgeCta: "Create a split sheet",
  /** Has contracts. */
  summary: (count: number) => (count === 1 ? "1 contract in your Vault" : `${count} contracts in your Vault`),
  open: "Open contracts",
  create: "New contract",
  browse: "Browse templates",
  /** Storage not set up (migration 024 not applied) or temporarily unreadable. */
  unavailable: "Contracts aren’t available right now. Try again in a minute.",
} as const;
