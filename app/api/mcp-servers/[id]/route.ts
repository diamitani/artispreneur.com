import { NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { refreshServer, removeServer } from "@/lib/mcp-client/servers";

/** POST = re-check status, DELETE = disconnect. Always scoped to the signed-in user. */
export const dynamic = "force-dynamic";
const NO_STORE = { "cache-control": "no-store" };
const ID_RE = /^[0-9a-f-]{36}$/i;

async function gate(id: string) {
  const user = await getRequestUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in first." }, { status: 401, headers: NO_STORE }) };
  if (!ID_RE.test(id)) return { error: NextResponse.json({ error: "Invalid server id." }, { status: 400, headers: NO_STORE }) };
  if (!isSupabaseConfigured()) return { error: NextResponse.json({ error: "Not set up yet." }, { status: 503, headers: NO_STORE }) };
  const rate = await checkEndpointRateLimit(user.id, "integrations");
  if (!rate.allowed) return { error: NextResponse.json({ error: "Too many requests." }, { status: 429, headers: NO_STORE }) };
  return { user };
}

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const g = await gate(params.id);
  if (g.error) return g.error;
  const server = await refreshServer(createServiceClient(), g.user.id, params.id);
  if (!server) return NextResponse.json({ error: "Server not found." }, { status: 404, headers: NO_STORE });
  return NextResponse.json({ server }, { headers: NO_STORE });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const g = await gate(params.id);
  if (g.error) return g.error;
  const ok = await removeServer(createServiceClient(), g.user.id, params.id);
  if (!ok) return NextResponse.json({ error: "Server not found." }, { status: 404, headers: NO_STORE });
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
