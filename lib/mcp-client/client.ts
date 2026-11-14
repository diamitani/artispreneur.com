/**
 * Minimal MCP client over Streamable HTTP (JSON-RPC 2.0), server-only.
 *
 * Just enough protocol for "Add your tools": initialize, tools/list and
 * tools/call. Accepts plain JSON or an SSE-framed response. Redirects are
 * not followed (an SSRF-checked URL must not bounce somewhere private),
 * every call has a timeout, and response bodies are size-capped.
 */
import "server-only";

export const MCP_PROTOCOL_VERSION = "2025-06-18";
const TIMEOUT_MS = 15_000;
const MAX_BYTES = 1_000_000;

export interface McpToolInfo {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
  annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean; title?: string };
}

export interface McpSession {
  url: string;
  token: string | null;
  sessionId: string | null;
  serverName: string | null;
}

let nextId = 1;

/** Parse a JSON-RPC response from a JSON or text/event-stream body. */
export function parseRpcBody(body: string, contentType: string | null, id: number): any {
  if ((contentType ?? "").includes("text/event-stream")) {
    for (const block of body.split(/\r?\n\r?\n/)) {
      const data = block
        .split(/\r?\n/)
        .filter((l) => l.startsWith("data:"))
        .map((l) => l.slice(5).trim())
        .join("\n");
      if (!data) continue;
      try {
        const msg = JSON.parse(data);
        if (msg && msg.id === id) return msg;
      } catch {
        /* ignore non-JSON events */
      }
    }
    throw new Error("mcp_no_response");
  }
  return JSON.parse(body);
}

async function rpc(session: McpSession, method: string, params: unknown, notify = false): Promise<any> {
  const id = nextId++;
  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    "mcp-protocol-version": MCP_PROTOCOL_VERSION,
  };
  if (session.token) headers.authorization = `Bearer ${session.token}`;
  if (session.sessionId) headers["mcp-session-id"] = session.sessionId;
  const res = await fetch(session.url, {
    method: "POST",
    headers,
    redirect: "manual",
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    body: JSON.stringify(notify ? { jsonrpc: "2.0", method, params } : { jsonrpc: "2.0", id, method, params }),
  });
  if (res.status >= 300 && res.status < 400) throw new Error("mcp_redirect_refused");
  if (res.status === 401 || res.status === 403) throw new Error("mcp_unauthorized");
  if (!res.ok && !(notify && res.status === 202)) throw new Error(`mcp_http_${res.status}`);
  const sid = res.headers.get("mcp-session-id");
  if (sid) session.sessionId = sid;
  if (notify) return null;
  const text = await res.text();
  if (text.length > MAX_BYTES) throw new Error("mcp_response_too_large");
  const msg = parseRpcBody(text, res.headers.get("content-type"), id);
  if (msg?.error) throw new Error(`mcp_error_${String(msg.error.code ?? "unknown")}`);
  return msg?.result;
}

export async function openSession(url: string, token: string | null): Promise<McpSession> {
  const session: McpSession = { url, token, sessionId: null, serverName: null };
  const init = await rpc(session, "initialize", {
    protocolVersion: MCP_PROTOCOL_VERSION,
    capabilities: {},
    clientInfo: { name: "artispreneur", version: "1.0.0" },
  });
  session.serverName = typeof init?.serverInfo?.name === "string" ? init.serverInfo.name.slice(0, 80) : null;
  await rpc(session, "notifications/initialized", {}, true).catch(() => null);
  return session;
}

export async function listTools(session: McpSession): Promise<McpToolInfo[]> {
  const out: McpToolInfo[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 5; page++) {
    const result = await rpc(session, "tools/list", cursor ? { cursor } : {});
    for (const t of (result?.tools ?? []) as McpToolInfo[]) if (t && typeof t.name === "string") out.push(t);
    cursor = typeof result?.nextCursor === "string" ? result.nextCursor : undefined;
    if (!cursor) break;
  }
  return out;
}

export async function callTool(session: McpSession, name: string, args: Record<string, unknown>): Promise<unknown> {
  return rpc(session, "tools/call", { name, arguments: args });
}

/** Map internal error codes to a short, value-free message for the UI. */
export function friendlyMcpError(err: unknown): string {
  const m = err instanceof Error ? err.message : "";
  if (m === "mcp_unauthorized") return "The server rejected the sign-in token.";
  if (m === "mcp_redirect_refused") return "The server tried to redirect; use its final MCP address.";
  if (m.startsWith("mcp_http_")) return `The server answered with HTTP ${m.slice(9)}.`;
  if (m === "mcp_response_too_large") return "The server's answer was too large.";
  if (m.includes("timeout") || (err as any)?.name === "TimeoutError") return "The server took too long to answer.";
  return "Couldn't talk to that MCP server.";
}
