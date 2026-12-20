import { PROTOCOL_VERSIONS } from "@/lib/mcp/public";
import {
  checkIpRateLimit,
  isAllowedOrigin,
  json,
  readJsonRpc,
  rpcError,
} from "@/lib/mcp/transport";
import { runAgentTool } from "@/lib/talent-index/agent-http";
import { handleTalentAgentMcpMessage } from "@/lib/talent-index/agent-tools";

/**
 * POST /api/talent-index/agent/mcp: MCP-compatible (Streamable HTTP,
 * JSON-RPC) endpoint for the Music Talent Index agent tools.
 *
 * Public tools (search, entity, similar, stats) work anonymously and return
 * public fields plus contact_route_exists only. find_contact_route,
 * claim_talent_entity, and submit_correction require a signed-in
 * Artispreneur user (session cookie or Supabase bearer token) and only
 * queue requests for review: nothing is sent or published.
 *
 * Transport guards (origin allowlist, per-IP rate limit, bounded body,
 * protocol-version check) are the existing MCP transport helpers.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isAllowedOrigin(req)) {
    return rpcError(null, -32600, "Origin not allowed", 403);
  }
  if (!checkIpRateLimit(req)) {
    return rpcError(null, -32000, "Rate limit exceeded", 429);
  }
  const message = await readJsonRpc(req);
  if (message instanceof Response) return message;
  const response = await handleTalentAgentMcpMessage(message, {
    protocolVersions: PROTOCOL_VERSIONS,
    execute: (name, args) => runAgentTool(req, name, args),
  });
  if (response === null) return new Response(null, { status: 202 });
  return json(response);
}

export async function GET() {
  return new Response(null, { status: 405, headers: { Allow: "POST" } });
}
