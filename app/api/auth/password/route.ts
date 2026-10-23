import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * POST /api/auth/password — email + password sign-in / sign-up.
 *
 * Fully server-side so no Supabase key ever ships to the browser.
 * Body: { email: string, password: string, mode: "signin" | "signup", next?: string }
 *
 * - signin: verifies credentials, sets the session cookies.
 * - signup: creates the account. If the Supabase project requires email
 *   confirmation, no session is returned and the client should show a
 *   "check your inbox" notice instead of redirecting.
 */
const BodySchema = z
  .object({
    email: z.string().email("Enter a valid email address."),
    password: z.string().min(6, "Password must be at least 6 characters.").optional(),
    mode: z.enum(["signin", "signup", "magic"]),
    next: z.string().startsWith("/").max(200).optional(),
  })
  .refine((b) => b.mode === "magic" || Boolean(b.password), {
    message: "Password is required.",
    path: ["password"],
  });

function safeNext(value: string | undefined, fallback = "/app/home"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  return value;
}

function env(name: string): string {
  const v =
    process.env[name] ||
    (name === "SUPABASE_URL" ? process.env.NEXT_PUBLIC_SUPABASE_URL : undefined) ||
    (name === "SUPABASE_ANON_KEY" ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY : undefined);
  if (!v) throw new Error(`${name} is not configured`);
  return v;
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const { email, mode } = parsed.data;
  const password = parsed.data.password ?? "";
  const next = safeNext(parsed.data.next, mode === "signup" ? "/intake" : "/app/home");

  try {
    const cookieStore = cookies();
    const supabase = createServerClient(
      env("SUPABASE_URL").replace(/\/$/, ""),
      env("SUPABASE_ANON_KEY"),
      {
        cookies: {
          getAll: () => cookieStore.getAll(),
          setAll: (toSet) =>
            toSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            ),
        },
      },
    );

    if (mode === "magic") {
      // Passwordless: Supabase emails a one-time sign-in link. New visitors
      // get an account created by the same link (shouldCreateUser), so this
      // doubles as the lowest-friction signup path.
      const linkUrl = new URL("/auth/callback", req.nextUrl.origin);
      linkUrl.searchParams.set("next", next);
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: linkUrl.toString(), shouldCreateUser: true },
      });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true, magicSent: true });
    }

    if (mode === "signup") {
      const confirmationUrl = new URL("/auth/callback", req.nextUrl.origin);
      confirmationUrl.searchParams.set("next", next);
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: confirmationUrl.toString() },
      });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      // No session yet = email confirmation required by the project.
      if (!data.session) {
        return NextResponse.json({ ok: true, needsConfirmation: true });
      }
      return NextResponse.json({ ok: true });
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      const status = error.message.toLowerCase().includes("confirm")
        ? 403
        : 401;
      return NextResponse.json({ error: error.message }, { status });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Sign-in failed";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
