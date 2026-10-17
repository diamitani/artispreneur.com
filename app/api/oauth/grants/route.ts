import { NextRequest, NextResponse } from "next/server";
import { createServerAuthClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET: AI apps the signed-in artist has connected over OAuth (MCP). DELETE ?clientId=: disconnect one. */
export async function GET() {
  const supabase = createServerAuthClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { data, error } = await supabase.auth.oauth.listGrants();
  if (error) return NextResponse.json({ grants: [], unavailable: true });
  return NextResponse.json({
    grants: (data ?? []).map((g) => ({ clientId: g.client.id, name: g.client.name, uri: g.client.uri, scopes: g.scopes, grantedAt: g.granted_at })),
  });
}

export async function DELETE(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const clientId = req.nextUrl.searchParams.get("clientId") ?? "";
  if (!/^[A-Za-z0-9-]{8,80}$/.test(clientId)) return NextResponse.json({ error: "Invalid app." }, { status: 400 });
  const supabase = createServerAuthClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { error } = await supabase.auth.oauth.revokeGrant({ clientId });
  if (error) return NextResponse.json({ error: "Could not disconnect that app. Try again." }, { status: 502 });
  return NextResponse.json({ revoked: true });
}
