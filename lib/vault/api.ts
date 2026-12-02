/**
 * Shared guards for the Contracts API routes (and the sections/folders API).
 */
import "server-only";
import { NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured, type RequestUser } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import type { SupabaseClient } from "@supabase/supabase-js";

export const MIGRATION_NOTICE = "Contract storage isn't set up yet. Apply migration 024 in Supabase.";

/** Signed-in user + service client, optionally rate limited. Returns a response on failure. */
export async function requireVaultUser(
  rateBucket?: "vault-contracts" | "vault-contracts-ai" | "folders",
): Promise<{ user: RequestUser; sb: SupabaseClient } | { error: NextResponse }> {
  if (!isSupabaseConfigured()) {
    return { error: NextResponse.json({ error: "Storage isn't configured in this environment." }, { status: 503 }) };
  }
  const user = await getRequestUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in required." }, { status: 401 }) };
  if (rateBucket) {
    const rate = await checkEndpointRateLimit(user.id, rateBucket);
    if (!rate.allowed) {
      return {
        error: NextResponse.json(
          { error: `Too many requests. Try again in ${rate.retryAfterSeconds} seconds.` },
          { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
        ),
      };
    }
  }
  return { user, sb: createServiceClient() };
}

export {
  CounterpartySchema,
  CreateContractSchema,
  IdentitySchema,
  TermsSchema,
  UpdateContractSchema,
} from "@/lib/vault/schemas";
