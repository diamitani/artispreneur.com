/**
 * Account MCP: the signed-in Artispreneur MCP server at /mcp/account.
 *
 * Any MCP client (Claude connectors, ChatGPT apps, Grok connectors, Cursor,
 * custom harnesses) connects with OAuth 2.1: Supabase Auth is the
 * authorization server (dynamic client registration on), our consent page is
 * /oauth/consent, and the access token is a Supabase user JWT sent as Bearer.
 * New people sign up on the same page, so every plugin install is a sign-up.
 *
 * Tools only touch the signed-in artist's own records and cost no AI. Writes
 * are limited to adding CRM contacts. Public catalog tools are included too.
 */
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { CONTACT_ROLES, ContactCreateSchema, MAX_CONTACTS_PER_USER, contactFromRow, rowFromInput } from "@/lib/contacts";
import { tierDisplayName } from "@/lib/tiers";
import { PROTOCOL_VERSIONS, PUBLIC_TOOLS, callPublicTool } from "./public";
import { readJsonRpc, rpcError, json, MCP_HEADERS } from "./transport";

import { ACCOUNT_MCP_PATH } from "./account-path";
export { ACCOUNT_MCP_PATH };
const SITE = "https://www.artispreneur.com";

/** RFC 9728 metadata URL, sent in WWW-Authenticate so clients can find our auth server. */
export function resourceMetadataUrl(origin = SITE): string {
  return `${origin}/.well-known/oauth-protected-resource${ACCOUNT_MCP_PATH}`;
}

const INSTRUCTIONS = "You are connected to the user's own Artispreneur account. Use these tools for their directory searches, CRM contacts, catalog and saved deliverables. Never invent contacts, tracks or stats. Ask before adding contacts. Public catalog tools return instructions only. For full agent runs (EPKs, release plans) send the user to https://www.artispreneur.com/app.";

const read = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const oauth = [{ type: "oauth2", scopes: ["openid", "email", "profile"] }];

export const ACCOUNT_TOOLS = [
  { name: "whoami", title: "My Artispreneur account", description: "The signed-in artist's email, plan and AI credit balance.", inputSchema: { type: "object", properties: {}, additionalProperties: false }, annotations: read },
  { name: "search_directory", title: "Search the music industry directory", description: "Search verified venues, press, radio, playlist curators and labels. Returns names, cities and contact fields the account can see.", inputSchema: { type: "object", additionalProperties: false, properties: {
    query: { type: "string", maxLength: 120 }, category: { type: "string", maxLength: 40, description: "e.g. venues, press, radio, playlists, blogs, podcasts" }, state: { type: "string", maxLength: 40 }, limit: { type: "integer", minimum: 1, maximum: 25 },
  } }, annotations: read },
  { name: "list_contacts", title: "List my CRM contacts", description: "The artist's saved contacts with role, stage and next follow-up.", inputSchema: { type: "object", additionalProperties: false, properties: { stage: { type: "string", enum: ["to_contact", "pitched", "replied", "won", "dead"] } } }, annotations: read },
  { name: "add_contact", title: "Add a CRM contact", description: "Save a contact to the artist's CRM. Ask the user before calling. Does not email anyone.", inputSchema: { type: "object", additionalProperties: false, required: ["name"], properties: {
    name: { type: "string", minLength: 1, maxLength: 120 }, role: { type: "string", enum: [...CONTACT_ROLES] }, email: { type: "string", maxLength: 200 }, url: { type: "string", maxLength: 500, description: "Website or profile link" }, notes: { type: "string", maxLength: 2000 },
  } }, annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false } },
  { name: "list_catalog", title: "List my catalog", description: "The artist's tracks with ISRC, status, genre, key and BPM.", inputSchema: { type: "object", additionalProperties: false, properties: { title: { type: "string", maxLength: 120 } } }, annotations: read },
  { name: "list_deliverables", title: "List my saved deliverables", description: "EPKs, bios, plans and other work saved in the artist's Vault, newest first.", inputSchema: { type: "object", additionalProperties: false, properties: { limit: { type: "integer", minimum: 1, maximum: 50 } } }, annotations: read },
].map((t) => ({ ...t, annotations: { title: t.title, ...t.annotations }, securitySchemes: oauth, _meta: { securitySchemes: oauth } }));

export const ACCOUNT_TOOL_NAMES = ACCOUNT_TOOLS.map((t) => t.name);

const argSchemas = {
  whoami: z.object({}).strict(),
  search_directory: z.object({ query: z.string().max(120).optional(), category: z.string().max(40).optional(), state: z.string().max(40).optional(), limit: z.number().int().min(1).max(25).optional() }).strict(),
  list_contacts: z.object({ stage: z.enum(["to_contact", "pitched", "replied", "won", "dead"]).optional() }).strict(),
  add_contact: z.object({ name: z.string(), role: z.string().optional(), email: z.string().optional(), url: z.string().optional(), notes: z.string().optional() }).strict(),
  list_catalog: z.object({ title: z.string().max(120).optional() }).strict(),
  list_deliverables: z.object({ limit: z.number().int().min(1).max(50).optional() }).strict(),
};

function result(value: Record<string, unknown>, isError = false) {
  return { content: [{ type: "text", text: JSON.stringify(value) }], structuredContent: value, isError };
}

/** Verify a Supabase access token (from the OAuth flow) and return the user. */
export async function userFromBearer(authorization: string | null): Promise<{ id: string; email?: string } | null> {
  const token = /^Bearer\s+(\S+)$/i.exec(authorization ?? "")?.[1];
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  const anon = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!token || !url || !anon) return null;
  try {
    const { data, error } = await createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } }).auth.getUser(token);
    return error || !data.user ? null : { id: data.user.id, email: data.user.email ?? undefined };
  } catch {
    return null;
  }
}

export async function callAccountTool(userId: string, email: string | undefined, name: string, args: unknown) {
  if (!Object.prototype.hasOwnProperty.call(argSchemas, name)) return callPublicTool(name, args);
  const parsed = argSchemas[name as keyof typeof argSchemas].safeParse(args ?? {});
  if (!parsed.success) throw new Error("Invalid tool arguments");
  // Loaded after auth so anonymous requests never touch the database layer.
  const { createServiceClient } = await import("@/lib/supabase/server");
  const sb = createServiceClient();

  if (name === "whoami") {
    const { getTier } = await import("@/lib/entitlements");
    const { creditsEnabled, getWallet } = await import("@/lib/credits/server");
    const tier = await getTier(sb, userId);
    const wallet = creditsEnabled() ? await getWallet(userId).catch(() => null) : null;
    return result({ email: email ?? null, plan: tierDisplayName(tier), ai_credits: wallet?.total ?? null, workspace: `${SITE}/app/home` });
  }
  if (name === "search_directory") {
    const a = parsed.data as z.infer<typeof argSchemas.search_directory>;
    const { searchDirectory } = await import("@/lib/directory");
    const page = await searchDirectory(sb, { q: a.query, category: a.category, state: a.state, limit: a.limit ?? 10 }, { authed: true });
    return result({ total: page.total, results: page.results });
  }
  if (name === "list_contacts") {
    const a = parsed.data as z.infer<typeof argSchemas.list_contacts>;
    let q = sb.from("artist_contacts").select("*").eq("user_id", userId).order("updated_at", { ascending: false }).limit(100);
    if (a.stage) q = q.eq("stage", a.stage);
    const { data, error } = await q;
    if (error) return result({ error: "Contacts are unavailable right now." }, true);
    return result({ contacts: (data ?? []).map(contactFromRow) });
  }
  if (name === "add_contact") {
    const input = ContactCreateSchema.safeParse(parsed.data);
    if (!input.success) return result({ error: input.error.issues[0]?.message ?? "Contact is invalid." }, true);
    const { count } = await sb.from("artist_contacts").select("id", { count: "exact", head: true }).eq("user_id", userId);
    if ((count ?? 0) >= MAX_CONTACTS_PER_USER) return result({ error: `The CRM holds up to ${MAX_CONTACTS_PER_USER} contacts.` }, true);
    const { data, error } = await sb.from("artist_contacts").insert({ ...rowFromInput(input.data), user_id: userId }).select("*").single();
    if (error || !data) return result({ error: "Could not save the contact." }, true);
    return result({ saved: true, contact: contactFromRow(data) });
  }
  if (name === "list_catalog") {
    const a = parsed.data as z.infer<typeof argSchemas.list_catalog>;
    let q = sb.from("catalog_tracks").select("id,title,isrc,status,primary_genre,musical_key,bpm,duration_seconds").eq("user_id", userId).order("created_at", { ascending: false }).limit(100);
    if (a.title) q = q.ilike("title", `%${a.title.replace(/[%_]/g, "")}%`);
    const { data, error } = await q;
    if (error) return result({ error: "Catalog is unavailable right now." }, true);
    return result({ tracks: data ?? [] });
  }
  const a = parsed.data as z.infer<typeof argSchemas.list_deliverables>;
  const { listLibrary } = await import("@/lib/library/server");
  const items = await listLibrary(sb, userId, a.limit ?? 20);
  return result({ deliverables: items.map((i) => ({ id: i.id, type: i.typeLabel, title: i.title, updated_at: i.updatedAt, readiness: i.readiness ?? null })) });
}

/** Stateless JSON-only Streamable HTTP, Bearer-authenticated. */
export async function handleAccountMcp(req: Request): Promise<Response> {
  const origin = new URL(req.url).origin;
  const user = await userFromBearer(req.headers.get("authorization"));
  if (!user) {
    return new Response(JSON.stringify({ error: "Sign in to Artispreneur to use your account tools." }), {
      status: 401,
      headers: {
        ...MCP_HEADERS, "Content-Type": "application/json",
        "WWW-Authenticate": `Bearer resource_metadata="${resourceMetadataUrl(origin)}"`,
      },
    });
  }
  const { checkEndpointRateLimit } = await import("@/lib/rate-limit");
  const rate = await checkEndpointRateLimit(user.id, "mcp-account");
  if (!rate.allowed) return new Response(null, { status: 429, headers: { ...MCP_HEADERS, "Retry-After": String(rate.retryAfterSeconds) } });

  const parsed = await readJsonRpc(req);
  if (parsed instanceof Response) return parsed;
  const m = parsed;
  if (m.id === undefined) {
    if (["notifications/initialized", "notifications/cancelled"].includes(m.method)) return new Response(null, { status: 202, headers: MCP_HEADERS });
    return rpcError(null, -32600, "Unsupported notification", 400);
  }
  if (m.method === "initialize") {
    const requested = typeof m.params?.protocolVersion === "string" ? m.params.protocolVersion : "";
    const protocolVersion = PROTOCOL_VERSIONS.find((v) => v === requested) ?? "2025-11-25";
    return json({ jsonrpc: "2.0", id: m.id, result: { protocolVersion, capabilities: { tools: { listChanged: false } }, serverInfo: { name: "artispreneur", version: "1.0.0" }, instructions: INSTRUCTIONS } });
  }
  if (m.method === "ping") return json({ jsonrpc: "2.0", id: m.id, result: {} });
  if (m.method === "tools/list") return json({ jsonrpc: "2.0", id: m.id, result: { tools: [...ACCOUNT_TOOLS, ...PUBLIC_TOOLS] } });
  if (m.method === "tools/call") {
    const p = z.object({ name: z.string(), arguments: z.unknown().optional(), _meta: z.record(z.string(), z.unknown()).optional() }).strict().safeParse(m.params);
    if (!p.success) return rpcError(m.id, -32602, "Invalid tool call");
    try {
      return json({ jsonrpc: "2.0", id: m.id, result: await callAccountTool(user.id, user.email, p.data.name, p.data.arguments) });
    } catch {
      return rpcError(m.id, -32602, "Unknown tool or invalid arguments");
    }
  }
  return rpcError(m.id, -32601, "Method not found");
}
