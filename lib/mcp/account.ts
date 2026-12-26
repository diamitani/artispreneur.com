import {catalogScopeError} from "@/lib/catana/workspace-safety";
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
import { callPublicTool } from "./public";
import { readJsonRpc, MCP_HEADERS } from "./transport";

import { ACCOUNT_MCP_PATH } from "./account-path";
export { ACCOUNT_MCP_PATH };
const SITE = "https://www.artispreneur.com";

/** RFC 9728 metadata URL, sent in WWW-Authenticate so clients can find our auth server. */
export function resourceMetadataUrl(origin = SITE): string {
  return `${origin}/.well-known/oauth-protected-resource${ACCOUNT_MCP_PATH}`;
}

const read = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const oauth = [{ type: "oauth2", scopes: ["openid", "email", "profile"] }];

/** Output shape of contactFromRow (lib/contacts.ts); shared by list_contacts / add_contact. */
const contactSchema = {
  type: "object", additionalProperties: false,
  required: ["id", "name", "role", "email", "url", "stage", "notes", "nextFollowUp", "lastContactedAt", "updatedAt"],
  properties: {
    id: { type: "string" }, name: { type: "string" }, role: { type: "string", enum: [...CONTACT_ROLES] },
    email: { type: ["string", "null"] }, url: { type: ["string", "null"] },
    stage: { type: "string", enum: ["to_contact", "pitched", "replied", "won", "dead"] },
    notes: { type: ["string", "null"] }, nextFollowUp: { type: ["string", "null"] },
    lastContactedAt: { type: ["string", "null"] }, updatedAt: { type: "string" },
  },
};

export const ACCOUNT_TOOLS = [
  { name: "whoami", title: "My Artispreneur account", description: "The signed-in artist's profile: stable account id and email, plus plan and AI credit balance in the result text. Sign-in is required.", inputSchema: { type: "object", properties: {}, additionalProperties: false }, outputSchema: { type: "object", additionalProperties: false, required: ["id"], properties: { id: { type: "string" }, name: { type: "string" }, email: { type: "string" }, nickname: { type: "string" } } }, annotations: read },
  { name: "search_directory", title: "Search the music industry directory", description: "Search imported venue, press, radio, playlist curators and labels. Returns names, cities and contact fields the account can see.", inputSchema: { type: "object", additionalProperties: false, properties: {
    query: { type: "string", maxLength: 120 }, category: { type: "string", maxLength: 40, description: "e.g. venues, press, radio, playlists, blogs, podcasts" }, state: { type: "string", maxLength: 40 }, limit: { type: "integer", minimum: 1, maximum: 25 },
  } }, outputSchema: { type: "object", additionalProperties: false, required: ["total", "results"], properties: {
    total: { type: "integer", minimum: 0 },
    results: { type: "array", items: { type: "object", additionalProperties: true, required: ["id", "name", "category"], properties: {
      id: { type: "string" }, name: { type: "string" }, category: { type: "string" },
      city: { type: ["string", "null"] }, state: { type: ["string", "null"] },
      genre: { type: "array", items: { type: "string" } },
      url: { type: ["string", "null"] }, contact_email: { type: ["string", "null"] }, contact_phone: { type: ["string", "null"] },
      description: { type: ["string", "null"] }, verified: { type: "boolean" }, source: { type: ["string", "null"] },
      verification_status: { type: "string", enum: ["valid", "invalid", "unchecked", "bounced"] },
      last_verified_at: { type: ["string", "null"] }, bounce_count: { type: "integer" }, created_at: { type: "string" },
    } } },
  } }, annotations: read },
  { name: "list_contacts", title: "List my CRM contacts", description: "The artist's saved contacts with role, stage and next follow-up.", inputSchema: { type: "object", additionalProperties: false, properties: { stage: { type: "string", enum: ["to_contact", "pitched", "replied", "won", "dead"] } } }, outputSchema: { type: "object", additionalProperties: false, required: ["contacts"], properties: { contacts: { type: "array", items: contactSchema } } }, annotations: read },
  { name: "add_contact", title: "Add a CRM contact", description: "Save a contact to the artist's CRM. Ask the user before calling. Does not email anyone.", inputSchema: { type: "object", additionalProperties: false, required: ["name"], properties: {
    name: { type: "string", minLength: 1, maxLength: 120 }, role: { type: "string", enum: [...CONTACT_ROLES] }, email: { type: "string", maxLength: 200 }, url: { type: "string", maxLength: 500, description: "Website or profile link" }, notes: { type: "string", maxLength: 2000 },
  } }, outputSchema: { type: "object", additionalProperties: false, required: ["saved", "contact"], properties: { saved: { type: "boolean" }, contact: contactSchema } }, annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false } },
  { name: "list_catalog", title: "List my catalog", description: "The artist's tracks with ISRC, status, genre, key and BPM.", inputSchema: { type: "object", additionalProperties: false, properties: { title: { type: "string", maxLength: 120 } } }, outputSchema: { type: "object", additionalProperties: false, required: ["tracks"], properties: { tracks: { type: "array", items: { type: "object", additionalProperties: false, required: ["id", "title", "isrc", "status", "primary_genre", "musical_key", "bpm", "duration_seconds"], properties: {
    id: { type: "string" }, title: { type: "string" }, isrc: { type: ["string", "null"] }, status: { type: "string" },
    primary_genre: { type: ["string", "null"] }, musical_key: { type: ["string", "null"] },
    bpm: { type: ["number", "null"] }, duration_seconds: { type: ["number", "null"] },
  } } } } }, annotations: read },
  { name: "list_deliverables", title: "List my saved deliverables", description: "EPKs, bios, plans and other work saved in the artist's Vault, newest first.", inputSchema: { type: "object", additionalProperties: false, properties: { limit: { type: "integer", minimum: 1, maximum: 50 } } }, outputSchema: { type: "object", additionalProperties: false, required: ["deliverables"], properties: { deliverables: { type: "array", items: { type: "object", additionalProperties: false, required: ["id", "type", "title", "updated_at", "readiness"], properties: {
    id: { type: "string" }, type: { type: "string" }, title: { type: "string" }, updated_at: { type: "string" }, readiness: { type: ["number", "null"] },
  } } } } }, annotations: read },
].map((t) => ({ ...t, annotations: { title: t.title, ...t.annotations }, securitySchemes: oauth, _meta: t.name === "whoami" ? { securitySchemes: oauth, "openai/profile": true } : { securitySchemes: oauth } }));

export const ACCOUNT_TOOL_NAMES = ACCOUNT_TOOLS.map((t) => t.name);

/**
 * Listed only while the roster workspace is on (ROSTER_WORKSPACE_ENABLED), so
 * the published 27-tool contract does not change until Patrick opens it.
 */
export const ROSTER_TOOL = {
  name: "list_roster", title: "List my roster",
  description: "For managers and labels: the artists on the signed-in user's roster, what is incomplete and what to fix first. Only includes what each artist agreed to share. Read-only.",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  outputSchema: { type: "object", additionalProperties: true, required: ["ok"], properties: { ok: { type: "boolean" }, has_roster: { type: "boolean" } } },
  annotations: { title: "List my roster", ...read }, securitySchemes: oauth, _meta: { securitySchemes: oauth },
};
export async function callRosterTool(userId: string, args: unknown) {
  if (!z.object({}).strict().safeParse(args ?? {}).success) throw new Error("Invalid tool arguments");
  const { createServiceClient } = await import("@/lib/supabase/server");
  const { readRosterForAgent } = await import("@/lib/roster/agent");
  const roster = await readRosterForAgent(createServiceClient(), userId);
  return result(roster, !roster.ok);
}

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
    // OpenAI profile contract (sprint D4): structuredContent carries exactly
    // one profile — opaque stable id, plus email when known. The profile
    // outputSchema forbids extra fields there, so plan/credit/workspace
    // details (which Claude/Grok/Cursor clients read from the text channel)
    // go in the content text only, from the same existing queries.
    const { getTier } = await import("@/lib/entitlements");
    const { creditsEnabled, getWallet } = await import("@/lib/credits/server");
    const tier = await getTier(sb, userId);
    const wallet = creditsEnabled() ? await getWallet(userId).catch(() => null) : null;
    const profile = email ? { id: userId, email } : { id: userId };
    const detail = { email: email ?? null, plan: tierDisplayName(tier), ai_credits: wallet?.total ?? null, workspace: `${SITE}/app/home` };
    return { content: [{ type: "text", text: JSON.stringify({ ...profile, ...detail }) }], structuredContent: profile, isError: false };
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
    const scopeError=await catalogScopeError(sb,userId);
    if(scopeError)return result(scopeError,true);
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

/** Stateless JSON-only Streamable HTTP, Bearer-authenticated. The 401 gate stays: this route serves Claude/Grok/Cursor connectors. Tool dispatch is shared with the unified /mcp endpoint (lib/mcp/unified). */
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
  // Dynamic import: lib/mcp/unified statically imports this module for the
  // account tools and dispatch, so a static import back would be circular.
  const { dispatchUnifiedMessage } = await import("./unified");
  return dispatchUnifiedMessage(parsed, { user, origin });
}
