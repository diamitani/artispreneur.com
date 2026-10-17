import { NextResponse } from "next/server";
import { authServerIssuer } from "@/lib/mcp/oauth";

/**
 * Older MCP clients (2025-03-26 spec) look for authorization-server metadata
 * on the resource host. Mirror Supabase Auth's metadata so they find it.
 */
export async function GET() {
  const issuer = authServerIssuer();
  if (!issuer) return NextResponse.json({ error: "Auth not configured" }, { status: 503 });
  const base = issuer.replace(/\/auth\/v1$/, "");
  try {
    const res = await fetch(`${base}/.well-known/oauth-authorization-server/auth/v1`, { next: { revalidate: 3600 } });
    if (!res.ok) return NextResponse.json({ error: "OAuth server is not enabled yet." }, { status: 503 });
    return NextResponse.json(await res.json(), { headers: { "Cache-Control": "public, max-age=3600", "Access-Control-Allow-Origin": "*" } });
  } catch {
    return NextResponse.json({ error: "OAuth metadata unavailable." }, { status: 502 });
  }
}
