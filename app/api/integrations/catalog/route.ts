import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { activeToolkitSlugs, isConfigured, listCatalog, listConnectedAccounts } from "@/lib/composio";

/**
 * GET /api/integrations/catalog?q=&cursor= — search every app Composio can
 * connect (hundreds), most-used first, each marked connected or not for the
 * signed-in artist. Powers "Browse all apps" on the Connections page.
 */
export async function GET(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in to browse apps." }, { status: 401 });
  const rate = await checkEndpointRateLimit(user.id, "integrations-catalog");
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Try again in ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }
  if (!isConfigured()) {
    return NextResponse.json({ configured: false, error: "App connections aren't set up yet." }, { status: 503 });
  }

  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  const cursor = req.nextUrl.searchParams.get("cursor") ?? undefined;
  const [catalog, accounts] = await Promise.all([
    listCatalog({ search: q || undefined, cursor, limit: 30 }),
    listConnectedAccounts(user.id),
  ]);
  if (!catalog.configured) {
    return NextResponse.json({ configured: false, error: "App connections aren't set up yet." }, { status: 503 });
  }
  if (catalog.error) {
    return NextResponse.json({ error: catalog.error }, { status: 502 });
  }
  if (!accounts.configured || accounts.error) {
    return NextResponse.json({error: "App connection status could not be checked. Please try again."}, {status: 502});
  }
  const connected = new Set(accounts.configured ? activeToolkitSlugs(accounts.accounts) : []);
  return NextResponse.json({
    configured: true,
    apps: catalog.apps.map((a) => ({ ...a, connected: connected.has(a.slug.toLowerCase()) })),
    next_cursor: catalog.nextCursor,
    total: catalog.total,
  });
}
