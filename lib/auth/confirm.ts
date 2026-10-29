import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { EmailOtpType } from "@supabase/supabase-js";

function env(name: string): string {
  const v =
    process.env[name] ||
    (name === "SUPABASE_URL" ? process.env.NEXT_PUBLIC_SUPABASE_URL : undefined) ||
    (name === "SUPABASE_ANON_KEY" ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY : undefined);
  if (!v) throw new Error(`${name} is not configured`);
  return v;
}

/**
 * Handles Supabase email-link callbacks: signup confirmation, email change,
 * and recovery links. Accepts both `?code=` (PKCE) and
 * `?token_hash=&type=` (OTP) link shapes, sets the session cookies
 * server-side, then redirects into the app.
 *
 * Mounted at both /auth/callback (this project's historic path) and
 * /auth/confirm (Supabase's newer default email-template path).
 */
export async function handleAuthCallback(
  req: NextRequest,
): Promise<NextResponse> {
  const url = new URL(req.url);
  const rawNext = url.searchParams.get("next") ?? "/app/home";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.includes("\\")
    ? rawNext
    : "/app/home";
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");

  const fail = (reason: string) =>
    NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(reason)}`, url.origin),
    );

  if (!code && !(tokenHash && type)) {
    return fail("That link is missing its code — request a new one.");
  }

  try {
    const cookieStore = cookies();
    const supabase = createServerClient(
      env("SUPABASE_URL").replace(/\/$/, ""),
      env("SUPABASE_ANON_KEY"),
      {
        cookies: {
          getAll: () => cookieStore.getAll(),
          setAll: (
            toSet: { name: string; value: string; options?: CookieOptions }[],
          ) =>
            toSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            ),
        },
      },
    );

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) return fail(error.message);
    } else {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash as string,
        type: type as EmailOtpType,
      });
      if (error) return fail(error.message);
    }

    // Fire welcome email + analytics (async, never blocks redirect)
    const { data: { user } } = await supabase.auth.getUser();
    // WS12 (append-only): persist first-touch campaign attribution on
    // signup completion. Reads the ap_attr cookie set at landing,
    // writes the entry_* snapshot fail-gracefully (no-op until
    // migration 040 lands), and never blocks or breaks the redirect.
    if (user) {
      void import("@/lib/attribution")
        .then(async (a) => {
          const stored = a.parseAttributionCookie(req.cookies.get(a.ATTRIBUTION_COOKIE_NAME)?.value ?? null);
          if (stored) {
            await a.persistSignupAttribution({ userId: user.id, attribution: stored });
          }
        })
        .catch(() => {});
    }
    if (user?.email) {
      // Import dynamically to avoid breaking when email/analytics aren't configured
      Promise.all([
        import("@/lib/email/service").then((m) =>
          m.sendWelcomeEmail(user.email!).catch(() => {}),
        ),
        import("@/lib/analytics/posthog-server").then((m) => {
          m.trackServerEvent(user.id, "signup_completed", {
            method: code ? "pkce" : "otp",
            email_domain: user.email!.split("@")[1],
          });
          return m.flushAnalytics();
        }).catch(() => {}),
      ]).catch(() => {});
    }

    return NextResponse.redirect(new URL(next, url.origin));
  } catch (err) {
    return fail(err instanceof Error ? err.message : "Confirmation failed.");
  }
}
