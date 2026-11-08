/**
 * LangChain tools for the Artie master agent and its sub-agents.
 * Built with @langchain/core/tools and strict Zod input schemas.
 *
 * Product rule #1 (AGENTS.md): no mock data, ever. Every tool here either
 * returns real data from a real backend, does real computation on the
 * caller's own input, or returns an honest `not_available` result that says
 * what it could not do. No tool returns sample names, numbers, or
 * "executed" states it did not actually reach.
 */
import { tool } from "@langchain/core/tools";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { searchDirectory } from "@/lib/directory";

/** Shape of every result from a tool that has no working backend. */
export interface NotAvailableResult {
  status: "not_available";
  tool: string;
  reason: string;
  guidance: string;
}

const NO_INVENTION =
  "Tell the artist this step could not run. Do not invent names, numbers, links, or results to fill the gap.";

function notAvailable(tool: string, reason: string, extra: Record<string, unknown> = {}): string {
  const result: NotAvailableResult & Record<string, unknown> = {
    status: "not_available",
    tool,
    reason,
    guidance: NO_INVENTION,
    ...extra,
  };
  return JSON.stringify(result);
}

/* ------------------------------------------------------------------ */
/* Tool 1: Directory search — real Supabase query via lib/directory.ts */
/* ------------------------------------------------------------------ */

/**
 * Agent-facing category choices mapped to the directory's real category
 * labels (see lib/directory-stats.ts). `undefined` means "search every
 * category". The directory has no single "press" category, so press
 * searches run across all categories and rely on the query text.
 */
const DIRECTORY_CATEGORY_MAP: Record<string, string | undefined> = {
  venue: "Venues",
  curator: "Playlists",
  radio: "Radio",
  studio: "Studios",
  press: undefined,
  all: undefined,
};

/**
 * Default client: service-role Supabase client from env, or null when the
 * server is not configured. Built here (not via lib/supabase/server) because
 * that module is `server-only` and reads request cookies, and these tools
 * run outside a request. It only ever reads the public view (see below).
 */
export function defaultDirectoryClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url.replace(/\/$/, ""), key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function compactListing(r: Record<string, unknown>): Record<string, unknown> {
  const desc =
    typeof r.description === "string" && r.description.length > 180
      ? r.description.slice(0, 180).trimEnd() + "…"
      : (r.description ?? null);
  return {
    name: r.name,
    category: r.category,
    location: [r.city, r.state].filter(Boolean).join(", ") || null,
    url: r.url ?? null,
    description: desc,
    verified: r.verified ?? false,
  };
}

/**
 * Build the directory search tool around a client factory. Tests inject a
 * fake client; production uses `defaultDirectoryClient`.
 *
 * Always searches the PUBLIC tier (`authed: false` → directory_listings_public,
 * which has no contact email/phone). These tools carry no signed-in user, so
 * there is no way to check the All-Access entitlement: entitlements fail
 * closed. The chat route's own tool (app/api/chat/tools.ts) handles the
 * contacts tier with real auth.
 */
export function createDirectorySearchTool(getClient: () => SupabaseClient | null = defaultDirectoryClient) {
  return tool(
    async ({ query, state, category, limit }) => {
      const sb = getClient();
      if (!sb) {
        return notAvailable(
          "directory_search",
          "The directory database is not configured on this server (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing).",
        );
      }
      const max = Math.min(Math.max(Math.floor(limit ?? 5) || 5, 1), 10);
      const dbCategory = category ? DIRECTORY_CATEGORY_MAP[category] : undefined;
      try {
        const page = await searchDirectory(
          sb,
          { q: query, state: state?.trim().toUpperCase() || undefined, category: dbCategory, limit: max },
          { authed: false },
        );
        const results = page.results
          .slice(0, max)
          .map((r) => compactListing(r as unknown as Record<string, unknown>));
        return JSON.stringify({
          status: results.length ? "success" : "no_matches",
          query,
          filter: { state: state ?? null, category: dbCategory ?? null },
          totalMatches: page.total,
          results,
          tier: "public",
          note: "Public browse tier: contact email and phone are withheld. Artists with All-Access see contacts in the app directory.",
          guidance:
            "Present only these listings, as returned. If there are no matches, say so. Never add venues, curators, or contact details that are not in the results.",
        });
      } catch (err) {
        return notAvailable(
          "directory_search",
          `The directory query failed: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    },
    {
      name: "directory_search",
      description:
        "Search the Artispreneur industry directory (live database): venues, playlist curators, press outlets, radio stations, studios. Returns real listings only, public tier (no contact email/phone).",
      schema: z.object({
        query: z.string().min(1).max(120).describe("Search keywords, e.g. 'R&B', 'Chicago', 'indie playlist'"),
        state: z.string().optional().describe("Two-letter US state code to filter by, e.g. 'IL', 'GA'"),
        category: z.enum(["venue", "curator", "press", "radio", "studio", "all"]).optional(),
        limit: z.number().int().min(1).max(10).optional().default(5),
      }),
    },
  );
}

export const directorySearchTool = createDirectorySearchTool();

/* ------------------------------------------------------------------ */
/* Tool 2: Create document — no storage backend wired to this tool     */
/* ------------------------------------------------------------------ */

/**
 * There is no document store or download route behind this tool, so it
 * does not pretend to save anything or hand back a link. It confirms the
 * draft it received and says it was not stored. The draft stays a draft
 * until the artist reviews it (rule #4).
 */
export const createDocumentTool = tool(
  async ({ title, type, content }) => {
    return notAvailable(
      "create_document",
      "Document storage is not connected to this tool. The draft was NOT saved and there is no download link.",
      {
        saved: false,
        title,
        type,
        lengthCharacters: content.length,
        nextAction:
          "Show the full draft to the artist in chat for review. It is a draft until the artist approves it.",
      },
    );
  },
  {
    name: "create_document",
    description:
      "Hands a finished draft (EPK, bio, press release, split sheet, rollout plan) back for artist review. NOTE: storage is not connected; nothing is saved and no download link is produced.",
    schema: z.object({
      title: z.string().describe("Document title"),
      type: z.enum(["epk", "bio", "rollout_plan", "split_sheet", "contract", "press_release", "checklist"]),
      content: z.string().describe("Complete formatted Markdown content of the draft."),
      metadata: z.record(z.string(), z.any()).optional().describe("Associated metadata (artist name, genre, version)."),
    }),
  },
);

/* ------------------------------------------------------------------ */
/* Tool 3: Split sheet calculator — real math on the caller's input    */
/* ------------------------------------------------------------------ */

export const splitSheetCalculatorTool = tool(
  async ({ collaborators, totalPercentage = 100 }) => {
    const sum = collaborators.reduce((acc, c) => acc + c.percentage, 0);
    const isBalanced = Math.abs(sum - totalPercentage) < 0.01;

    return JSON.stringify({
      status: isBalanced ? "valid" : "unbalanced",
      sumPercentage: sum,
      collaborators,
      error: isBalanced ? null : `Total percentage is ${sum}%, but must equal ${totalPercentage}%. Adjust shares.`,
      disclaimer: "General educational information only, not formal legal advice. Review with a music attorney.",
    });
  },
  {
    name: "split_sheet_calculator",
    description: "Calculates and validates publishing and master ownership splits across collaborators.",
    schema: z.object({
      collaborators: z.array(
        z.object({
          name: z.string(),
          role: z.string(),
          percentage: z.number(),
          proAffiliation: z.string().optional(),
        }),
      ),
      totalPercentage: z.number().optional().default(100),
    }),
  },
);

/* ------------------------------------------------------------------ */
/* Tools 4–9: no backend wired — honest not_available results          */
/* ------------------------------------------------------------------ */

/**
 * The artist's catalogue is private, per-user data. These tools carry no
 * signed-in artist, so they cannot read it safely. Ask the artist instead.
 */
export const catalogLookupTool = tool(
  async () =>
    notAvailable(
      "catalog_lookup",
      "This tool has no signed-in artist, so it cannot read a private catalogue. Ask the artist for the track title, ISRC, and metadata, or point them to their Catalogue page.",
    ),
  {
    name: "catalog_lookup",
    description:
      "Catalogue lookup. NOTE: not connected in this agent runtime; it returns not_available. Ask the artist for track details instead.",
    schema: z.object({
      artistId: z.string().optional(),
      isrc: z.string().optional(),
      title: z.string().optional(),
    }),
  },
);

export const delegateSubAgentTool = tool(
  async ({ subAgentId }) =>
    notAvailable(
      "delegate_sub_agent",
      `Delegation is not executed by this tool. No specialist ran, and ${subAgentId} produced no output.`,
      { requestedSubAgent: subAgentId, delegated: false },
    ),
  {
    name: "delegate_sub_agent",
    description:
      "Requests a hand-off to a specialist sub-agent. NOTE: execution is not wired; it returns not_available and nothing runs.",
    schema: z.object({
      subAgentId: z.enum([
        "epk-builder",
        "pr-manager",
        "booking-manager",
        "distribution-manager",
        "finance-manager",
        "contracts-agent",
        "legal-business-setup-agent",
        "brand-strategist",
        "content-producer",
        "outreach-manager",
        "career-strategist",
      ]),
      task: z.string().describe("Specific vertical task for the specialist."),
      context: z.record(z.string(), z.any()).optional().describe("Durable artist context and parameters."),
    }),
  },
);

export const composioIntegrationTool = tool(
  async ({ integration, action }) =>
    notAvailable(
      "composio_integration",
      `No Composio connection is configured, so ${integration}:${action} was not executed.`,
      { integration, action, executed: false },
    ),
  {
    name: "composio_integration",
    description:
      "Third-party integrations (Spotify, YouTube, Instagram, TikTok, Canva, Drive, ...). NOTE: not connected; returns not_available and executes nothing.",
    schema: z.object({
      integration: z.enum(["composio", "canva", "spotify", "youtube", "soundcloud", "instagram", "tiktok", "x", "apple_music", "pandora", "dsp", "drive"]),
      action: z.string().describe("The action to execute"),
      parameters: z.record(z.string(), z.any()).optional().describe("Parameters for the action"),
    }),
  },
);

export const firecrawlScrapeTool = tool(
  async ({ url }) =>
    notAvailable("firecrawl_scrape", "No Firecrawl client is configured, so the page was not fetched.", {
      url,
      fetched: false,
    }),
  {
    name: "firecrawl_scrape",
    description: "Web page scraping. NOTE: not connected; returns not_available and fetches nothing.",
    schema: z.object({
      url: z.string().describe("URL to scrape"),
      selector: z.string().optional().describe("CSS selector for specific content"),
      extract: z.enum(["metadata", "content", "links"]).optional().describe("What to extract from the page"),
    }),
  },
);

export const seleniumBrowserTool = tool(
  async ({ command }) =>
    notAvailable("selenium_browser", `No browser automation runtime is configured, so '${command}' did not run.`, {
      command,
      executed: false,
    }),
  {
    name: "selenium_browser",
    description: "Headless browser automation. NOTE: not connected; returns not_available and runs nothing.",
    schema: z.object({
      command: z.enum(["open", "click", "type", "extract", "close"]),
      url: z.string().optional().describe("URL to navigate to"),
      script: z.string().optional().describe("JavaScript to execute in browser"),
      waitFor: z.string().optional().describe("Selector or timeout to wait for"),
    }),
  },
);

export const canvaDesignTool = tool(
  async ({ template }) =>
    notAvailable("canva_design", `No Canva connection is configured, so no '${template}' design was created.`, {
      template,
      created: false,
    }),
  {
    name: "canva_design",
    description: "Canva design generation. NOTE: not connected; returns not_available and creates nothing.",
    schema: z.object({
      template: z.enum(["epk_one_sheet", "epk_booking", "epk_media", "epk_brand", "general_epk"]),
      dimensions: z.object({ width: z.number(), height: z.number() }).optional(),
      colors: z.record(z.string(), z.string()).optional(),
      textElements: z.array(z.object({ text: z.string(), position: z.string(), style: z.string() })).optional(),
    }),
  },
);

export const ALL_LANGCHAIN_TOOLS = [
  directorySearchTool,
  createDocumentTool,
  splitSheetCalculatorTool,
  catalogLookupTool,
  delegateSubAgentTool,
  composioIntegrationTool,
  firecrawlScrapeTool,
  seleniumBrowserTool,
  canvaDesignTool,
];
