/**
 * Read one public web page for the agent, with a short provider chain.
 *
 *   1. Direct fetch       (free, no key)          always tried first
 *   2. Firecrawl          FIRECRAWL_API_KEY        real browser, handles blocks and JS pages
 *   3. Apify RAG browser  APIFY_TOKEN              backup real browser
 *
 * Official sites (irs.gov in particular) often refuse plain server requests or
 * render their text with JavaScript. The direct read is tried first because it
 * costs nothing; a paid provider runs only when that read fails or comes back
 * nearly empty, and only if its key is set.
 *
 * Rules this file keeps:
 *  - No mock data. If every provider fails, say so; never invent page text.
 *  - Report which provider answered (`via`) and what each attempt did.
 *  - A provider without a key is skipped with a setup hint, never an error.
 *  - Keys go in headers, never in URLs, and are never returned.
 *
 * Pure (no `server-only`, no direct network import): the caller passes the
 * SSRF-safe fetcher, so this is unit-tested offline with a fake one.
 */
import type { SearchFetcher } from "./web-search";
import { readableHtml } from "./source-artifacts";
import { setupHint } from "@/lib/automation/providers";

export type PageProvider = "direct" | "firecrawl" | "apify";

export interface PageAttempt { provider: PageProvider; outcome: "ok" | "skipped" | "failed"; detail: string }

export type PageReadResult =
  | { ok: true; url: string; text: string; via: PageProvider; attempts: PageAttempt[] }
  | { ok: false; url: string; error: string; attempts: PageAttempt[]; setup: string[] };

/** Below this much readable text a page is treated as blocked or script-rendered. */
export const MIN_READABLE_CHARS = 400;
const MAX_TEXT = 200_000;

const FIRECRAWL_URL = "https://api.firecrawl.dev/v2/scrape";
const APIFY_URL = "https://api.apify.com/v2/acts/apify~rag-web-browser/run-sync-get-dataset-items";

export interface ReadPageOptions {
  fetcher: SearchFetcher;
  env?: Record<string, string | undefined>;
  /** Restrict every provider to these hosts (e.g. official sources only). */
  allowedHost?: (hostname: string) => boolean;
  maxBytes?: number;
  /** The caller already tried a direct fetch; start at the paid providers. */
  skipDirect?: boolean;
}

function hostAllowed(url: string, allowedHost?: (h: string) => boolean): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && (!allowedHost || allowedHost(u.hostname.toLowerCase()));
  } catch {
    return false;
  }
}

async function direct(url: string, o: ReadPageOptions): Promise<string> {
  const res = await o.fetcher(url, { maxBytes: o.maxBytes ?? 1_000_000, allowedHost: o.allowedHost });
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  return readableHtml(res.body.toString("utf8"));
}

async function firecrawl(url: string, key: string, o: ReadPageOptions): Promise<string> {
  const res = await o.fetcher(FIRECRAWL_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ url, formats: ["markdown"], onlyMainContent: true }),
    maxBytes: 5_000_000,
    allowedHost: (h) => h === "api.firecrawl.dev",
  });
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  const json = JSON.parse(res.body.toString("utf8")) as { success?: boolean; data?: { markdown?: string } };
  if (!json.success || typeof json.data?.markdown !== "string") throw new Error("no markdown in response");
  return json.data.markdown;
}

async function apify(url: string, token: string, o: ReadPageOptions): Promise<string> {
  const res = await o.fetcher(APIFY_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: url, maxResults: 1, outputFormats: ["markdown"] }),
    maxBytes: 5_000_000,
    allowedHost: (h) => h === "api.apify.com",
  });
  if (res.status !== 200 && res.status !== 201) throw new Error(`HTTP ${res.status}`);
  const items = JSON.parse(res.body.toString("utf8")) as Array<{ markdown?: string; text?: string }>;
  const text = Array.isArray(items) ? items[0]?.markdown ?? items[0]?.text : undefined;
  if (typeof text !== "string") throw new Error("no page content in response");
  return text;
}

/** Read `url` through the chain. Never throws. */
export async function readPage(url: string, o: ReadPageOptions): Promise<PageReadResult> {
  const attempts: PageAttempt[] = [];
  const setup: string[] = [];
  if (!hostAllowed(url, o.allowedHost)) {
    return { ok: false, url, error: "Only public HTTPS pages on the allowed sites can be read.", attempts, setup };
  }
  const env = o.env ?? {};
  const chain: Array<{ provider: PageProvider; key: string | null; run: (key: string) => Promise<string> }> = [
    ...(o.skipDirect ? [] : [{ provider: "direct" as const, key: "none", run: () => direct(url, o) }]),
    { provider: "firecrawl", key: env.FIRECRAWL_API_KEY?.trim() || null, run: (k) => firecrawl(url, k, o) },
    { provider: "apify", key: env.APIFY_TOKEN?.trim() || null, run: (k) => apify(url, k, o) },
  ];
  for (const step of chain) {
    if (!step.key) {
      attempts.push({ provider: step.provider, outcome: "skipped", detail: "no API key set" });
      setup.push(setupHint(step.provider as "firecrawl" | "apify"));
      continue;
    }
    try {
      const text = (await step.run(step.key)).trim();
      if (text.length < MIN_READABLE_CHARS) {
        attempts.push({ provider: step.provider, outcome: "failed", detail: `only ${text.length} readable characters (blocked or script-rendered)` });
        continue;
      }
      attempts.push({ provider: step.provider, outcome: "ok", detail: `${text.length} characters` });
      return { ok: true, url, text: text.slice(0, MAX_TEXT), via: step.provider, attempts };
    } catch (err) {
      // Error text is ours (HTTP status, parse failure); provider bodies are never echoed.
      attempts.push({ provider: step.provider, outcome: "failed", detail: err instanceof Error ? err.message.slice(0, 120) : "failed" });
    }
  }
  return { ok: false, url, error: "No provider could read this page. Nothing was verified.", attempts, setup };
}
