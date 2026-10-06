import "server-only";
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { bearerFrom, parseKey } from "./key";

export const EPOCH_FIELD = "gpt_key_epoch";

export function keySecret(): string | null {
  return process.env.SUPABASE_SERVICE_ROLE_KEY ?? null;
}

export interface GptCtx { userId: string; sb: SupabaseClient }

/**
 * Authenticate a Custom GPT call. Checks the signature, then that the key has
 * not been revoked, then the rate limit. Returns a ready response on failure.
 */
export async function gptContext(req: Request): Promise<GptCtx | NextResponse> {
  const secret = keySecret();
  if (!isSupabaseConfigured() || !secret) {
    return NextResponse.json({ error: "Storage is not configured yet." }, { status: 503 });
  }
  const parsed = parseKey(secret, bearerFrom(req.headers.get("authorization")));
  if (!parsed) return NextResponse.json({ error: "Missing or invalid connection key." }, { status: 401 });

  const sb = createServiceClient();
  const { data, error } = await sb.auth.admin.getUserById(parsed.userId);
  const current = (data?.user?.app_metadata as Record<string, unknown> | undefined)?.[EPOCH_FIELD];
  if (error || !data?.user || current !== parsed.epoch) {
    return NextResponse.json({ error: "This connection key was revoked. Make a new one in Settings." }, { status: 401 });
  }
  const limit = await checkEndpointRateLimit(parsed.userId, "gpt");
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }
  return { userId: parsed.userId, sb };
}
