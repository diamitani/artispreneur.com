import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { addServer, listServers } from "@/lib/mcp-client/servers";

/** GET/POST /api/mcp-servers: the signed-in artist's own MCP servers. Tokens never come back. */
export const dynamic = "force-dynamic";
const NO_STORE = { "cache-control": "no-store" };

async function gate() {
  const user = await getRequestUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in first." }, { status: 401, headers: NO_STORE }) };
  if (!isSupabaseConfigured()) return { error: NextResponse.json({ error: "Not set up yet." }, { status: 503, headers: NO_STORE }) };
  const rate = await checkEndpointRateLimit(user.id, "integrations");
  if (!rate.allowed) {
    return { error: NextResponse.json({ error: `Too many requests. Try again in ${rate.retryAfterSeconds}s.` }, { status: 429, headers: { ...NO_STORE, "Retry-After": String(rate.retryAfterSeconds) } }) };
  }
  return { user };
}

export async function GET() {
  const g = await gate();
  if (g.error) return g.error;
  return NextResponse.json({ servers: await listServers(createServiceClient(), g.user.id) }, { headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  const g = await gate();
  if (g.error) return g.error;
  const body = (await req.json().catch(() => null)) as { name?: unknown; url?: unknown; token?: unknown } | null;
  if (!body) return NextResponse.json({ error: "Send name and url." }, { status: 400, headers: NO_STORE });
  const result = await addServer(createServiceClient(), g.user.id, {
    name: String(body.name ?? ""),
    url: String(body.url ?? ""),
    token: typeof body.token === "string" ? body.token : null,
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status, headers: NO_STORE });
  return NextResponse.json({ server: result.server }, { status: 201, headers: NO_STORE });
}
