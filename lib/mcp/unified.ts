/**
 * Unified MCP endpoint: one server at /mcp serving ALL tools with per-tool auth.
 *
 * - 10 public tools (lib/mcp/public.ts): anonymous, read-only, noauth.
 * - 2 verification tools (lib/mcp/verify-tools.ts): anonymous, read-only,
 *   noauth. verify_isrc_release does live public-registry lookups
 *   (MusicBrainz, Apple Music search); validate_release_pack is deterministic.
 * - 6 account tools (lib/mcp/account.ts): signed-in only, oauth2.
 * - 7 executor tools (lib/mcp/executor-tools.ts): signed-in only, oauth2.
 *   Approval-gated writes into the artist's own account (Library, catalog,
 *   EPK, approval queue) plus the royalties planning tools. Nothing sends,
 *   publishes, files or charges: outreach becomes a pending approval card.
 * - 2 render tools: same arguments and structuredContent as their data tools,
 *   plus UI _meta pointing at the widget resources. Read-only, noauth.
 *
 * Unauthenticated calls to oauth2 tools get an ERROR tool result carrying
 * _meta["mcp/www_authenticate"] so ChatGPT surfaces its OAuth linking UI
 * (metadata alone does not trigger it).
 *
 * Stateless: never issues Mcp-Session-Id; identity comes from the validated
 * bearer token on every request. The /mcp/account route (Claude/Grok/Cursor)
 * keeps its HTTP 401 gate and delegates dispatch here via dispatchUnifiedMessage.
 *
 * Widget HTML lives in ./widgets/index (WS3). It is imported dynamically so a
 * missing widget module degrades to an empty resources/list instead of taking
 * the whole endpoint down; no widget content is stubbed here.
 */
import { z } from "zod";
import {
  PROTOCOL_VERSIONS,
  PUBLIC_TOOLS,
  SERVER_VERSION,
  callPublicTool,
  getPublicPrompt,
  listPublicPrompts,
  UnknownToolError,
} from "./public";
import { ACCOUNT_TOOLS, ACCOUNT_TOOL_NAMES, ROSTER_TOOL, callAccountTool, callRosterTool, userFromBearer } from "./account";
import { rosterEnabled } from "@/lib/roster/flags";
import { UNIFIED_MCP_PATH } from "./account-path";
import { EXECUTOR_TOOLS, EXECUTOR_TOOL_NAMES, callExecutorTool } from "./executor-tools";
import { VERIFY_TOOLS, VERIFY_TOOL_NAMES, callVerifyTool } from "./verify-tools";
import {
  MCP_HEADERS,
  checkIpRateLimit,
  isAllowedOrigin,
  json,
  readJsonRpc,
  rpcError,
  type JsonRpcMessage,
} from "./transport";

export type UnifiedUser = { id: string; email?: string } | null;

/* ------------------------------- instructions ------------------------------ */

/**
 * Server instructions. The first 512 characters carry the load-bearing
 * guidance: facts-only, drafts-are-drafts, no send/money/publish without the
 * artist's explicit approval, and account tools need sign-in.
 */
export const UNIFIED_INSTRUCTIONS =
  "Facts only: use only facts the artist supplies, mark anything missing [CONFIRM], and never invent streams, shows, press, or contacts. " +
  "Drafts are drafts until the artist approves them. " +
  "Never send, publish, file, sign, or spend money without the artist's explicit approval. " +
  "Account tools (directory, contacts, catalog, deliverables, saving work) need sign-in; public tools work without it. " +
  "Public tools return checklists, outlines, live registry lookups, and instructions to draft from in the conversation; they do not save, send, publish, or run skills. " +
  "Signed-in write tools save only to the artist's own account and only after the artist asks. Outreach is queued as an approval card the artist approves in the app; no tool sends it. " +
  "Ask before adding a contact; adding a contact never emails anyone. " +
  "For full agent runs send the user to https://www.artispreneur.com/app. " +
  "Legal and tax content is general information for professional review.";

/* ------------------------------- render tools ------------------------------ */

export const RELEASE_CHECKLIST_WIDGET_URI = "ui://artispreneur/release-checklist/v1.html";
export const EPK_OUTLINE_WIDGET_URI = "ui://artispreneur/epk-outline/v1.html";
export const WIDGET_MIME_TYPE = "text/html;profile=mcp-app";
/** Default dedicated origin for hosted components when the widget registry supplies none. */
export const WIDGET_UI_DOMAIN_DEFAULT = "https://web-sandbox.oaiusercontent.com";

const RENDER_DATA_TOOL: Record<string, string> = {
  render_release_checklist: "check_release_readiness",
  render_epk_outline: "get_epk_outline",
};
const RENDER_RESOURCE_URI: Record<string, string> = {
  render_release_checklist: RELEASE_CHECKLIST_WIDGET_URI,
  render_epk_outline: EPK_OUTLINE_WIDGET_URI,
};

function requirePublicTool(name: string) {
  const tool = PUBLIC_TOOLS.find((t) => t.name === name);
  if (!tool) throw new Error(`Public tool ${name} is missing; render tools cannot be built`);
  return tool;
}

function renderTool(name: string, title: string, description: string) {
  const dataTool = requirePublicTool(RENDER_DATA_TOOL[name]);
  const noauth = [{ type: "noauth" }];
  return {
    name,
    title,
    description,
    // Same arguments and same structuredContent shape as the data tool.
    inputSchema: dataTool.inputSchema,
    outputSchema: (dataTool as { outputSchema?: unknown }).outputSchema,
    annotations: { title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    securitySchemes: noauth,
    _meta: {
      securitySchemes: noauth,
      ui: { visibility: ["model", "app"], resourceUri: RENDER_RESOURCE_URI[name] },
    },
  };
}

export const RENDER_TOOLS = [
  renderTool(
    "render_release_checklist",
    "Show release checklist",
    "Show the six-checkpoint release-readiness checklist as a visual card, using the same artist-supplied statuses as check_release_readiness. Returns the same checklist data; the card is a read-only view. Does not verify rights, contact a distributor, save data, or schedule a release.",
  ),
  renderTool(
    "render_epk_outline",
    "Show EPK outline",
    "Show the EPK outline for one audience as a visual outline, using the same structure as get_epk_outline. Returns the same outline data; the view is read-only review. Facts come only from the artist; nothing is built or saved.",
  ),
];

/** All 27 tools, in group order: 10 public, 2 verification, 6 account, 7 executor, 2 render. list_roster joins them only while the roster workspace is on. */
export const UNIFIED_TOOLS = [...PUBLIC_TOOLS, ...VERIFY_TOOLS, ...ACCOUNT_TOOLS, ...EXECUTOR_TOOLS, ...RENDER_TOOLS];
export const UNIFIED_TOOL_NAMES = UNIFIED_TOOLS.map((t) => t.name);

const PUBLIC_TOOL_NAMES = new Set(PUBLIC_TOOLS.map((t) => t.name));

/* ------------------------------ auth challenge ----------------------------- */

/**
 * Tool-level OAuth trigger (WS1 §2.5): an ERROR tool result whose _meta carries
 * a WWW-Authenticate challenge containing BOTH error and error_description.
 * Returned — never an HTTP 401 — so anonymous clients keep using public tools
 * on the same endpoint while ChatGPT surfaces the linking UI for this tool.
 */
export function authChallengeResult(origin: string) {
  const challenge =
    `Bearer error="invalid_token", ` +
    `error_description="Sign in to Artispreneur to use this account tool.", ` +
    `resource_metadata="${origin}/.well-known/oauth-protected-resource${UNIFIED_MCP_PATH}"`;
  // No structuredContent: the challenge is an error result, and its payload
  // would not conform to the called tool's outputSchema. The _meta trigger
  // below is the load-bearing part; the text channel carries the message.
  return {
    content: [{ type: "text", text: "Sign in to Artispreneur to use this account tool." }],
    isError: true,
    _meta: { "mcp/www_authenticate": challenge },
  };
}

/* --------------------------------- dispatch -------------------------------- */

export async function callUnifiedTool(user: UnifiedUser, name: string, args: unknown, origin: string) {
  const dataTool = RENDER_DATA_TOOL[name];
  if (dataTool) {
    const result = callPublicTool(dataTool, args);
    if (result.isError) return result;
    // Same structuredContent as the data tool, plus the UI association.
    // Only render tools carry _meta.ui.resourceUri.
    return { ...result, _meta: { ui: { resourceUri: RENDER_RESOURCE_URI[name] } } };
  }
  if (PUBLIC_TOOL_NAMES.has(name)) return callPublicTool(name, args);
  if (VERIFY_TOOL_NAMES.includes(name)) return callVerifyTool(name, args);
  if (name === ROSTER_TOOL.name && rosterEnabled()) {
    if (!user) return authChallengeResult(origin);
    return callRosterTool(user.id, args);
  }
  if (ACCOUNT_TOOL_NAMES.includes(name)) {
    if (!user) return authChallengeResult(origin);
    return callAccountTool(user.id, user.email, name, args);
  }
  if (EXECUTOR_TOOL_NAMES.includes(name)) {
    if (!user) return authChallengeResult(origin);
    // Loaded after auth so anonymous requests never touch the database layer.
    const { executorDeps } = await import("./executor-server");
    return callExecutorTool(user.id, name, args, await executorDeps(user.id));
  }
  throw new UnknownToolError("Unknown tool");
}

/* --------------------------- widget resources ------------------------------ */

interface WidgetEntry {
  uri: string;
  name: string;
  title: string;
  description: string;
  html: string;
  csp: Record<string, unknown>;
  domain: string;
  displayModes: string[];
}

const WIDGET_DEFS = [
  {
    uri: RELEASE_CHECKLIST_WIDGET_URI, name: "release-checklist", title: "Release checklist",
    description: "Visual release-readiness checklist for the artist's six supplied checkpoints.",
    htmlKeys: ["RELEASE_CHECKLIST_HTML", "RELEASE_CHECKLIST_WIDGET_HTML"], displayModes: ["inline"],
  },
  {
    uri: EPK_OUTLINE_WIDGET_URI, name: "epk-outline", title: "EPK outline",
    description: "Visual EPK outline for one audience, for read-only review.",
    htmlKeys: ["EPK_OUTLINE_HTML", "EPK_OUTLINE_WIDGET_HTML"], displayModes: ["inline", "fullscreen"],
  },
] as const;

const DEFAULT_CSP = { connectDomains: [], resourceDomains: [], frameDomains: [] };

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}
function asStringArray(value: unknown): string[] | null {
  return Array.isArray(value) && value.length > 0 && value.every((v) => typeof v === "string") ? [...value] : null;
}

/**
 * Widget registry contract (WS3 owns lib/mcp/widgets/index): any of
 * - WIDGET_RESOURCES / WIDGET_REGISTRY / WIDGETS: a record keyed by uri whose
 *   values are { html, csp?, domain?, displayModes? }, or an array of such
 *   objects carrying uri;
 * - named HTML constants RELEASE_CHECKLIST_HTML / EPK_OUTLINE_HTML (plus
 *   optional WIDGET_CSP / WIDGET_DOMAIN module exports).
 * Only the two known ui:// URIs are ever served. Unusable entries are skipped;
 * nothing is stubbed. Returns [] when the widget module does not exist yet.
 */
async function loadWidgetEntries(): Promise<WidgetEntry[]> {
  let mod: Record<string, unknown>;
  try {
    mod = (await import("./widgets/index")) as Record<string, unknown>;
  } catch {
    return [];
  }
  const byUri = new Map<string, Record<string, unknown>>();
  const absorb = (value: unknown) => {
    if (typeof value === "string") return;
    if (Array.isArray(value)) {
      for (const item of value) {
        const entry = asRecord(item);
        if (entry && typeof entry.uri === "string") byUri.set(entry.uri, entry);
      }
      return;
    }
    const record = asRecord(value);
    if (!record) return;
    for (const [key, entryValue] of Object.entries(record)) {
      if (typeof entryValue === "string") byUri.set(key, { uri: key, html: entryValue });
      else {
        const entry = asRecord(entryValue);
        if (entry) byUri.set(typeof entry.uri === "string" ? entry.uri : key, { ...entry, uri: typeof entry.uri === "string" ? entry.uri : key });
      }
    }
  };
  absorb(mod.WIDGET_REGISTRY);
  absorb(mod.WIDGETS);
  absorb(mod.widgets);
  absorb(mod.default);
  absorb(mod.WIDGET_RESOURCES); // WS3's registry shape; wins over looser shapes.

  const moduleCsp = asRecord(mod.WIDGET_CSP) ?? asRecord(mod.UI_CSP) ?? asRecord(mod.CSP) ?? null;
  const moduleDomain = [mod.WIDGET_DOMAIN, mod.UI_DOMAIN, mod.DOMAIN].find((v) => typeof v === "string" && v) as string | undefined ?? null;

  const entries: WidgetEntry[] = [];
  for (const def of WIDGET_DEFS) {
    const raw = byUri.get(def.uri);
    let html = raw ? (typeof raw.html === "string" ? raw.html : typeof raw.content === "string" ? raw.content : typeof raw.markup === "string" ? raw.markup : "") : "";
    if (!html) {
      for (const key of def.htmlKeys) {
        if (typeof mod[key] === "string" && (mod[key] as string).length > 0) { html = mod[key] as string; break; }
      }
    }
    if (!html) continue; // No widget content for this URI: serve nothing, stub nothing.
    entries.push({
      uri: def.uri,
      name: (typeof raw?.name === "string" && raw.name) || def.name,
      title: (typeof raw?.title === "string" && raw.title) || def.title,
      description: (typeof raw?.description === "string" && raw.description) || def.description,
      html,
      csp: asRecord(raw?.csp) ?? moduleCsp ?? { ...DEFAULT_CSP },
      domain: (typeof raw?.domain === "string" && raw.domain) || moduleDomain || WIDGET_UI_DOMAIN_DEFAULT,
      displayModes: asStringArray(raw?.displayModes) ?? asStringArray(raw?.availableDisplayModes) ?? [...def.displayModes],
    });
  }
  return entries;
}

/* --------------------------- shared JSON-RPC core -------------------------- */

export async function dispatchUnifiedMessage(
  m: JsonRpcMessage,
  ctx: { user: UnifiedUser; origin: string },
): Promise<Response> {
  if (m.id === undefined) {
    if (["notifications/initialized", "notifications/cancelled"].includes(m.method)) return new Response(null, { status: 202, headers: MCP_HEADERS });
    return rpcError(null, -32600, "Unsupported notification", 400);
  }
  if (m.method === "initialize") {
    const p = z.object({ protocolVersion: z.string(), capabilities: z.record(z.string(), z.unknown()), clientInfo: z.object({ name: z.string(), version: z.string() }).passthrough() }).passthrough().safeParse(m.params);
    if (!p.success) return rpcError(m.id, -32602, "Invalid initialization parameters");
    const protocolVersion = PROTOCOL_VERSIONS.find((v) => v === p.data.protocolVersion) ?? "2025-11-25";
    return json({ jsonrpc: "2.0", id: m.id, result: { protocolVersion, capabilities: { tools: { listChanged: false }, resources: { listChanged: false }, prompts: { listChanged: false } }, serverInfo: { name: "artispreneur", title: "Artispreneur", version: SERVER_VERSION }, instructions: UNIFIED_INSTRUCTIONS } });
  }
  if (m.method === "ping") return json({ jsonrpc: "2.0", id: m.id, result: {} });
  if (m.method === "tools/list") {
    if (m.params?.cursor !== undefined) return rpcError(m.id, -32602, "No pagination cursor supported");
    return json({ jsonrpc: "2.0", id: m.id, result: { tools: rosterEnabled() ? [...UNIFIED_TOOLS, ROSTER_TOOL] : UNIFIED_TOOLS } });
  }
  if (m.method === "tools/call") {
    const p = z.object({ name: z.string(), arguments: z.unknown().optional(), _meta: z.record(z.string(), z.unknown()).optional() }).strict().safeParse(m.params);
    if (!p.success) return rpcError(m.id, -32602, "Invalid tool call");
    try {
      return json({ jsonrpc: "2.0", id: m.id, result: await callUnifiedTool(ctx.user, p.data.name, p.data.arguments, ctx.origin) });
    } catch (e) {
      return rpcError(m.id, -32602, e instanceof UnknownToolError ? "Unknown tool: use tools/list" : "Unknown tool or invalid arguments");
    }
  }
  if (m.method === "prompts/list") {
    if (m.params?.cursor !== undefined) return rpcError(m.id, -32602, "No pagination cursor supported");
    return json({ jsonrpc: "2.0", id: m.id, result: { prompts: listPublicPrompts() } });
  }
  if (m.method === "prompts/get") {
    const p = z.object({ name: z.string().max(100), arguments: z.record(z.string(), z.string()).optional(), _meta: z.record(z.string(), z.unknown()).optional() }).strict().safeParse(m.params);
    if (!p.success) return rpcError(m.id, -32602, "Invalid prompt request");
    const prompt = getPublicPrompt(p.data.name);
    if (!prompt) return rpcError(m.id, -32602, "Prompt not found: use prompts/list");
    return json({ jsonrpc: "2.0", id: m.id, result: prompt });
  }
  if (m.method === "resources/list") {
    if (m.params?.cursor !== undefined) return rpcError(m.id, -32602, "No pagination cursor supported");
    const entries = await loadWidgetEntries();
    return json({
      jsonrpc: "2.0", id: m.id,
      result: { resources: entries.map((e) => ({ uri: e.uri, name: e.name, title: e.title, description: e.description, mimeType: WIDGET_MIME_TYPE, _meta: { ui: { csp: e.csp, domain: e.domain } } })) },
    });
  }
  if (m.method === "resources/read") {
    const p = z.object({ uri: z.string(), _meta: z.record(z.string(), z.unknown()).optional() }).strict().safeParse(m.params);
    if (!p.success) return rpcError(m.id, -32602, "Invalid resource request");
    const entries = await loadWidgetEntries();
    const entry = entries.find((e) => e.uri === p.data.uri);
    if (!entry) return rpcError(m.id, -32602, "Resource not found: use resources/list");
    return json({
      jsonrpc: "2.0", id: m.id,
      result: { contents: [{ uri: entry.uri, mimeType: WIDGET_MIME_TYPE, text: entry.html, _meta: { ui: { csp: entry.csp, domain: entry.domain }, "openai/ui": { availableDisplayModes: entry.displayModes } } }] },
    });
  }
  return rpcError(m.id, -32601, "Method not found");
}

/** Mixed-auth Streamable HTTP handler for /mcp. Stateless: no Mcp-Session-Id is ever issued. */
export async function handleUnifiedMcp(req: Request): Promise<Response> {
  if (!isAllowedOrigin(req)) return rpcError(null, -32600, "Origin not allowed", 403);
  if (!checkIpRateLimit(req)) return new Response(null, { status: 429, headers: { ...MCP_HEADERS, "Retry-After": "60" } });
  const parsed = await readJsonRpc(req);
  if (parsed instanceof Response) return parsed;
  // Anonymous requests never touch the auth layer; a presented bearer token
  // is verified on every request and a failed verification simply means
  // anonymous (account tools then return the OAuth challenge result).
  const authorization = req.headers.get("authorization");
  const user = authorization ? await userFromBearer(authorization) : null;
  return dispatchUnifiedMessage(parsed, { user, origin: new URL(req.url).origin });
}
