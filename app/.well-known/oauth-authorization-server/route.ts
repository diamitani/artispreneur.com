import { NextResponse } from "next/server";
import { authServerIssuer } from "@/lib/mcp/oauth";

export const dynamic = "force-dynamic";

/**
 * Older MCP clients (2025-03-26 spec) look for authorization-server metadata
 * on the resource host. Mirror Supabase Auth's metadata so they find it.
 *
 * Supabase serves this document only when its OAuth 2.1 server is enabled
 * (Dashboard -> Authentication -> OAuth Server). While it is disabled,
 * Supabase answers 404 {"error_code":"feature_disabled"}; we pass that on as
 * a 503 with a machine-readable code instead of caching a broken document.
 */
export async function GET() {
  const issuer = authServerIssuer();
  if (!issuer) return NextResponse.json({ error: "Auth not configured", code: "auth_not_configured" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  const base = issuer.replace(/\/auth\/v1$/, "");
  try {
    const res = await fetch(`${base}/.well-known/oauth-authorization-server/auth/v1`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error_code?: string } | null;
      const disabled = body?.error_code === "feature_disabled";
      return NextResponse.json(
        disabled
          ? { error: "OAuth server is not enabled yet.", code: "supabase_oauth_server_disabled", fix: "Enable the OAuth 2.1 server in Supabase (Authentication -> OAuth Server), allow dynamic client registration, and set the authorization path to /oauth/consent." }
          : { error: "OAuth server is not enabled yet.", code: "upstream_unavailable" },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.json(await res.json(), { headers: { "Cache-Control": "public, max-age=3600", "Access-Control-Allow-Origin": "*" } });
  } catch {
    return NextResponse.json({ error: "OAuth metadata unavailable.", code: "upstream_unreachable" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
