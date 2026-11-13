import { NextRequest, NextResponse } from "next/server";
import { protectedResourceMetadata } from "@/lib/mcp/oauth";
import { servesProtectedResourceMetadata } from "@/lib/mcp/account-path";

/**
 * GET /.well-known/oauth-protected-resource/mcp and
 * /.well-known/oauth-protected-resource/mcp/account: tell MCP clients where to
 * sign in (RFC 9728). The /mcp document carries mixed semantics: auth is
 * per-tool on the unified endpoint, so anonymous public calls still work.
 * Every other path (root included) is 404.
 */
export async function GET(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  const { path } = await ctx.params;
  if (!servesProtectedResourceMetadata(path)) {
    return NextResponse.json({ error: "not_found" }, { status: 404, headers: { "Access-Control-Allow-Origin": "*" } });
  }
  const resourcePath = `/${(path ?? []).join("/")}`;
  return NextResponse.json(protectedResourceMetadata(req.nextUrl.origin, resourcePath), {
    headers: { "Cache-Control": "public, max-age=3600", "Access-Control-Allow-Origin": "*" },
  });
}
