/**
 * Read-only tools Artie runs BEFORE it drafts a skill.
 *
 * Artie's skill path is one model call with no side effects (lib/artie/path.ts).
 * Some skills only make sense with real data in front of the model: a venue
 * or playlist target list needs the actual directory listings, or the model
 * invents them. A skill names the tools it needs in spec.tools; Artie runs
 * them here, in the app, with the artist's own entitlements, and hands the
 * results to the draft as source data. The tools only read. Nothing is sent,
 * saved or changed.
 *
 * Tools:
 *   search_directory  the Artispreneur industry directory (venues, radio,
 *                     playlists, blogs, press...). Contact emails and phones
 *                     only for artists with the directory unlock, exactly as
 *                     the directory page and chat tool do.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { searchDirectory, type DirectoryQuery } from "@/lib/directory";
import { hasDirectoryUnlock } from "@/lib/entitlements";

export const ARTIE_READ_TOOLS = ["search_directory"] as const;
export type ArtieReadTool = (typeof ARTIE_READ_TOOLS)[number];

export function isArtieReadTool(name: unknown): name is ArtieReadTool {
  return typeof name === "string" && (ARTIE_READ_TOOLS as readonly string[]).includes(name);
}

/** Directory categories (as stored) and the words artists use for them. */
const CATEGORY_WORDS: ReadonlyArray<[category: string, pattern: RegExp]> = [
  ["Venues", /\b(venues?|clubs?|bars?|music halls?|gigs?|concerts?|live shows?|tour dates?|book(?:ing)? (?:a |some )?(?:shows?|gigs?|dates?))\b/i],
  ["Radio", /\b(radio|stations?|college radio|dj'?s?|airplay)\b/i],
  ["Playlists", /\b(playlists?|curators?|playlist curators?)\b/i],
  ["Music Blogs", /\b(blogs?|bloggers?)\b/i],
  ["Podcasts", /\b(podcasts?|podcasters?)\b/i],
  ["Reviewers", /\b(reviewers?|reviews?|critics?)\b/i],
  ["Magazines", /\b(magazines?|zines?)\b/i],
  ["Newspapers", /\b(newspapers?|papers?)\b/i],
  ["Press", /\b(press|journalists?|media outlets?|publicists?)\b/i],
  ["Licensing Libraries", /\b(sync|licensing|music librar(?:y|ies))\b/i],
  ["Record Labels", /\b(record labels?|labels?)\b/i],
  ["Distributors", /\b(distributors?|distribution)\b/i],
  ["Publishers", /\b(publishers?|publishing)\b/i],
];

const US_STATES: Record<string, string> = {
  alabama: "AL", alaska: "AK", arizona: "AZ", arkansas: "AR", california: "CA", colorado: "CO",
  connecticut: "CT", delaware: "DE", florida: "FL", georgia: "GA", hawaii: "HI", idaho: "ID",
  illinois: "IL", indiana: "IN", iowa: "IA", kansas: "KS", kentucky: "KY", louisiana: "LA",
  maine: "ME", maryland: "MD", massachusetts: "MA", michigan: "MI", minnesota: "MN",
  mississippi: "MS", missouri: "MO", montana: "MT", nebraska: "NE", nevada: "NV",
  "new hampshire": "NH", "new jersey": "NJ", "new mexico": "NM", "new york state": "NY",
  "north carolina": "NC", "north dakota": "ND", ohio: "OH", oklahoma: "OK", oregon: "OR",
  pennsylvania: "PA", "rhode island": "RI", "south carolina": "SC", "south dakota": "SD",
  tennessee: "TN", texas: "TX", utah: "UT", vermont: "VT", virginia: "VA", washington: "WA",
  "west virginia": "WV", wisconsin: "WI", wyoming: "WY", "district of columbia": "DC",
};
const STATE_CODES = new Set(Object.values(US_STATES));

/** Words that are never a place, even when capitalized. */
const NOT_A_PLACE = new Set([
  "i", "im", "i'm", "my", "me", "we", "our", "find", "get", "make", "build", "give", "show", "list",
  "please", "can", "could", "help", "need", "want", "artie", "hip", "hop", "rnb", "r&b", "pop", "rock",
  "jazz", "edm", "the", "a", "an", "for", "in", "near", "around", "and", "with", "who", "that",
]);

/**
 * Turn an artist's request into a directory query, without a model call.
 * "Find venues in Chicago, IL for my hip hop show" -> { category: "Venues", state: "IL", q: "Chicago" }.
 * Conservative: words it can't place are left out, because the directory
 * matches every word (an extra word means no results).
 */
export function directoryQueryFromMessage(message: string): DirectoryQuery {
  const text = message.slice(0, 600);
  const query: DirectoryQuery = { limit: 15 };

  for (const [category, pattern] of CATEGORY_WORDS) {
    if (pattern.test(text)) { query.category = category; break; }
  }

  const lower = text.toLowerCase();
  for (const [name, code] of Object.entries(US_STATES).sort((a, b) => b[0].length - a[0].length)) {
    if (new RegExp(`\\b${name}\\b`).test(lower)) { query.state = code; break; }
  }
  if (!query.state) {
    const code = text.match(/(?:,\s*|\bin\s+)([A-Z]{2})\b/);
    if (code && STATE_CODES.has(code[1])) query.state = code[1];
  }

  // A city: capitalized words after "in"/"near"/"around" (e.g. "in New Orleans").
  const city = text.match(/\b(?:in|near|around|out of)\s+((?:[A-Z][a-zA-Z.'-]+)(?:\s+[A-Z][a-zA-Z.'-]+){0,2})/);
  if (city) {
    const words = city[1].split(/\s+/).filter((w) => !NOT_A_PLACE.has(w.toLowerCase()) && !STATE_CODES.has(w));
    const place = words.join(" ");
    const isStateName = US_STATES[place.toLowerCase()];
    if (place && !isStateName) query.q = place;
  }
  return query;
}

/** True when a chat message asks for real outreach targets (venues, radio,
 * playlists...), not just mentions one. */
export function wantsTargets(message: string): boolean {
  return !!directoryQueryFromMessage(message).category &&
    /\b(find|list|give me|recommend|suggest|which|where|pitch|reach out|contact|book)\b/i.test(message);
}

interface DirectoryRow {
  name?: unknown; category?: unknown; city?: unknown; state?: unknown; url?: unknown;
  verified?: unknown; verification_status?: unknown; contact_email?: unknown; contact_phone?: unknown;
}

function line(r: DirectoryRow, contacts: boolean): string {
  const place = [r.city, r.state].filter((v) => typeof v === "string" && v).join(", ");
  const parts = [
    String(r.name ?? "").trim(),
    String(r.category ?? ""),
    place || "location not listed",
    typeof r.url === "string" && r.url ? r.url : "no website listed",
  ];
  if (contacts) {
    if (typeof r.contact_email === "string" && r.contact_email) parts.push(`email ${r.contact_email}`);
    if (typeof r.contact_phone === "string" && r.contact_phone) parts.push(`phone ${r.contact_phone}`);
  }
  parts.push(r.verified ? "verified" : `unverified (${String(r.verification_status ?? "unchecked")})`);
  return `- ${parts.join(" | ")}`;
}

export interface ToolResult {
  tool: ArtieReadTool;
  /** Source data handed to the draft, plain text. */
  facts: string;
  /** One line for the run's steps. */
  detail: string;
}

export interface ArtieToolDeps {
  search?: typeof searchDirectory;
  unlock?: typeof hasDirectoryUnlock;
}

async function runSearchDirectory(sb: SupabaseClient, userId: string, message: string, deps: ArtieToolDeps): Promise<ToolResult> {
  const search = deps.search ?? searchDirectory;
  const unlock = deps.unlock ?? hasDirectoryUnlock;
  const contacts = await unlock(sb, userId).catch(() => false);
  const query = directoryQueryFromMessage(message);
  let page = await search(sb, query, { authed: contacts });
  let widened = "";
  // A city that isn't in the data shouldn't leave the artist with nothing:
  // widen once to the category and state, and say so.
  if (!page.results.length && query.q) {
    const { q: _drop, ...wider } = query;
    page = await search(sb, wider, { authed: contacts });
    widened = ` No listings matched "${query.q}", so this is the wider ${[wider.category, wider.state].filter(Boolean).join(" in ") || "directory"} search.`;
  }
  const filters = [query.category && `category ${query.category}`, query.state && `state ${query.state}`, query.q && !widened && `place "${query.q}"`]
    .filter(Boolean).join(", ") || "no filters";
  const rows = page.results as unknown as DirectoryRow[];
  const header =
    `DIRECTORY RESULTS from the Artispreneur industry directory (${rows.length} shown of ${page.total} matches; ${filters}).${widened}\n` +
    "Use ONLY these listings as targets. Do not add venues, outlets, curators, people, emails or phone numbers that are not listed here. " +
    "Imported listings are unverified unless marked verified: tell the artist to confirm each one on its website before outreach. " +
    (contacts
      ? "Contact details are included because this artist has the directory unlock."
      : "Contact emails and phones are withheld on this plan: give the website as the contact route and say the All-Access plan unlocks direct contacts.");
  const facts = rows.length
    ? `${header}\n${rows.map((r) => line(r, contacts)).join("\n")}`
    : `${header}\nNo listings matched. Say so plainly, suggest a wider search (another city, state or category), and do not make up targets.`;
  return {
    tool: "search_directory",
    facts,
    detail: `Searched the industry directory (${filters}): ${rows.length} of ${page.total} listings${contacts ? ", contacts included" : ", contacts withheld on this plan"}.${widened ? " Widened the search." : ""}`,
  };
}

/** Run the read-only tools a skill names in spec.tools, in order. Unknown names are skipped. */
export async function runSkillTools(
  sb: SupabaseClient,
  userId: string,
  tools: unknown,
  message: string,
  deps: ArtieToolDeps = {},
): Promise<ToolResult[]> {
  const names = Array.isArray(tools) ? tools.filter(isArtieReadTool) : [];
  const out: ToolResult[] = [];
  for (const name of Array.from(new Set(names))) {
    if (name === "search_directory") out.push(await runSearchDirectory(sb, userId, message, deps));
  }
  return out;
}
