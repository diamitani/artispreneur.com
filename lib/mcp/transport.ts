/** Shared JSON-only Streamable HTTP request parsing for the account MCP server. */
import { z } from "zod";
import { PROTOCOL_VERSIONS } from "./public";

const MAX_BODY_BYTES = 16_384;
export const MCP_HEADERS = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

export function json(value: unknown, status = 200) { return Response.json(value, { status, headers: MCP_HEADERS }); }
export function rpcError(id: unknown, code: number, message: string, status = 200) {
  return json({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }, status);
}

/**
 * Origin allowlist for Streamable HTTP (DNS-rebinding guard, MCP spec).
 * Non-browser remote clients send no Origin and are admitted. This mirrors
 * the private guard in lib/mcp/public.ts; keep the two lists in agreement.
 */
export function isAllowedOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  const own = new URL(req.url).origin;
  return [own, "https://www.artispreneur.com", "https://artispreneur.com", "https://chatgpt.com", "https://claude.ai", "https://claude.com"].includes(origin);
}

// Per-instance abuse guard, not a substitute for Vercel Firewall rate rules.
// Mirrors the private guard in lib/mcp/public.ts (60 requests/minute per IP).
const ipBuckets = new Map<string, { count: number; expires: number }>();
export function checkIpRateLimit(req: Request): boolean {
  const now = Date.now();
  ipBuckets.forEach((value, key) => { if (value.expires <= now) ipBuckets.delete(key); });
  const key = (req.headers.get("x-vercel-forwarded-for") ?? req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim().slice(0, 100);
  const bucket = ipBuckets.get(key);
  if (bucket) { bucket.count++; return bucket.count <= 60; }
  if (ipBuckets.size >= 1000) return false;
  ipBuckets.set(key, { count: 1, expires: now + 60_000 });
  return true;
}

export interface JsonRpcMessage {
  jsonrpc: "2.0";
  id?: string | number;
  method: string;
  params?: Record<string, unknown>;
}

/** Validates transport headers and reads a bounded JSON-RPC body. Returns a ready error Response on failure. */
export async function readJsonRpc(req: Request): Promise<JsonRpcMessage | Response> {
  if (req.method !== "POST") return new Response(null, { status: 405, headers: { ...MCP_HEADERS, Allow: "POST" } });
  const version = req.headers.get("mcp-protocol-version");
  if (version && !PROTOCOL_VERSIONS.some((v) => v === version)) return rpcError(null, -32600, "Unsupported protocol version", 400);
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return rpcError(null, -32600, "Expected application/json", 415);
  const accept = req.headers.get("accept") ?? "";
  if (!accept.includes("application/json") || !accept.includes("text/event-stream")) return rpcError(null, -32600, "Accept must include application/json and text/event-stream", 406);
  if (Number(req.headers.get("content-length")) > MAX_BODY_BYTES) return rpcError(null, -32600, "Request too large", 413);
  const reader = req.body?.getReader();
  if (!reader) return rpcError(null, -32700, "Missing JSON body", 400);
  let text = "", bytes = 0;
  const decoder = new TextDecoder();
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.byteLength;
      if (bytes > MAX_BODY_BYTES) { await reader.cancel(); return rpcError(null, -32600, "Request too large", 413); }
      text += decoder.decode(part.value, { stream: true });
    }
    text += decoder.decode();
  } catch { return rpcError(null, -32700, "Cannot read JSON body", 400); }
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return rpcError(null, -32700, "Invalid JSON", 400); }
  const envelope = z.object({ jsonrpc: z.literal("2.0"), id: z.union([z.string(), z.number().finite()]).optional(), method: z.string(), params: z.record(z.string(), z.unknown()).optional() }).strict().safeParse(raw);
  if (!envelope.success) return rpcError(null, -32600, "Invalid request", 400);
  return envelope.data;
}
