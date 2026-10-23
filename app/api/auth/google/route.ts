import { NextRequest, NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Google sign-in, server-side (no Supabase key ships to the browser).
 *
 * GET  /api/auth/google -> { enabled: boolean }
 * POST /api/auth/google { next?: string } -> { url } to navigate to.
 *
 * Enabled only when GOOGLE_OAUTH_ENABLED=true AND the Supabase project has
 * the Google provider configured (credentials in Supabase dashboard - that
 * setup is an owner action, not something code can do). When the provider
 * is missing, POST answers 503 honestly instead of a fake button state.
 */

function env(name: string): string {
  const v =
    process.env[name] ||
    (name === "SUPABASE_URL" ? process.env.NEXT_PUBLIC_SUPABASE_URL : undefined) ||
    (name === "SUPABASE_ANON_KEY" ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY : undefined);
  if (!v) throw new Error(`${name} is not configured`);
  return v;
}

export function enabled(): boolean {
  return process.env.GOOGLE_OAUTH_ENABLED === "true";
}

export async function GET() {
  return NextResponse.json({ enabled: enabled() });
}

function safeNext(value: unknown, fallback = "/app/home"): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  return value.slice(0, 200);
}

export async function POST(req: NextRequest) {
  if (!enabled()) {
    return NextResponse.json(
      { error: "Google sign-in is not enabled on this deployment yet. Use email and password below." },
      { status: 503 },
    );
  }
  let next = "/app/home";
  try {
    const body = (await req.json()) as { next?: unknown };
    next = safeNext(body.next, next);
  } catch { /* empty body is fine */ }

  try {
    const cookieStore = cookies();
    const supabase = createServerClient(
      env("SUPABASE_URL").replace(/\/$/, ""),
      env("SUPABASE_ANON_KEY"),
      {
        cookies: {
          getAll: () => cookieStore.getAll(),
          setAll: (toSet: { name: string; value: string; options?: CookieOptions }[]) =>
            toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
        },
      },
    );
    const redirectTo = new URL("/auth/callback", req.nextUrl.origin);
    redirectTo.searchParams.set("next", next);
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirectTo.toString() },
    });
    if (error || !data.url) {
      return NextResponse.json(
        { error: "Google sign-in is not available right now (provider not configured). Use email and password below." },
        { status: 503 },
      );
    }
    return NextResponse.json({ url: data.url });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error && e.message.includes("not configured")
        ? "Sign-in is not configured on this deployment."
        : "Could not start Google sign-in. Use email and password below." },
      { status: 503 },
    );
  }
}
