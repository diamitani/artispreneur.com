import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { vanityTargetForPath } from "@/lib/vanity";
import { ORIGINAL_PATH_HEADER } from "@/lib/auth/safe-next";

/**
 * Root middleware — Supabase session refresh (per Supabase's Next.js docs).
 *
 * SCOPE (phase0 item 5): the refresh runs ONLY on auth-relevant paths:
 *   - /app/*      console (its Server Components call getUser(); without a
 *                 pre-render refresh an expired token would 500 — see below)
 *   - /api/*      API routes that read the session for tier/auth checks
 *   - /login, /auth/*  auth pages + magic-link/PKCE callback flow
 * Static marketing (/, /services, /academy, /directory, /free, /intake,
 * /pricing, ...) intentionally SKIPS the refresh — no auth state exists there
 * and avoiding the Supabase round-trip keeps those pages fast and
 * independent of auth infra.
 *
 * Decisions:
 *   - /intake is a public marketing wizard with no auth usage (no getUser/
 *     getSession in its tree), so it stays in the marketing bucket.
 *   - /api/health is a pure-public health check hit by uptime monitors: it
 *     is matched but early-returns before touching the session so it can
 *     never depend on auth state or env.
 *   - Other /api/* routes stay in scope even when some endpoints are
 *     public today — keeping one rule for the API is safer than a
 *     per-endpoint allowlist that drifts as routes are added.
 *
 * Why this exists: the (app) layout calls `supabase.auth.getUser()` inside a
 * Server Component. When the user's access token has expired, Supabase
 * silently refreshes it — and refreshing means *writing* new auth cookies.
 * Cookie writes are illegal during a Server Component render, so without
 * this middleware that refresh throws:
 *   "Cookies can only be modified in a Server Action or Route Handler"
 * and the whole console 500s for anyone with an expired token
 * (digest 2387628658, 2026-09-16).
 *
 * Middleware runs before the page renders and IS allowed to set cookies,
 * so the refresh (and its cookie write) happens here. The try/catch around
 * setAll in lib/supabase/server.ts is the backstop for any refresh that
 * still happens mid-render.
 *
 * When Supabase env vars are absent (local dev without keys), this is a
 * pass-through so the marketing site keeps working.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Vanity profile URLs (Patrick, 2026-10-23): /@<slug> and /<slug>
  // rewrite to the artist profile at /artists/<slug>. Reserved route
  // segments are never rewritten (lib/vanity.ts), and the profile page
  // itself returns a real 404 on a miss, so this cannot soft-404.
  const vanityTarget = vanityTargetForPath(pathname);
  if (vanityTarget) {
    const url = request.nextUrl.clone();
    url.pathname = vanityTarget;
    return NextResponse.rewrite(url);
  }

  // The matcher below also admits root-level vanity candidates; only
  // the historically auth-scoped paths continue into session refresh.
  // Everything else passes straight through, exactly as it did when
  // the matcher never admitted it.
  if (!/^\/(app|admin|api|login|signup|auth)(\/|$)/.test(pathname)) {
    return NextResponse.next({ request });
  }

  // Login-intent preservation: the (app) layout redirects anonymous visitors
  // to /login, but a Server Component layout cannot see the URL. Forward the
  // original path + query on a request header so it can build
  // /login?next=<this page> instead of always /app/home. Any client-supplied
  // copy of the header is overwritten or removed; the layout still runs the
  // value through safeNext() before use.
  const forward = () => {
    const headers = new Headers(request.headers);
    if (/^\/app(\/|$)/.test(pathname)) {
      headers.set(ORIGINAL_PATH_HEADER, `${pathname}${request.nextUrl.search}`);
    } else {
      headers.delete(ORIGINAL_PATH_HEADER);
    }
    return NextResponse.next({ request: { headers } });
  };

  let response = forward();

  // WS4b referral capture: a ?ref=CODE param on an auth matched path
  // (signup, login, app) sets the first touch referral cookie when none
  // exists yet. First touch wins; later touches never overwrite it.
  // The canonical link format is /ref/CODE (app/ref/[code]/route.ts).
  const refParam = request.nextUrl.searchParams.get("ref");
  if (refParam && !request.cookies.get("ap_ref")?.value && /^AP[0-9A-HJ-NP-Z]{8}$/.test(refParam)) {
    response.cookies.set("ap_ref", refParam, {
      maxAge: 90 * 24 * 60 * 60,
      path: "/",
      sameSite: "lax",
      httpOnly: true,
    });
  }

  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!url || !anonKey) return response;

  // Pure-public API endpoints have no session to refresh; skip the Supabase
  // round-trip entirely. Documented in the SCOPE header above.
  if (request.nextUrl.pathname === "/api/health") return response;

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = forward();
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // Touch the session: refreshes the token pair when expired and persists
  // the new cookies on the response. No-op when the token is still valid.
  await supabase.auth.getUser();

  return response;
}

export const config = {
  // Auth-relevant paths, plus a root-level pattern that admits vanity
  // profile candidates (single segment, no file extension, not api/app/
  // admin/auth/_next). The function body passes non-auth paths straight
  // through, so marketing routes still skip the session refresh.
  matcher: [
    "/app/:path*", "/admin", "/admin/:path*", "/api/:path*", "/login", "/login/:path*", "/signup", "/signup/:path*", "/auth/:path*",
    "/((?!api/|app/|admin|auth/|_next/|.*\\..*).*)",
  ],
};
