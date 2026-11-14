import { NextRequest, NextResponse } from "next/server";
import { protectedResourceMetadata } from "@/lib/mcp/oauth";
import { servesProtectedResourceMetadata } from "@/lib/mcp/account-path";

/**
 * GET /.well-known/oauth-protected-resource/mcp/account: tells MCP clients where to sign in (RFC 9728).
 * Every other path (root, /mcp) is 404 so the public no-auth /mcp server is not mistaken for OAuth.
 */
export async function GET(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  const { path } = await ctx.params;
  if (!servesProtectedResourceMetadata(path)) {
    return NextResponse.json({ error: "not_found" }, { status: 404, headers: { "Access-Control-Allow-Origin": "*" } });
  }
  return NextResponse.json(protectedResourceMetadata(req.nextUrl.origin), {
    headers: { "Cache-Control": "public, max-age=3600", "Access-Control-Allow-Origin": "*" },
  });
}
