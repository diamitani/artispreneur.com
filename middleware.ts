import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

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
  let response = NextResponse.next({ request });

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
        response = NextResponse.next({ request });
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
  // Auth-relevant paths only — marketing routes never match, so they skip
  // the session refresh entirely.
  matcher: ["/app/:path*", "/admin", "/admin/:path*", "/api/:path*", "/login", "/login/:path*", "/signup", "/signup/:path*", "/auth/:path*"],
};
