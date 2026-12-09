/**
 * Royalties MCP server at /mcp/royalties (custom MCP for the PRO & Royalties
 * agent). Same OAuth as /mcp/account: Supabase user JWT as Bearer.
 * Tools: lib/mcp/royalties-tools.ts. No secrets in or out; no confirm/execute.
 */
import "server-only";
import { z } from "zod";
import { CreateRunSchema, createRun, listRuns } from "@/lib/royalties/service";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { userFromBearer, resourceMetadataUrl } from "./account";
import { PROTOCOL_VERSIONS } from "./public";
import { ROYALTIES_TOOLS, callRoyaltiesTool } from "./royalties-tools";
import { MCP_HEADERS, json, readJsonRpc, rpcError } from "./transport";

const INSTRUCTIONS =
  "Royalties tools for the signed-in artist. Most PROs have no public registration API, so registrations run as reviewed portal plans. Never ask for or pass SSNs, ITINs, EINs or card numbers: send the artist to the secure form. Plans are only submitted after the artist confirms them in the app.";

export async function handleRoyaltiesMcp(req: Request): Promise<Response> {
  const origin = new URL(req.url).origin;
  const user = await userFromBearer(req.headers.get("authorization"));
  if (!user) {
    return new Response(JSON.stringify({ error: "Sign in to Artispreneur to use royalties tools." }), {
      status: 401,
      headers: { ...MCP_HEADERS, "Content-Type": "application/json", "WWW-Authenticate": `Bearer resource_metadata="${resourceMetadataUrl(origin)}"` },
    });
  }
  const { checkEndpointRateLimit } = await import("@/lib/rate-limit");
  const rate = await checkEndpointRateLimit(user.id, "royalty-runs");
  if (!rate.allowed) return new Response(null, { status: 429, headers: { ...MCP_HEADERS, "Retry-After": String(rate.retryAfterSeconds) } });

  const m = await readJsonRpc(req);
  if (m instanceof Response) return m;
  if (m.id === undefined) return new Response(null, { status: 202, headers: MCP_HEADERS });
  if (m.method === "initialize") {
    const requested = typeof m.params?.protocolVersion === "string" ? m.params.protocolVersion : "";
    const protocolVersion = PROTOCOL_VERSIONS.find((v) => v === requested) ?? "2025-11-25";
    return json({ jsonrpc: "2.0", id: m.id, result: { protocolVersion, capabilities: { tools: { listChanged: false } }, serverInfo: { name: "artispreneur-royalties", version: "1.0.0" }, instructions: INSTRUCTIONS } });
  }
  if (m.method === "ping") return json({ jsonrpc: "2.0", id: m.id, result: {} });
  if (m.method === "tools/list") return json({ jsonrpc: "2.0", id: m.id, result: { tools: ROYALTIES_TOOLS } });
  if (m.method === "tools/call") {
    const p = z.object({ name: z.string(), arguments: z.unknown().optional(), _meta: z.record(z.string(), z.unknown()).optional() }).strict().safeParse(m.params);
    if (!p.success) return rpcError(m.id, -32602, "Invalid tool call");
    try {
      const sb = isSupabaseConfigured() ? createServiceClient() : null;
      const out = await callRoyaltiesTool(user.id, p.data.name, p.data.arguments ?? {}, {
        sb,
        createRun: async (client, uid, input) => {
          const parsed = CreateRunSchema.omit({ taxIdToken: true }).safeParse(input);
          if (!parsed.success) return { ok: false, error: "Check the destination, purpose and profile fields." };
          return createRun(client, uid, parsed.data);
        },
        listRuns,
        sweep: async (client, uid) => {
          const { sweepCatalog } = await import("@/lib/royalties/sweep");
          return sweepCatalog(client, uid);
        },
      });
      return json({ jsonrpc: "2.0", id: m.id, result: out });
    } catch {
      return rpcError(m.id, -32602, "Unknown tool or invalid arguments");
    }
  }
  return rpcError(m.id, -32601, "Method not found");
}
