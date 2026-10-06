import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRequestUser } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { initiateConnection, isConfigured } from "@/lib/composio";
import { isValidToolkitSlug } from "@/lib/integrations/actions";

/**
 * POST /api/integrations/connect — start an OAuth connection.
 *
 * Body: { toolkit_slug, return_to? } — any app in Composio's catalog (the
 * featured list is just the default view). Returns { redirect_url }: the
 * Composio Connect Link to send the user's browser to. The user signs in
 * there (OAuth, or the app's own key on Composio's hosted page); Composio
 * then redirects back to `return_to` (an allowlisted in-app page, default
 * /app/connections) with ?connected=<slug>.
 *
 * user_id is the Supabase user id, so the connected account is owned by the
 * artist who authorized it.
 */

const ConnectSchema = z.object({
  toolkit_slug: z.string().min(1, "toolkit_slug is required").max(80),
  return_to: z.string().max(80).optional(),
});

/** Pages the OAuth flow may land back on. Never an arbitrary URL. */
const RETURN_PAGES = new Set(["/app/connections", "/app/home", "/app"]);

export async function POST(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required. Sign in to connect integrations." },
      { status: 401 },
    );
  }
  const rate = await checkEndpointRateLimit(user.id, "integrations-connect");
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit exceeded (${rate.window} window). Try again in ${rate.retryAfterSeconds}s.`,
      },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  let parsed;
  try {
    parsed = ConnectSchema.safeParse(await req.json());
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const slug = parsed.data.toolkit_slug.trim().toLowerCase();
  if (!isValidToolkitSlug(slug)) {
    return NextResponse.json(
      { error: `Unknown app: ${parsed.data.toolkit_slug}` },
      { status: 404 },
    );
  }
  const returnTo =
    parsed.data.return_to && RETURN_PAGES.has(parsed.data.return_to)
      ? parsed.data.return_to
      : "/app/connections";

  if (!isConfigured()) {
    return NextResponse.json(
      { error: "Integrations aren't set up yet." },
      { status: 503 },
    );
  }

  const origin = req.nextUrl.origin;
  const result = await initiateConnection(
    user.id,
    slug,
    `${origin}${returnTo}?connected=${encodeURIComponent(slug)}`,
  );
  if (!result.configured) {
    return NextResponse.json(
      { error: "Integrations aren't set up yet." },
      { status: 503 },
    );
  }
  if ("error" in result) {
    // Never a fabricated redirect — the failure is reported honestly.
    return NextResponse.json({ error: result.error }, { status: 502 });
  }
  return NextResponse.json({ redirect_url: result.redirect_url });
}
