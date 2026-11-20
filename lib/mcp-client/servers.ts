/**
 * Per-user MCP servers ("Add your tools"). Server-only; service role,
 * always scoped by the signed-in user's id. Tokens are sealed with
 * lib/secure/crypto (AAD = user + server id + "mcp_token") and never
 * returned to the browser.
 */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isPrivateOrReservedHost, validateByokBaseUrl } from "@/lib/byok-url";
import { openSecret, sealSecret, sensitiveEncryptionConfigured } from "@/lib/secure/crypto";
import { friendlyMcpError, listTools, openSession, type McpToolInfo } from "./client";

export const MAX_SERVERS_PER_USER = 10;
const TOKEN_KIND = "mcp_token";

export interface McpServerView {
  id: string;
  name: string;
  url: string;
  hasToken: boolean;
  status: "pending" | "connected" | "error";
  serverName: string | null;
  toolCount: number;
  readOnlyToolCount: number;
  lastError: string | null;
  lastCheckedAt: string | null;
}

interface Row {
  id: string;
  user_id: string;
  name: string;
  url: string;
  auth_envelope: string | null;
  status: McpServerView["status"];
  server_name: string | null;
  tool_count: number;
  read_only_tool_count: number;
  last_error: string | null;
  last_checked_at: string | null;
}

const COLS = "id,user_id,name,url,auth_envelope,status,server_name,tool_count,read_only_tool_count,last_error,last_checked_at";

export function toView(r: Row): McpServerView {
  return {
    id: r.id,
    name: r.name,
    url: r.url,
    hasToken: Boolean(r.auth_envelope),
    status: r.status,
    serverName: r.server_name,
    toolCount: r.tool_count,
    readOnlyToolCount: r.read_only_tool_count,
    lastError: r.last_error,
    lastCheckedAt: r.last_checked_at,
  };
}

/** SSRF policy for MCP URLs: https, public host, no credentials in the URL. */
export async function validateMcpUrl(raw: unknown): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const v = validateByokBaseUrl(raw, "mcp");
  if (!v.ok) return { ok: false, error: "Use a public https:// MCP server address." };
  const host = new URL(v.url).hostname;
  try {
    const { lookup } = await import("node:dns/promises");
    const records = await lookup(host, { all: true, verbatim: true });
    if (records.some((r) => isPrivateOrReservedHost(r.address))) return { ok: false, error: "Use a public https:// MCP server address." };
  } catch {
    /* unresolvable names fail at connect time */
  }
  return { ok: true, url: v.url };
}

export function isReadOnly(t: McpToolInfo): boolean {
  return t.annotations?.readOnlyHint === true && t.annotations?.destructiveHint !== true;
}

export async function listServers(db: SupabaseClient, userId: string): Promise<McpServerView[]> {
  const { data } = await db.from("user_mcp_servers").select(COLS).eq("user_id", userId).order("created_at");
  return ((data ?? []) as Row[]).map(toView);
}

async function getRow(db: SupabaseClient, userId: string, id: string): Promise<Row | null> {
  const { data } = await db.from("user_mcp_servers").select(COLS).eq("user_id", userId).eq("id", id).maybeSingle();
  return (data as Row | null) ?? null;
}

export function tokenFor(row: Pick<Row, "auth_envelope" | "user_id" | "id">): string | null {
  if (!row.auth_envelope) return null;
  return openSecret(row.auth_envelope, { userId: row.user_id, token: row.id, kind: TOKEN_KIND });
}

/** Connect (initialize + tools/list) and record the result on the row. */
export async function probeServer(db: SupabaseClient, row: Row): Promise<McpServerView> {
  const patch: Partial<Row> & { last_checked_at: string } = { last_checked_at: new Date().toISOString() } as any;
  try {
    const session = await openSession(row.url, tokenFor(row));
    const tools = await listTools(session);
    Object.assign(patch, {
      status: "connected",
      server_name: session.serverName,
      tool_count: tools.length,
      read_only_tool_count: tools.filter(isReadOnly).length,
      last_error: null,
    });
  } catch (err) {
    Object.assign(patch, { status: "error", last_error: friendlyMcpError(err) });
  }
  await db.from("user_mcp_servers").update(patch).eq("id", row.id).eq("user_id", row.user_id);
  return toView({ ...row, ...patch } as Row);
}

export async function addServer(
  db: SupabaseClient,
  userId: string,
  input: { name: string; url: string; token?: string | null },
): Promise<{ ok: true; server: McpServerView } | { ok: false; status: number; error: string }> {
  const name = String(input.name ?? "").trim().slice(0, 60);
  if (!name) return { ok: false, status: 400, error: "Give the server a name." };
  const url = await validateMcpUrl(input.url);
  if (!url.ok) return { ok: false, status: 400, error: url.error };
  const token = typeof input.token === "string" && input.token.trim() ? input.token.trim() : null;
  if (token && token.length > 4000) return { ok: false, status: 400, error: "That token is too long." };
  if (token && !sensitiveEncryptionConfigured()) {
    return { ok: false, status: 503, error: "Token storage isn't set up yet (SENSITIVE_DATA_KEY)." };
  }
  const { count } = await db.from("user_mcp_servers").select("id", { count: "exact", head: true }).eq("user_id", userId);
  if ((count ?? 0) >= MAX_SERVERS_PER_USER) return { ok: false, status: 400, error: `You can add up to ${MAX_SERVERS_PER_USER} servers.` };

  const { data, error } = await db
    .from("user_mcp_servers")
    .insert({ user_id: userId, name, url: url.url, status: "pending" })
    .select(COLS)
    .single();
  if (error || !data) {
    return { ok: false, status: error?.code === "23505" ? 409 : 500, error: error?.code === "23505" ? "That server is already added." : "Couldn't save the server." };
  }
  let row = data as Row;
  if (token) {
    const auth_envelope = sealSecret(token, { userId, token: row.id, kind: TOKEN_KIND });
    await db.from("user_mcp_servers").update({ auth_envelope }).eq("id", row.id).eq("user_id", userId);
    row = { ...row, auth_envelope };
  }
  return { ok: true, server: await probeServer(db, row) };
}

export async function refreshServer(db: SupabaseClient, userId: string, id: string): Promise<McpServerView | null> {
  const row = await getRow(db, userId, id);
  return row ? probeServer(db, row) : null;
}

export async function removeServer(db: SupabaseClient, userId: string, id: string): Promise<boolean> {
  const { data } = await db.from("user_mcp_servers").delete().eq("user_id", userId).eq("id", id).select("id");
  return (data ?? []).length > 0;
}

/** Connected rows with tokens, for the chat tool bridge. */
export async function connectedRows(db: SupabaseClient, userId: string): Promise<Row[]> {
  const { data } = await db.from("user_mcp_servers").select(COLS).eq("user_id", userId).eq("status", "connected").limit(3);
  return (data ?? []) as Row[];
}
