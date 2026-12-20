/**
 * Public web search for the core backend agent's `web_search` tool. Every
 * agent surface that shares the core tool set (Ask Artie, every desk agent,
 * and background jobs through the signed tool bridge) searches through this
 * one chain, so one key here gives them all web search.
 *
 * One search engine is never reliable on its own (they rate-limit or challenge
 * server traffic), so this tries a short chain and stops at the first one that
 * returns real, relevant results:
 *
 *   1. Exa Search API     (key, optional)            EXA_AI_API_KEY (alias EXA_API_KEY)
 *   2. Brave Search API   (free-tier key, optional)  BRAVE_SEARCH_API_KEY
 *   3. Tavily Search API  (free-tier key, optional)  TAVILY_API_KEY
 *   4. DuckDuckGo HTML    (no key)
 *   5. Wikipedia search   (no key, encyclopedic topics only)
 *
 * Rules this file keeps:
 *  - No mock data. If every engine fails or finds nothing, say so.
 *  - An engine that blocks or challenges us is skipped, never bypassed: we send
 *    an honest User-Agent and do not spoof a browser.
 *  - Search excerpts are leads, not proof; callers still attach a source notice.
 *
 * This module is pure (no `server-only`, no direct network import). The caller
 * passes the SSRF-safe fetcher, which also makes it unit-testable offline.
 */
import { readableHtml, relevantSearchResults, type SearchHit } from "./source-artifacts";

export type SearchFetcher = (url: string, options: {
  method?: "GET" | "POST";
  headers?: Record<string, string>;
  body?: string;
  maxBytes?: number;
  allowedHost?: (hostname: string) => boolean;
}) => Promise<{ status: number; body: Buffer }>;

export type SearchOutcome = "results" | "empty" | "blocked" | "error";
export interface SearchAttempt { provider: string; outcome: SearchOutcome }

export type WebSearchResult =
  | { ok: true; provider: string; provider_label: string; results: SearchHit[]; tried: SearchAttempt[] }
  | { ok: true; provider: null; results: []; tried: SearchAttempt[]; note: string }
  | { ok: false; error: string; tried: SearchAttempt[] };

const USER_AGENT = "ArtispreneurBot/1.0 (+https://www.artispreneur.com)";
const MAX_RESULTS = 6;
/** Stop starting new engines once this much wall time is spent (each fetch also has its own 10s timeout). */
const TIME_BUDGET_MS = 18_000;

/** The engine refused or challenged us (rate limit, bot check, bad key). Skip it, do not work around it. */
class ProviderBlocked extends Error {}

interface Provider {
  id: string;
  label: string;
  /** Keyed engines rank results themselves; keyless ones get the relevance filter. */
  keyed: boolean;
  enabled: (env: SearchEnv) => boolean;
  run: (query: string, fetcher: SearchFetcher, env: SearchEnv) => Promise<SearchHit[]>;
}
export interface SearchEnv { EXA_AI_API_KEY?: string; EXA_API_KEY?: string; BRAVE_SEARCH_API_KEY?: string; TAVILY_API_KEY?: string }

/** The Exa key under either name; EXA_AI_API_KEY is the one set in production. */
function exaKey(env: SearchEnv): string {
  return env.EXA_AI_API_KEY?.trim() || env.EXA_API_KEY?.trim() || "";
}

function httpsHit(title: string, url: string, excerpt: string): SearchHit | null {
  try { if (new URL(url).protocol !== "https:") return null; } catch { return null; }
  const cleanTitle = readableHtml(title);
  if (!cleanTitle) return null;
  return { title: cleanTitle.slice(0, 200), url, excerpt: readableHtml(excerpt).slice(0, 600) };
}

function assertOk(status: number, label: string): void {
  if (status === 401 || status === 402 || status === 403 || status === 429 || status === 202) throw new ProviderBlocked(`${label} refused the request (HTTP ${status})`);
  if (status !== 200) throw new Error(`${label} returned HTTP ${status}`);
}

function parseJson(body: Buffer, label: string): unknown {
  try { return JSON.parse(body.toString("utf8")); } catch { throw new Error(`${label} returned unreadable data`); }
}

// ---------------------------------------------------------------- Exa (API key)
/**
 * Exa returns ranked results with query-relevant highlight excerpts in the
 * same call (POST https://api.exa.ai/search, `x-api-key` header). Highlights
 * are the excerpt; `text`/`summary` only appear if a future request asks for
 * them, so they are read as fallbacks, never required.
 */
export function parseExaResponse(json: unknown): SearchHit[] {
  const rows = (json as { results?: { title?: string; url?: string; highlights?: string[]; text?: string; summary?: string }[] })?.results;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap(r => {
    const str = (v: unknown) => (typeof v === "string" ? v : "");
    const excerpt = (Array.isArray(r?.highlights) ? r.highlights.filter(h => typeof h === "string").join(" ") : "") || str(r?.summary) || str(r?.text);
    const hit = httpsHit(str(r?.title), str(r?.url), excerpt);
    return hit ? [hit] : [];
  });
}
const exa: Provider = {
  id: "exa", label: "Exa", keyed: true,
  enabled: env => Boolean(exaKey(env)),
  run: async (query, fetcher, env) => {
    const res = await fetcher("https://api.exa.ai/search", {
      method: "POST", maxBytes: 600_000, allowedHost: h => h === "api.exa.ai",
      headers: { "Content-Type": "application/json", Accept: "application/json", "x-api-key": exaKey(env), "User-Agent": USER_AGENT },
      body: JSON.stringify({ query, numResults: MAX_RESULTS + 2, contents: { highlights: true } }),
    });
    assertOk(res.status, "Exa");
    return parseExaResponse(parseJson(res.body, "Exa"));
  },
};

// ---------------------------------------------------------------- Brave (API key)
export function parseBraveResponse(json: unknown): SearchHit[] {
  const rows = (json as { web?: { results?: { title?: string; url?: string; description?: string }[] } })?.web?.results;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap(r => { const hit = httpsHit(r?.title ?? "", r?.url ?? "", r?.description ?? ""); return hit ? [hit] : []; });
}
const brave: Provider = {
  id: "brave", label: "Brave Search", keyed: true,
  enabled: env => Boolean(env.BRAVE_SEARCH_API_KEY),
  run: async (query, fetcher, env) => {
    const url = new URL("https://api.search.brave.com/res/v1/web/search");
    url.searchParams.set("q", query); url.searchParams.set("count", String(MAX_RESULTS + 2)); url.searchParams.set("safesearch", "moderate");
    const res = await fetcher(url.href, { maxBytes: 600_000, allowedHost: h => h === "api.search.brave.com", headers: { Accept: "application/json", "X-Subscription-Token": env.BRAVE_SEARCH_API_KEY ?? "", "User-Agent": USER_AGENT } });
    assertOk(res.status, "Brave Search");
    return parseBraveResponse(parseJson(res.body, "Brave Search"));
  },
};

// ---------------------------------------------------------------- Tavily (API key)
export function parseTavilyResponse(json: unknown): SearchHit[] {
  const rows = (json as { results?: { title?: string; url?: string; content?: string }[] })?.results;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap(r => { const hit = httpsHit(r?.title ?? "", r?.url ?? "", r?.content ?? ""); return hit ? [hit] : []; });
}
const tavily: Provider = {
  id: "tavily", label: "Tavily", keyed: true,
  enabled: env => Boolean(env.TAVILY_API_KEY),
  run: async (query, fetcher, env) => {
    const res = await fetcher("https://api.tavily.com/search", {
      method: "POST", maxBytes: 600_000, allowedHost: h => h === "api.tavily.com",
      headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: `Bearer ${env.TAVILY_API_KEY ?? ""}`, "User-Agent": USER_AGENT },
      body: JSON.stringify({ query, max_results: MAX_RESULTS + 2, search_depth: "basic" }),
    });
    assertOk(res.status, "Tavily");
    return parseTavilyResponse(parseJson(res.body, "Tavily"));
  },
};

// ---------------------------------------------------------------- DuckDuckGo (no key)
/** DuckDuckGo wraps outbound links as //duckduckgo.com/l/?uddg=<encoded target>. Ads and internal links are dropped. */
export function unwrapDuckDuckGoLink(href: string): string | null {
  try {
    const decoded = href.replace(/&amp;/g, "&");
    const url = new URL(decoded.startsWith("//") ? `https:${decoded}` : decoded, "https://duckduckgo.com");
    const target = url.searchParams.get("uddg");
    if (target) return target;
    return /(^|\.)duckduckgo\.com$/.test(url.hostname) ? null : url.href;
  } catch { return null; }
}
export function parseDuckDuckGoHtml(html: string): SearchHit[] {
  const anchors = Array.from(html.matchAll(/<a\b[^>]*\bclass="[^"]*\bresult__a\b[^"]*"[^>]*>([\s\S]*?)<\/a>/g));
  const hits: SearchHit[] = [];
  anchors.forEach((match, i) => {
    const href = /\bhref="([^"]+)"/.exec(match[0])?.[1];
    const target = href ? unwrapDuckDuckGoLink(href) : null;
    if (!target) return;
    // The snippet lives between this result's title link and the next one.
    const chunk = html.slice((match.index ?? 0) + match[0].length, anchors[i + 1]?.index ?? html.length);
    const snippet = /<(?:a|td|div)\b[^>]*\bclass="[^"]*\bresult__snippet\b[^"]*"[^>]*>([\s\S]*?)<\/(?:a|td|div)>/.exec(chunk)?.[1] ?? "";
    const hit = httpsHit(match[1], target, snippet);
    if (hit) hits.push(hit);
  });
  return hits;
}
const duckduckgo: Provider = {
  id: "duckduckgo", label: "DuckDuckGo", keyed: false,
  enabled: () => true,
  run: async (query, fetcher) => {
    const url = new URL("https://html.duckduckgo.com/html/"); url.searchParams.set("q", query);
    const res = await fetcher(url.href, { maxBytes: 600_000, allowedHost: h => h === "html.duckduckgo.com", headers: { "User-Agent": USER_AGENT, Accept: "text/html" } });
    assertOk(res.status, "DuckDuckGo");
    const html = res.body.toString("utf8");
    const hits = parseDuckDuckGoHtml(html);
    // A 200 page with no result links is DuckDuckGo's bot check or a layout change, not "zero results".
    if (!hits.length && !/no\s+results/i.test(html)) throw new ProviderBlocked("DuckDuckGo returned no result list");
    return hits;
  },
};

// ---------------------------------------------------------------- Wikipedia (no key)
export function parseWikipediaResponse(json: unknown): SearchHit[] {
  const rows = (json as { query?: { search?: { title?: string; snippet?: string }[] } })?.query?.search;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap(r => {
    const title = r?.title ?? "";
    const hit = title ? httpsHit(title, `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`, r?.snippet ?? "") : null;
    return hit ? [hit] : [];
  });
}
const wikipedia: Provider = {
  id: "wikipedia", label: "Wikipedia", keyed: false,
  enabled: () => true,
  run: async (query, fetcher) => {
    const url = new URL("https://en.wikipedia.org/w/api.php");
    for (const [k, v] of Object.entries({ action: "query", list: "search", srsearch: query, srlimit: String(MAX_RESULTS), format: "json", utf8: "1" })) url.searchParams.set(k, v);
    const res = await fetcher(url.href, { maxBytes: 300_000, allowedHost: h => h === "en.wikipedia.org", headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
    assertOk(res.status, "Wikipedia");
    return parseWikipediaResponse(parseJson(res.body, "Wikipedia"));
  },
};

export const SEARCH_PROVIDERS: readonly Provider[] = [exa, brave, tavily, duckduckgo, wikipedia];

function dedupe(hits: SearchHit[]): SearchHit[] {
  const seen = new Set<string>();
  return hits.filter(h => { const key = h.url.replace(/#.*$/, "").replace(/\/$/, ""); if (seen.has(key)) return false; seen.add(key); return true; });
}

export async function searchWeb(query: string, deps: { fetcher: SearchFetcher; env?: SearchEnv; now?: () => number }): Promise<WebSearchResult> {
  const env = deps.env ?? { EXA_AI_API_KEY: process.env.EXA_AI_API_KEY?.trim(), EXA_API_KEY: process.env.EXA_API_KEY?.trim(), BRAVE_SEARCH_API_KEY: process.env.BRAVE_SEARCH_API_KEY?.trim(), TAVILY_API_KEY: process.env.TAVILY_API_KEY?.trim() };
  const now = deps.now ?? Date.now;
  const started = now();
  const tried: SearchAttempt[] = [];
  for (const provider of SEARCH_PROVIDERS) {
    if (!provider.enabled(env)) continue;
    if (tried.length && now() - started > TIME_BUDGET_MS) break;
    try {
      const raw = dedupe(await provider.run(query, deps.fetcher, env));
      const results = (provider.keyed ? raw : relevantSearchResults(query, raw)).slice(0, MAX_RESULTS);
      tried.push({ provider: provider.id, outcome: results.length ? "results" : "empty" });
      if (results.length) return { ok: true, provider: provider.id, provider_label: provider.label, results, tried };
    } catch (err) {
      tried.push({ provider: provider.id, outcome: err instanceof ProviderBlocked ? "blocked" : "error" });
    }
  }
  if (tried.some(t => t.outcome === "empty")) {
    return { ok: true, provider: null, results: [], tried, note: "No relevant results were found. Try different words, or ask the artist for a source URL. Do not guess." };
  }
  return { ok: false, error: "Search is unavailable right now. No results verified.", tried };
}
