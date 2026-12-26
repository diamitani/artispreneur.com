/** Shared guard for the roster API routes: feature on, signed in, within limits. */
import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { createServiceClient, getRequestUser, isSupabaseConfigured, type RequestUser } from "@/lib/supabase/server";
import { rosterEnabled } from "./flags";
import { ROSTER_SCOPES } from "./model";

export const scopesSchema = z.array(z.enum(ROSTER_SCOPES)).min(1, "Choose at least one thing to share.").max(ROSTER_SCOPES.length);

const no = (error: string, status: number, headers?: Record<string, string>) => ({ error: NextResponse.json({ error }, { status, headers }) });

export async function requireRosterUser(): Promise<{ user: RequestUser; sb: SupabaseClient } | { error: NextResponse }> {
  if (!rosterEnabled()) return no("The roster workspace isn't open yet.", 404);
  if (!isSupabaseConfigured()) return no("Storage isn't configured in this environment.", 503);
  const user = await getRequestUser();
  if (!user) return no("Sign in required.", 401);
  const rate = await checkEndpointRateLimit(user.id, "roster");
  if (!rate.allowed) return no(`Too many requests. Try again in ${rate.retryAfterSeconds} seconds.`, 429, { "Retry-After": String(rate.retryAfterSeconds) });
  return { user, sb: createServiceClient() };
}

export async function readBody<T>(req: Request, schema: z.ZodType<T>): Promise<{ data: T } | { error: NextResponse }> {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  return parsed.success ? { data: parsed.data } : no(parsed.error.issues[0]?.message ?? "Check the form and try again.", 422);
}

export const isId = (id: string) => z.string().uuid().safeParse(id).success;

export function reply(result: { ok: true } | { ok: false; status: number; error: string }, status = 200): NextResponse {
  return result.ok ? NextResponse.json(result, { status }) : NextResponse.json({ error: result.error }, { status: result.status });
}
