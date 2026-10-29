/**
 * WS7: NLP phrase to PAL plan routing (pure, deterministic, zero LLM calls).
 *
 * Artists talk, they do not type commands. This module scores a plain
 * language message against a typed skill catalog, compiles the winning
 * intent(s) into a structured PAL plan, and applies the confirm rules as
 * pure logic. It follows the Codex design pass (.sprint/WS7-codex-design.md,
 * openai/gpt-5.1-codex) for types, scorer shape, and thresholds, with the
 * deviations recorded in .sprint/WS7-report.md:
 *   - fire threshold 0.62 (design said 0.72): short artist utterances with
 *     one strong keyword ("need an epk") must fire; precision is protected
 *     by the negative bank and the exact phrase weighting instead.
 *   - Multi-intent plans are not sent to clarification just because the
 *     top two scores are close: when each intent carries its own exact
 *     phrase evidence, closeness means co-occurrence, not ambiguity.
 *
 * Catalog sync path: the curated definitions below are intent metadata,
 * not a skill store. The runtime skill catalog is built in
 * lib/pal-plan.ts from the site's own data (getSkills() in
 * lib/skills/catalog.ts, which joins lib/products.ts with the skill
 * packages) plus PUBLIC_TOOLS from lib/mcp/public.ts. The 384-skill
 * library export (workspace agent-harness-plugins/skills.json, keys:
 * slug, name, description, category, sha256, packages) was used only as
 * the design and corpus reference; it is never imported into the app.
 * Erin Mitten's Label OS production skills are the canonical skill slugs
 * for the money-job intents where they match (see ERIN_SKILL_MAP).
 *
 * No server imports: this file is client-safe and unit-tested directly.
 */

export type CostTier = "free" | "byok" | "paid";

export interface SkillMeta {
  slug: string;
  name: string;
  description: string;
  examples: string[];
  costTier: CostTier;
  /** True when running it sends, files, signs, or charges: needs a tap. */
  consequential: boolean;
  curatedTriggers: string[];
  requiredInputs: string[];
}

export interface IntentDefinition {
  /** First-class intent id, e.g. "royalty_health_check". */
  id: string;
  /** Default skill slug a plan step carries for this intent. */
  skillSlug: string;
  name: string;
  description: string;
  costTier: CostTier;
  consequential: boolean;
  requiredInputs: string[];
  /** Site skill slugs (lib/skills/catalog.ts) this intent can run today. */
  siteSkillSlugs: string[];
  /** Public MCP tool that executes a read-only slice today, if any. */
  mcpTool: string | null;
  /** Exact phrases, matched on the normalized message. Strong evidence. */
  phrases: string[];
  /** Weighted keyword groups: every token in a group must be present. */
  keywordGroups: string[][];
  /** Single strong tokens: each one present is real evidence. */
  strongTokens: string[];
  /** Variant skill slugs chosen when variant phrases match first. */
  variants: { slug: string; phrases: string[] }[];
  clarifyingQuestion: string;
}

/**
 * Erin Mitten Label OS skills (Patrick ordered them incorporated
 * 2026-10-23) mapped onto the first-class intents. These slugs are the
 * canonical skill slugs for their intents; the site shop slugs stay as
 * the executable-today mapping in each definition's siteSkillSlugs.
 */
export const ERIN_SKILL_MAP: Record<string, { intent: string; note: string }> = {
  "build-epk": { intent: "epk_build", note: "Canonical EPK build skill for the epk_build intent." },
  "royalty-gap-audit": { intent: "royalty_health_check", note: "Default royalty health check skill: finds registration and collection gaps." },
  "royalty-recovery-overview": { intent: "royalty_health_check", note: "Recovery variant: money already owed and how it is recovered." },
  "artist-registration-plan": { intent: "register_and_splits", note: "Canonical registration plan skill for the register_and_splits intent." },
  "artist-news-check": { intent: "artist_news_check", note: "Own intent: news and mentions about the artist or a song." },
  "royalty-coverage-audit": { intent: "royalty_health_check", note: "Coverage variant: am I registered everywhere I should be." },
  "royalty-registry-lookups": { intent: "royalty_health_check", note: "Registry lookup variant: MLC, SoundExchange, PRO repertoire searches." },
};

export const INTENT_DEFINITIONS: IntentDefinition[] = [
  {
    id: "royalty_health_check",
    skillSlug: "royalty-gap-audit",
    name: "Royalty health check",
    description: "Check whether every royalty stream you are owed can find you, and what is missing.",
    costTier: "free",
    consequential: false,
    requiredInputs: [],
    siteSkillSlugs: ["royalty-readiness", "track-royalties-on-dsps"],
    mcpTool: null,
    phrases: [
      "royalty health check", "royalty check", "check my royalties", "check my royalty",
      "missing royalties", "missing royalty", "unpaid royalties", "royalties owed",
      "am i getting paid", "getting all my royalties", "get all my royalties",
      "collect all my royalties", "collect my royalties", "royalty audit",
      "royalty gap audit", "royalty gaps", "where is my money", "where s my money",
      "owed money from my music", "money from my streams", "paid for my streams",
      "not getting paid", "streams but no money", "royalties are missing",
      "royalty recovery", "recover my royalties", "recover royalties",
      "money am i owed", "how much am i owed", "unclaimed royalties",
      "am i registered everywhere", "registered everywhere", "royalty coverage",
      "check my royalty coverage", "coverage audit", "registered everywhere i should be",
      "look up my songs", "look up my song", "is this song in", "is my song in",
      "search the mlc", "in the mlc", "in soundexchange", "registry lookups",
      "check the registries", "find my songs in",
    ],
    keywordGroups: [
      ["royalty", "missing"], ["royalties", "missing"], ["royalties", "owed"],
      ["royalties", "check"], ["royalty", "check"], ["streams", "paid"],
      ["song", "mlc"], ["songs", "mlc"], ["song", "soundexchange"],
      ["registered", "everywhere"], ["royalty", "coverage"],
    ],
    strongTokens: ["royalties", "royalty", "soundexchange"],
    variants: [
      { slug: "royalty-coverage-audit", phrases: ["am i registered everywhere", "registered everywhere", "royalty coverage", "check my royalty coverage", "coverage audit", "registered everywhere i should be"] },
      { slug: "royalty-registry-lookups", phrases: ["look up my songs", "look up my song", "is this song in", "is my song in", "search the mlc", "in the mlc", "in soundexchange", "registry lookups", "check the registries", "find my songs in"] },
      { slug: "royalty-recovery-overview", phrases: ["royalty recovery", "recover my royalties", "recover royalties", "unclaimed royalties", "money am i owed", "how much am i owed"] },
    ],
    clarifyingQuestion: "Want me to check whether your royalties can all find you, or look up specific songs in the registries?",
  },
  {
    id: "register_and_splits",
    skillSlug: "artist-registration-plan",
    name: "Register and splits",
    description: "Register your songs so royalties can find you, and get every split in writing.",
    costTier: "free",
    consequential: true,
    requiredInputs: ["songTitle"],
    siteSkillSlugs: ["register-with-pro", "register-tracks-with-pro", "create-split-sheet-agreement", "claim-tracks-with-pro"],
    mcpTool: null,
    phrases: [
      "split sheet", "split sheets", "register my song", "register my track",
      "register my music", "register my songs", "register my tracks",
      "register with a pro", "register with pro", "sign up with ascap",
      "sign up with bmi", "join ascap", "join bmi", "pro registration",
      "registration plan", "register and splits", "sort my splits",
      "sort out splits", "splits sorted", "do my splits", "set up my splits",
      "split it 50 50", "copyright my song", "register my copyright",
      "need splits", "need a split", "split with my producer",
      "register this track", "register a song", "register my work",
    ],
    keywordGroups: [
      ["split", "sheet"], ["register", "song"], ["register", "track"],
      ["register", "music"], ["splits", "producer"], ["splits", "song"],
      ["ascap", "sign"], ["bmi", "sign"], ["register", "pro"],
    ],
    strongTokens: ["splits", "ascap", "bmi", "sesac"],
    variants: [
      { slug: "create-split-sheet-agreement", phrases: ["split sheet", "split sheets", "sort my splits", "sort out splits", "splits sorted", "do my splits", "set up my splits", "need splits", "split with my producer"] },
    ],
    clarifyingQuestion: "Want a registration plan for your songs, or a split sheet for one song?",
  },
  {
    // WS10 integration (coordinator): sending a document for signature is
    // its own intent, distinct from creating the split sheet. The variant
    // slugs are the WS10 e-sign template slugs in lib/contracts/templates.ts
    // (split-sheet first, per the send order there). Consequential: an
    // e-sign send always waits for the artist's explicit tap, and the WS10
    // policy gate (splits total 100% and fully signed) runs at send time.
    id: "contract_send",
    skillSlug: "contract-send",
    name: "Send for signature",
    description: "Send a split sheet, producer agreement, or work for hire agreement out for e-signature from the Vault contract sender.",
    costTier: "free",
    consequential: true,
    requiredInputs: [],
    siteSkillSlugs: [],
    mcpTool: null,
    phrases: [
      "send the split sheet", "send my split sheet", "send the split sheet to",
      "split sheet to my co-writers", "split sheet to my cowriters",
      "get the split sheet signed", "split sheet signed", "get it signed",
      "send it for signature", "send for signature", "send the contract",
      "send a contract", "send the producer agreement", "send the work for hire",
      "send the agreement", "email the split sheet", "send out the split sheet",
      "send this to my co-writers", "co-writers need to sign", "for signatures",
      "send the split sheet to my co-writers", "send the split sheet to my cowriters",
    ],
    keywordGroups: [
      ["send", "split"], ["send", "signature"], ["send", "contract"],
      ["send", "agreement"], ["sign", "split"], ["send", "co-writers"],
      ["send", "cowriters"], ["email", "split"], ["send", "producer"],
      ["split", "signed"], ["get", "signed"],
    ],
    strongTokens: ["send", "signature", "esign", "signed"],
    variants: [
      { slug: "split-sheet", phrases: ["split sheet"] },
      { slug: "producer-agreement", phrases: ["producer agreement", "producer contract"] },
      { slug: "work-for-hire", phrases: ["work for hire", "work-for-hire"] },
    ],
    clarifyingQuestion: "Which document should go out for signature: the split sheet, a producer agreement, or a work for hire agreement?",
  },
  {
    id: "release_checklist",
    skillSlug: "release_checklist",
    name: "Release checklist",
    description: "Everything checked before your release drops: master, artwork, metadata, rights, distribution, promotion.",
    costTier: "free",
    consequential: false,
    requiredInputs: [],
    siteSkillSlugs: ["distribution-readiness", "release-music-with-dsp"],
    mcpTool: "check_release_readiness",
    phrases: [
      "release checklist", "checklist for my release", "what am i missing",
      "my song drops", "my album drops", "my single drops", "song drops in",
      "album drops in", "release drops", "dropping friday", "drops friday",
      "drops this friday", "ready to release", "put out my song",
      "release my song", "release my album", "release plan", "rollout plan",
      "dropping in", "drops in", "my release drops", "new single drops",
      "new album drops", "about to drop", "dropping my", "release ready",
      "am i ready to release", "ready for my release", "before my release",
      "upload my release", "check my release", "release readiness",
    ],
    keywordGroups: [
      ["release", "checklist"], ["song", "drops"], ["album", "drops"],
      ["single", "drops"], ["dropping", "friday"], ["release", "missing"],
      ["ready", "release"], ["release", "ready"],
    ],
    strongTokens: ["checklist", "rollout"],
    variants: [],
    clarifyingQuestion: "Want a checklist for an upcoming release? Tell me the release date if you have one.",
  },
  {
    id: "epk_build",
    skillSlug: "build-epk",
    name: "EPK build",
    description: "Build an electronic press kit a booker, journalist, or brand can say yes to.",
    costTier: "free",
    consequential: false,
    requiredInputs: [],
    siteSkillSlugs: ["create-an-epk"],
    mcpTool: null,
    phrases: [
      "press kit", "electronic press kit", "media kit", "build my epk",
      "make an epk", "make my epk", "need an epk", "need a epk", "build an epk",
      "create an epk", "create my epk", "epk build", "epk builder",
      "build a press kit", "make a press kit", "need a press kit",
      "one sheet for my", "artist one sheet", "update my epk", "redo my epk",
      "an epk", "my epk", "the epk",
    ],
    keywordGroups: [["press", "kit"], ["media", "kit"], ["epk", "build"]],
    strongTokens: ["epk"],
    variants: [],
    clarifyingQuestion: "Want me to build your EPK? I will ask who it is for first, bookers, press, or brands.",
  },
  {
    id: "contacts_pitch",
    skillSlug: "contacts_pitch",
    name: "Contacts and pitch",
    description: "Find the right contacts and draft a pitch matched to each one.",
    costTier: "free",
    consequential: true,
    requiredInputs: [],
    siteSkillSlugs: ["media-outreach", "playlist-outreach", "booking-outreach", "add-music-to-collaborative-playlist"],
    mcpTool: null,
    phrases: [
      "pitch my music", "pitch my song", "pitch my track", "pitch to playlists",
      "pitch playlists", "book me", "get booked", "booking outreach",
      "find contacts", "find me contacts", "contact promoters",
      "reach out to promoters", "reach out to curators", "reach out to venues",
      "submit to playlists", "get on playlists", "playlist pitch",
      "playlist pitching", "media outreach", "pitch email", "book shows",
      "book a show", "get gigs", "find promoters", "find venues",
      "find playlist curators", "pitch my album", "send a pitch", "playlist curators",
    ],
    keywordGroups: [
      ["pitch", "playlist"], ["pitch", "music"], ["pitch", "song"],
      ["book", "shows"], ["find", "contacts"], ["playlist", "curators"],
      ["reach", "out", "promoters"], ["get", "booked"],
    ],
    strongTokens: ["pitch", "booked", "booking"],
    variants: [],
    clarifyingQuestion: "Who do you want to pitch: playlists, venues and promoters, or press?",
  },
  {
    id: "artist_news_check",
    skillSlug: "artist-news-check",
    name: "Artist news check",
    description: "Check for news, reviews, and mentions about you or your music.",
    costTier: "free",
    consequential: false,
    requiredInputs: [],
    siteSkillSlugs: [],
    mcpTool: null,
    phrases: [
      "any news about", "news about my", "news about me", "any press about",
      "press about my", "mentions of my", "any mentions", "written about my",
      "reviews of my", "any reviews", "news check", "check the news",
      "anyone talking about", "talking about my song", "talking about my album",
      "coverage of my", "media coverage", "what are people saying about my",
      "people saying about my", "buzz about my", "any buzz",
    ],
    keywordGroups: [
      ["news", "about", "my"], ["press", "about", "my"], ["reviews", "my"],
      ["mentions", "my"], ["saying", "about", "my"],
    ],
    strongTokens: ["news"],
    variants: [],
    clarifyingQuestion: "Want me to check news and mentions about you, or about one specific song?",
  },
];

export const INTENT_BY_ID: Record<string, IntentDefinition> = Object.fromEntries(
  INTENT_DEFINITIONS.map((d) => [d.id, d]),
);

/** Dependency order: registration before release, EPK before pitching. */
export const DEPENDENCY_ORDER: Record<string, number> = {
  royalty_health_check: 0,
  // contract_send sits ahead of register_and_splits so it wins score ties:
  // a send verb ("send the split sheet to my co-writers") is the more
  // specific intent than creating the sheet. The send itself stays gated
  // by the confirmation tap and the WS10 split policy at send time.
  contract_send: 1,
  register_and_splits: 2,
  release_checklist: 3,
  epk_build: 4,
  contacts_pitch: 5,
  artist_news_check: 6,
};

export const ROUTER_THRESHOLDS = {
  /** Score at or above this fires an intent. Design said 0.72, see header. */
  fire: 0.62,
  /** Top score below this (single intent, no exact phrase) clarifies. */
  lowConfidence: 0.82,
  /** Top two within this margin with shared evidence clarifies. */
  margin: 0.07,
} as const;

/* ------------------------------ normalization ------------------------------ */

const SYNONYMS: Record<string, string[]> = {
  royalties: ["royalty", "royalties"],
  royalty: ["royalty", "royalties"],
  drops: ["drops", "drop", "dropping", "release", "releases", "releasing"],
  drop: ["drops", "drop", "dropping", "release"],
  dropping: ["dropping", "drops", "drop", "release", "releasing"],
  release: ["release", "drops", "drop", "dropping"],
  splits: ["splits", "split"],
  split: ["split", "splits"],
  pitch: ["pitch", "pitching", "submit"],
  pitching: ["pitching", "pitch"],
  booked: ["booked", "booking", "book"],
  booking: ["booking", "booked", "book"],
  epk: ["epk"],
  register: ["register", "registration", "sign up", "join"],
  registration: ["registration", "register"],
  paid: ["paid", "pay", "money"],
  money: ["money", "paid"],
  news: ["news", "press", "mentions", "coverage", "buzz"],
  press: ["press", "news", "media"],
};

/** Common artist misspellings folded before matching. */
const SPELL_FIXES: Record<string, string> = {
  royality: "royalty", royaltys: "royalties", royalities: "royalties",
  royaties: "royalties", splt: "split", splitt: "split", cheklist: "checklist",
  checklis: "checklist", releae: "release", relase: "release", relese: "release",
  pres: "press", kitt: "kit", pich: "pitch", ptich: "pitch",
  registar: "register", registeration: "registration", ascap: "ascap",
  soundexhange: "soundexchange", soundexchange: "soundexchange",
  fridy: "friday", firday: "friday",
};

export function normalizeText(raw: string): string {
  const stripped = (raw ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['\u2019]/g, " ")
    .replace(/[^a-z0-9%/ ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return stripped
    .split(" ")
    .map((t) => SPELL_FIXES[t] ?? t)
    .join(" ");
}

export function tokenize(normalized: string): string[] {
  return normalized.split(" ").filter((t) => t.length >= 2 || /^\d+$/.test(t));
}

/** Damerau-Levenshtein distance, capped early for speed. */
export function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const m = a.length, n = b.length;
  const d: number[][] = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[m][n];
}

function tokenMatches(token: string, target: string): boolean {
  if (token === target) return true;
  const syns = SYNONYMS[target];
  if (syns && syns.includes(token)) return true;
  if (token.length >= 4 && target.length >= 4 && editDistance(token, target) <= 1) return true;
  return false;
}

function groupPresent(tokens: string[], tokenSet: Set<string>, group: string[]): boolean {
  return group.every((g) => tokens.some((t) => tokenMatches(t, g)) || tokenSet.has(g));
}

/* -------------------------------- negatives -------------------------------- */

const PRICE_ASK = /\b(how much (does|is|would)|price of|what is the price|pricing|how much do you charge|your prices|subscription cost|cost of (the|a|your))\b/;
const SMALL_TALK = /^(hi|hey|hello|yo|thanks|thank you|thank u|bye|good morning|good afternoon|good evening|lol|haha|nice|cool|great|awesome|ok|okay|who are you|what can you do|tell me a joke|what is the weather|weather today|how are you)[\s!.]*$/;
const MONEY_OWED = /\b(owed|unpaid|missing|unclaimed|recover)\b/;

export function isNegativeMessage(normalized: string): boolean {
  if (SMALL_TALK.test(normalized)) return true;
  if (PRICE_ASK.test(normalized) && !MONEY_OWED.test(normalized)) return true;
  if (/\b(tell me a joke|what is the weather|weather (today|tomorrow))\b/.test(normalized)) return true;
  return false;
}

/* -------------------------------- extraction ------------------------------- */

const WEEKDAYS: Record<string, number> = {
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6,
};
const MONTHS: Record<string, number> = {
  january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
  july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
};

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function extractInputs(original: string, now: Date = new Date()): Record<string, string> {
  const out: Record<string, string> = {};
  const text = original ?? "";
  const norm = normalizeText(text);

  // Dates: ISO, numeric, month name, weekday, relative.
  const isoMatch = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  const numericMatch = text.match(/\b(\d{1,2})\/(\d{1,2})\/(20\d{2}|\d{2})\b/);
  const monthMatch = norm.match(/\b(january|february|march|april|may|june|july|august|september|october|november|december) (\d{1,2})(?:st|nd|rd|th)?\b/);
  const inWeeks = norm.match(/\bin (\d+) weeks?\b/);
  const inDays = norm.match(/\bin (\d+) days?\b/);
  const weekdayMatch = norm.match(/\b(next |this )?((?:mon|tues|wednes|thurs|fri|satur|sun)day|fri|mon|tue|wed|thu|sat|sun)\b/);
  if (isoMatch) out.releaseDate = isoMatch[0];
  else if (numericMatch) {
    const y = numericMatch[3].length === 2 ? 2000 + Number(numericMatch[3]) : Number(numericMatch[3]);
    out.releaseDate = iso(new Date(Date.UTC(y, Number(numericMatch[1]) - 1, Number(numericMatch[2]))));
  } else if (monthMatch) {
    let year = now.getUTCFullYear();
    const d = new Date(Date.UTC(year, MONTHS[monthMatch[1]], Number(monthMatch[2])));
    if (d.getTime() < now.getTime() - 86400000) d.setUTCFullYear(year + 1);
    out.releaseDate = iso(d);
  } else if (inWeeks) {
    const d = new Date(now); d.setUTCDate(d.getUTCDate() + Number(inWeeks[1]) * 7); out.releaseDate = iso(d);
  } else if (inDays) {
    const d = new Date(now); d.setUTCDate(d.getUTCDate() + Number(inDays[1])); out.releaseDate = iso(d);
  } else if (weekdayMatch) {
    const names: Record<string, string> = { fri: "friday", mon: "monday", tue: "tuesday", wed: "wednesday", thu: "thursday", sat: "saturday", sun: "sunday" };
    const dayName = names[weekdayMatch[2]] ?? weekdayMatch[2];
    const target = WEEKDAYS[dayName];
    if (target !== undefined) {
      const d = new Date(now);
      let delta = (target - d.getUTCDay() + 7) % 7;
      if (delta === 0 || weekdayMatch[1]?.trim() === "next") delta += delta === 0 ? 7 : 0;
      if (weekdayMatch[1]?.trim() === "next" && delta <= 7 && (target - d.getUTCDay() + 7) % 7 !== 0) delta = (target - d.getUTCDay() + 7) % 7 + 7;
      d.setUTCDate(d.getUTCDate() + delta);
      out.releaseDate = iso(d);
    }
  }
  if (/\btomorrow\b/.test(norm)) { const d = new Date(now); d.setUTCDate(d.getUTCDate() + 1); out.releaseDate = iso(d); }

  // Percentages and split ratios.
  const percents = Array.from(text.matchAll(/(\d{1,3})\s?(?:%|percent)/g)).map((m) => `${m[1]}%`);
  if (percents.length) out.splitPercentages = percents.join(" / ");
  const ratio = norm.match(/\b(\d{1,3})[\/](\d{1,3})\b/);
  if (ratio && !out.splitPercentages && Number(ratio[1]) + Number(ratio[2]) === 100) {
    out.splitPercentages = `${ratio[1]}% / ${ratio[2]}%`;
  }

  // Quoted titles and names.
  const quoted = text.match(/["\u201c]([^"\u201d]{2,80})["\u201d]/) ?? text.match(/'([^']{2,80})'/);
  if (quoted) out.songTitle = quoted[1].trim();
  if (!out.songTitle) {
    const titled = text.match(/\b(?:called|titled|named)\s+([A-Z][\w'&-]*(?:\s+[A-Z][\w'&-]*){0,5})/);
    if (titled) out.songTitle = titled[1].trim();
  }
  const withMatch = text.match(/\bwith\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/);
  if (withMatch) out.collaborator = withMatch[1];
  const featMatch = text.match(/\bfeat\.?\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i);
  if (featMatch) out.collaborator = featMatch[1];

  // PRO affiliation.
  const pro = norm.match(/\b(ascap|bmi|sesac|gmr)\b/);
  if (pro) out.pro = pro[1].toUpperCase();

  return out;
}

/* --------------------------------- scoring --------------------------------- */

export interface IntentMatch {
  intentId: string;
  skillSlug: string;
  score: number;
  confidence: number;
  consequential: boolean;
  costTier: CostTier;
  matchedPhrases: string[];
  extractedInputs: Record<string, string>;
  missingInputs: string[];
}

export interface DetectionResult {
  matches: IntentMatch[];
  negative: boolean;
  normalized: string;
}

function resolveVariant(def: IntentDefinition, normalized: string): string {
  for (const v of def.variants) {
    if (v.phrases.some((p) => normalized.includes(p))) return v.slug;
  }
  return def.skillSlug;
}

export function scoreIntent(def: IntentDefinition, normalized: string, tokens: string[]): number {
  const tokenSet = new Set(tokens);
  let score = 0;
  const phraseHits = def.phrases.filter((p) => normalized.includes(p));
  if (phraseHits.length) score += 0.72 + Math.min(0.16, 0.08 * (phraseHits.length - 1));
  let groupHits = 0;
  for (const g of def.keywordGroups) if (groupPresent(tokens, tokenSet, g)) groupHits++;
  score += Math.min(0.5, groupHits * 0.3);
  let strongHits = 0;
  for (const s of def.strongTokens) if (tokens.some((t) => tokenMatches(t, s))) strongHits++;
  score += Math.min(0.45, strongHits * 0.34);
  // Context boosts (Codex design): date plus release, percent plus splits,
  // registry names plus royalty.
  if (def.id === "release_checklist" && /\b(in \d+|friday|monday|tuesday|wednesday|thursday|saturday|sunday|tomorrow|20\d{2}|\d+\/\d+)\b/.test(normalized)) score += 0.05;
  if (def.id === "register_and_splits" && /\d+\s?(%|percent)/.test(normalized)) score += 0.05;
  if (def.id === "royalty_health_check" && /\b(mlc|soundexchange|ascap|bmi|sesac)\b/.test(normalized)) score += 0.05;
  return Math.min(0.99, score);
}

export function detectIntents(message: string, opts: { now?: Date } = {}): DetectionResult {
  const normalized = normalizeText(message);
  const tokens = tokenize(normalized);
  if (!normalized || isNegativeMessage(normalized)) {
    return { matches: [], negative: true, normalized };
  }
  const extracted = extractInputs(message, opts.now);
  const matches: IntentMatch[] = [];
  for (const def of INTENT_DEFINITIONS) {
    const score = scoreIntent(def, normalized, tokens);
    if (score <= 0) continue;
    const matchedPhrases = def.phrases.filter((p) => normalized.includes(p));
    const skillSlug = resolveVariant(def, normalized);
    const missingInputs = def.requiredInputs.filter((k) => !extracted[k]);
    matches.push({
      intentId: def.id,
      skillSlug,
      score,
      confidence: score,
      consequential: def.consequential,
      costTier: def.costTier,
      matchedPhrases,
      extractedInputs: { ...extracted },
      missingInputs,
    });
  }
  matches.sort((a, b) => b.score - a.score || (DEPENDENCY_ORDER[a.intentId] ?? 9) - (DEPENDENCY_ORDER[b.intentId] ?? 9));
  return { matches, negative: false, normalized };
}

/** Score a message against generic catalog skills (description match). */
export function scoreCatalogSkill(skill: SkillMeta, normalized: string, tokens: string[]): number {
  const descTokens = tokenize(normalizeText(`${skill.name} ${skill.description} ${skill.examples.join(" ")}`));
  const overlap = tokens.filter((t) => descTokens.some((d) => tokenMatches(t, d))).length;
  const jaccard = tokens.length ? overlap / Math.max(tokens.length, 1) : 0;
  let score = jaccard * 0.3;
  for (const trig of skill.curatedTriggers) {
    if (normalized.includes(normalizeText(trig))) score += 0.5;
  }
  return Math.min(0.99, score);
}

/* ------------------------------- PAL compile ------------------------------- */

export interface PalStep {
  intentId: string;
  skillSlug: string;
  extractedInputs: Record<string, string>;
  missingInputs: string[];
  costTier: CostTier;
  confidence: number;
  consequential: boolean;
}

export interface PalPlan {
  steps: PalStep[];
  overallConfidence: number;
  needsConfirmation: boolean;
  needsClarification?: { choices: string[]; question: string };
}

export type CompileResult =
  | { kind: "plan"; plan: PalPlan; detection: DetectionResult }
  | { kind: "clarification"; plan: PalPlan; detection: DetectionResult }
  | { kind: "none"; plan: PalPlan; detection: DetectionResult };

const EMPTY_PLAN: PalPlan = { steps: [], overallConfidence: 0, needsConfirmation: false };

export function compilePalPlan(message: string, opts: { now?: Date } = {}): CompileResult {
  const detection = detectIntents(message, opts);
  const fired = detection.matches.filter((m) => m.score >= ROUTER_THRESHOLDS.fire);
  if (!fired.length) return { kind: "none", plan: EMPTY_PLAN, detection };

  const top = fired[0];
  const second = fired[1];
  const bothHaveOwnPhrases = Boolean(second && top.matchedPhrases.length && second.matchedPhrases.length);
  const marginAmbiguous =
    second &&
    Math.abs(top.score - second.score) < ROUTER_THRESHOLDS.margin &&
    !bothHaveOwnPhrases;
  const lowSingle =
    fired.length === 1 &&
    top.confidence < ROUTER_THRESHOLDS.lowConfidence &&
    top.matchedPhrases.length === 0;

  if (marginAmbiguous || lowSingle) {
    const choices = detection.matches.slice(0, 3).map((m) => INTENT_BY_ID[m.intentId]?.name ?? m.intentId);
    const plan: PalPlan = {
      steps: [],
      overallConfidence: top.confidence,
      needsConfirmation: false,
      needsClarification: {
        choices,
        question: INTENT_BY_ID[top.intentId]?.clarifyingQuestion ?? "Which of these did you mean?",
      },
    };
    return { kind: "clarification", plan, detection };
  }

  const ordered = [...fired].sort(
    (a, b) => (DEPENDENCY_ORDER[a.intentId] ?? 9) - (DEPENDENCY_ORDER[b.intentId] ?? 9) || b.score - a.score,
  );
  const steps: PalStep[] = ordered.map((m) => ({
    intentId: m.intentId,
    skillSlug: m.skillSlug,
    extractedInputs: m.extractedInputs,
    missingInputs: m.missingInputs,
    costTier: m.costTier,
    confidence: m.confidence,
    consequential: m.consequential,
  }));
  const plan: PalPlan = {
    steps,
    overallConfidence: Math.min(...steps.map((s) => s.confidence)),
    needsConfirmation: steps.some((s) => s.consequential),
  };
  return { kind: "plan", plan, detection };
}

/* ------------------------------ confirm rules ------------------------------ */

/** Pure confirm gate: drafts and read-only steps run now, consequential wait. */
export function stepDisposition(step: PalStep, confirmed: boolean): "execute_now" | "requires_confirmation" {
  if (!step.consequential) return "execute_now";
  return confirmed ? "execute_now" : "requires_confirmation";
}

/* ------------------------------- tie-break --------------------------------- */

/**
 * Optional best-model adjudication for near ties. Interface only in WS7:
 * the default is OFF, it is never invoked for the free tier, and the
 * deterministic compile above never depends on it.
 */
export interface TieBreakAdjudicator {
  adjudicate(input: { message: string; candidates: IntentMatch[] }): Promise<string | null>;
}

export const TIE_BREAK_DEFAULT_ENABLED = false;

export async function compilePalPlanWithTieBreak(
  message: string,
  opts: { now?: Date; allowTieBreakLLM?: boolean; tier?: string; adjudicator?: TieBreakAdjudicator } = {},
): Promise<CompileResult> {
  const base = compilePalPlan(message, opts);
  if (base.kind !== "clarification") return base;
  if (!opts.allowTieBreakLLM || !TIE_BREAK_DEFAULT_ENABLED && !opts.adjudicator) return base;
  if (opts.tier === "free" || !opts.tier) return base;
  if (!opts.adjudicator) return base;
  const winner = await opts.adjudicator.adjudicate({ message, candidates: base.detection.matches.slice(0, 3) });
  if (!winner) return base;
  const match = base.detection.matches.find((m) => m.intentId === winner);
  if (!match) return base;
  const step: PalStep = {
    intentId: match.intentId, skillSlug: match.skillSlug,
    extractedInputs: match.extractedInputs, missingInputs: match.missingInputs,
    costTier: match.costTier, confidence: match.confidence, consequential: match.consequential,
  };
  return {
    kind: "plan",
    detection: base.detection,
    plan: { steps: [step], overallConfidence: step.confidence, needsConfirmation: step.consequential },
  };
}

/** Intent event types emitted through the existing /api/events client. */
export const INTENT_EVENT_TYPES = [
  "intent_detected",
  "pal_plan_created",
  "skill_executed",
  "skill_confirmed",
  "skill_dismissed",
] as const;
export type IntentEventType = (typeof INTENT_EVENT_TYPES)[number];

/** Confidence bucket for event meta: no PII, no raw text, ever. */
export function confidenceBucket(c: number): string {
  if (c >= 0.9) return "0.9+";
  if (c >= 0.82) return "0.82-0.9";
  if (c >= 0.62) return "0.62-0.82";
  return "below-fire";
}
