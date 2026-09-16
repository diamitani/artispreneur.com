import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * POST /api/auth/signout — clear the Supabase Auth session cookies.
 */
export async function POST() {
  try {
    const cookieStore = cookies();
    const supabase = createServerClient(
      (process.env.SUPABASE_URL ?? "").replace(/\/$/, ""),
      process.env.SUPABASE_ANON_KEY ?? "",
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
    await supabase.auth.signOut();
  } catch {
    // Session already gone or misconfigured — still report success so the
    // client can drop local state.
  }
  return NextResponse.json({ ok: true });
}
