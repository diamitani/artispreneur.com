/** Shared guard for the secure-form and royalty-run routes: auth, rate limit, Supabase. */
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";

export type Guarded = { ok: true; userId: string; email?: string; sb: SupabaseClient } | { ok: false; res: NextResponse };

export async function guard(endpoint: string): Promise<Guarded> {
  const user = await getRequestUser();
  if (!user) return { ok: false, res: NextResponse.json({ error: "Sign in first." }, { status: 401 }) };
  const rate = await checkEndpointRateLimit(user.id, endpoint);
  if (!rate.allowed) {
    return { ok: false, res: NextResponse.json({ error: `Too many requests. Try again in ${rate.retryAfterSeconds}s.` }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }) };
  }
  if (!isSupabaseConfigured()) return { ok: false, res: NextResponse.json({ error: "Storage isn't configured." }, { status: 503 }) };
  return { ok: true, userId: user.id, email: user.email, sb: createServiceClient() };
}

/** Responses carrying anything about secrets are never cached. */
export const NO_STORE = { "Cache-Control": "no-store, max-age=0" };
