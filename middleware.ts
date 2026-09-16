import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Root middleware — Supabase session refresh (per Supabase's Next.js docs).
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
  matcher: [
    // All routes except static assets and images.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
