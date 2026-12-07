/**
 * Artispreneur Router catalog (Phase B v1, pure, no I/O).
 *
 * The public list of what the router can route: models, pools, and tools.
 * Every model id here is DERIVED from lib/model-router.ts constants (plus
 * the paid gateway default from lib/agent/model.ts) so this catalog can
 * never drift into invented models or prices. Tool names mirror the two
 * existing MCP surfaces (lib/mcp/public.ts and lib/mcp/registry.ts); the
 * router tests assert they stay in sync. Adapters translate, the core
 * decides: nothing in this file implements a tool.
 */
import {
  GEMINI_FREE_MODELS,
  OPENROUTER_FREE_MODELS,
  openRouterFreeModelFor,
} from "./model-router";
import { DEFAULT_AGENT_MODEL } from "./agent/model";
import { FREE_DAILY_MESSAGES } from "./agent/usage";

/** The live public MCP server (app/mcp/route.ts, lib/mcp/public.ts). */
export const PUBLIC_MCP_URL = "https://www.artispreneur.com/mcp";
/** The account MCP gateway manifest + tool endpoint (app/api/mcp/route.ts). */
export const ACCOUNT_MCP_URL = "https://www.artispreneur.com/api/mcp";
/** This router's OpenAI-compatible base path. */
export const ROUTER_BASE_PATH = "/api/router/v1";

export type RouterPoolId = "byok" | "free-pool" | "paid-gateway";
export type RouterAccess = "all tiers" | "free" | "paid tiers only" | "signed in";

export interface RouterModelEntry {
  /** The id a client sends in the `model` field. */
  id: string;
  pool: RouterPoolId | "auto";
  access: RouterAccess;
  note: string;
}

export interface RouterToolEntry {
  name: string;
  surface: "public MCP" | "account MCP" | "router";
  access: RouterAccess;
  note: string;
}

function buildModels(): RouterModelEntry[] {
  const models: RouterModelEntry[] = [
    {
      id: "auto",
      pool: "auto",
      access: "all tiers",
      note: "Recommended. Your own key first, then the free pool. Paid models are never picked automatically.",
    },
  ];
  for (const id of GEMINI_FREE_MODELS) {
    models.push({
      id: `google/${id}`,
      pool: "free-pool",
      access: "free",
      note: "Google Gemini free tier, served from the Artispreneur free pool when a pool key is configured.",
    });
  }
  for (const id of OPENROUTER_FREE_MODELS) {
    models.push({
      id,
      pool: "free-pool",
      access: "free",
      note: `OpenRouter free model. Auto routing picks it for the ${bandForFreeModel(id)} band.`,
    });
  }
  models.push({
    id: DEFAULT_AGENT_MODEL,
    pool: "paid-gateway",
    access: "paid tiers only",
    note: "The paid gateway default (AI_MODEL can change it server side). Free plans are rejected if they request it.",
  });
  return models;
}

function bandForFreeModel(id: string): string {
  for (const band of ["simple", "standard", "complex"] as const) {
    if (openRouterFreeModelFor(band) === id) return band;
  }
  return "free pool";
}

/** Names must match lib/mcp/public.ts PUBLIC_TOOLS (asserted in tests). */
export const ROUTER_PUBLIC_MCP_TOOLS: RouterToolEntry[] = [
  { name: "get_pricing", surface: "public MCP", access: "free", note: "Current plans: Free, All-Access $9.99/month, Pro $200/month." },
  { name: "check_release_readiness", surface: "public MCP", access: "free", note: "Score six self reported release checkpoints and get the next action for each." },
  { name: "list_desks", surface: "public MCP", access: "free", note: "List the seven agents on the artist's AI team (internal ids main…outreach) and their starter prompts." },
  { name: "list_skills", surface: "public MCP", access: "free", note: "List the allowlisted public artist skills, optionally by desk." },
  { name: "get_skill", surface: "public MCP", access: "free", note: "Read one public skill guide. Instructions only, nothing executes." },
  { name: "get_desk_prompt", surface: "public MCP", access: "free", note: "Read one agent's starter prompt by index." },
  { name: "plan_release", surface: "public MCP", access: "free", note: "Dated release checklist counted back from a release date." },
  { name: "find_skills", surface: "public MCP", access: "free", note: "Find public skills for a plain-language need." },
  { name: "get_epk_outline", surface: "public MCP", access: "free", note: "EPK section outline for one audience." },
  { name: "royalty_projection_calculator", surface: "public MCP", access: "free", note: "Project royalties from supplied uses, rates and ownership." },
];

/** Names must match lib/mcp/registry.ts ARTISPRENEUR_MCP_TOOLS (asserted in tests). */
export const ROUTER_ACCOUNT_MCP_TOOLS: RouterToolEntry[] = [
  { name: "search_directory", surface: "account MCP", access: "all tiers", note: "Search the industry directory. Full results need a signed in account." },
  { name: "lookup_music_catalog", surface: "account MCP", access: "signed in", note: "Look up your own catalog tracks and ISRC codes." },
  { name: "create_contract_document", surface: "account MCP", access: "all tiers", note: "Build a contract document from a template and your variables." },
];

export interface RouterCatalog {
  models: RouterModelEntry[];
  tools: RouterToolEntry[];
  freeDailyMessages: number;
  mcpUrl: string;
  accountMcpUrl: string;
  routerBasePath: string;
}

export function getRouterCatalog(): RouterCatalog {
  return {
    models: buildModels(),
    tools: [
      {
        name: "chat.completions",
        surface: "router",
        access: "all tiers",
        note: `OpenAI compatible chat behind one key. Free plans include ${FREE_DAILY_MESSAGES} messages a day on free models.`,
      },
      ...ROUTER_PUBLIC_MCP_TOOLS,
      ...ROUTER_ACCOUNT_MCP_TOOLS,
    ],
    freeDailyMessages: FREE_DAILY_MESSAGES,
    mcpUrl: PUBLIC_MCP_URL,
    accountMcpUrl: ACCOUNT_MCP_URL,
    routerBasePath: ROUTER_BASE_PATH,
  };
}
