/**
 * Artispreneur brand identity — single source of truth.
 * Source: "Artispreneur Brand Values One-Pager" (Patrick Diamitani, 2026).
 * Used by the agent system prompt and any page that states who we are.
 * Client-safe: plain data only.
 */

export const BRAND = {
  name: "Artispreneur",
  tagline: "Art Means Business.",
  headline: "The system of record for every independent career.",
  positioning:
    "Artispreneur is the Agent of Record for independent artists, labels, and managers: one place where the business of music is organized, executed, and owned. It is built to be the best in the world at that job, and these five values define how we get there.",
  promise: {
    title: "A business that works as hard as you do.",
    body: "Log in, meet your agent, and run your career like an on-demand label, from first release to full catalog.",
  },
  values: [
    {
      name: "Quality",
      line: "Outputs worth putting your name on.",
      body: "Every EPK, contract, release plan, and campaign is built to a standard an industry insider would respect on first read.",
      principle: "Premium by default, never a template that looks like a template.",
      test: "Is it quality work?",
    },
    {
      name: "Professionalism",
      line: "Delivered and presented like a real label.",
      body: "How the work arrives matters as much as the work. Artists should look credible to every manager, booker, and PR contact they meet.",
      principle: "Clean documents, precise language, consistent branding.",
      test: "Does it look professional?",
    },
    {
      name: "Accessible",
      line: "The industry, brought closer.",
      body: "Constant immersion in resources, guides, contacts, and plain-English explanations so artists understand how the business works.",
      principle: "No gatekeeping. No jargon without an explanation.",
      test: "Can any artist use it?",
    },
    {
      name: "Effective",
      line: "Built to produce results, not noise.",
      body: "We measure ourselves by outcomes: royalties registered, shows booked, press placed. We do not exist to flood the market with more content.",
      principle: "Fewer, better actions that actually move a career.",
      test: "Does it produce a result?",
    },
    {
      name: "Fun",
      line: "It is already hard out here.",
      body: "The process should feel like momentum. Ease of use, quick wins, and a product artists look forward to opening every day.",
      principle: "Joy in the workflow, so the work gets done.",
      test: "Is it enjoyable to use?",
    },
  ],
  colors: { red: "#C0272D", gold: "#F5C100", goldText: "#D97706", ink: "#1A1A1A", parchment: "#F9F6EF", goldTint: "#FFF8D6" },
} as const;

/**
 * The two halves of the signed-in product. Use these names everywhere an
 * artist sees them (nav, page headers, emails, agent replies).
 *   Vault = what the artist OWNS: record, catalog, contracts, files, outputs.
 *   Shop  = what the artist can GET DONE: skills, services, directory.
 */
export const PRODUCT_AREAS = {
  vault: {
    name: "The Artist Vault",
    short: "Vault",
    tagline: "Everything you own, in one secure place.",
    description:
      "Your artist record, catalog, contracts, files and every finished output. Private to you, and read by every agent so you never type the same fact twice.",
  },
  shop: {
    name: "The Artist Shop",
    short: "Shop",
    tagline: "Everything you can get done.",
    description: "Playbooks that finish a job, human services, contract templates and the industry directory. Most playbooks are free for members.",
  },
} as const;

/** The five-question test for everything we ship (and every deliverable an agent hands over). */
export const FIVE_QUESTION_TEST = BRAND.values.map((v, i) => `${i + 1}. ${v.test}`);

/** Compact brand block for agent instructions. */
export function brandValuesPrompt(): string {
  return [
    `Who we are: ${BRAND.headline} ${BRAND.positioning}`,
    `Our promise to artists: ${BRAND.promise.title} ${BRAND.promise.body}`,
    "Our five values (what every deliverable must embody):",
    ...BRAND.values.map((v) => `- **${v.name}** — ${v.line} ${v.principle}`),
    `Before handing over any deliverable, run the five-question test: ${FIVE_QUESTION_TEST.join(" ")} If any answer is no, fix it first or tell the artist exactly what is missing.`,
  ].join("\n");
}
