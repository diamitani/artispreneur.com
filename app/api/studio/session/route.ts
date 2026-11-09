/**
 * "Open Agent Studio" — the bridge from artispreneur.com to the Studio app.
 *
 * Checks the person is signed in and on a plan that includes Agent Studio
 * (All-Access or above), then sends them to the Studio with a short-lived
 * signed token in the URL fragment (fragments never reach server logs).
 * Fail closed: not configured → 503, not signed in → login, free plan →
 * pricing, any error → no token.
 */
import { NextResponse, type NextRequest } from "next/server";
import { getTier } from "@/lib/entitlements";
import { signStudioToken, STUDIO_TIERS, type StudioTier } from "@/lib/studio/session";
import { createServiceClient, getRequestUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Studio sessions last 8 hours; the Studio sends people back here after. */
const SESSION_SECONDS = 8 * 3600;

export async function GET(req: NextRequest) {
  const studioUrl = process.env.STUDIO_URL?.trim();
  const secret = process.env.STUDIO_SESSION_SECRET;
  if (!studioUrl || !secret || secret.length < 32) {
    return NextResponse.json({ error: "studio_not_configured" }, { status: 503 });
  }
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent("/api/studio/session")}`, req.url));
  }
  let tier: string;
  try {
    tier = await getTier(createServiceClient(), user.id);
  } catch {
    return NextResponse.json({ error: "entitlement_unavailable" }, { status: 503 });
  }
  if (!STUDIO_TIERS.includes(tier as StudioTier)) {
    return NextResponse.redirect(new URL("/pricing?from=agent-studio", req.url));
  }
  const name = user.email?.split("@")[0]?.slice(0, 40);
  const token = await signStudioToken(
    { sub: user.id, tier: tier as StudioTier, exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS, ...(name ? { name } : {}) },
    secret,
  );
  const target = new URL(studioUrl);
  target.hash = `token=${encodeURIComponent(token)}`;
  const res = NextResponse.redirect(target.toString());
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}
