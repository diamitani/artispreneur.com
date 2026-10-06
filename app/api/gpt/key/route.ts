import { NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { EPOCH_FIELD, keySecret } from "@/lib/gpt/auth";
import { makeKey, newEpoch } from "@/lib/gpt/key";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function guard() {
  const user = await getRequestUser();
  if (!user) return { res: NextResponse.json({ error: "Sign in required" }, { status: 401 }) };
  const secret = keySecret();
  if (!isSupabaseConfigured() || !secret) return { res: NextResponse.json({ error: "Storage not configured" }, { status: 503 }) };
  const limit = await checkEndpointRateLimit(user.id, "gpt-key");
  if (!limit.allowed) {
    return { res: NextResponse.json({ error: "Too many tries. Wait a minute." }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }) };
  }
  return { user, secret, sb: createServiceClient() };
}

/** Supabase merges app_metadata: a value sets the field, null removes it. */
async function setEpoch(sb: ReturnType<typeof createServiceClient>, userId: string, epoch: string | null) {
  const { error } = await sb.auth.admin.updateUserById(userId, { app_metadata: { [EPOCH_FIELD]: epoch } });
  return error;
}

/** GET — is a key active? (never returns the key itself) */
export async function GET() {
  const g = await guard();
  if ("res" in g) return g.res;
  const { data } = await g.sb.auth.admin.getUserById(g.user.id);
  const active = Boolean((data?.user?.app_metadata as Record<string, unknown> | undefined)?.[EPOCH_FIELD]);
  return NextResponse.json({ active });
}

/** POST — make a new key. Shown once; any older key stops working. */
export async function POST() {
  const g = await guard();
  if ("res" in g) return g.res;
  const epoch = newEpoch();
  const err = await setEpoch(g.sb, g.user.id, epoch);
  if (err) return NextResponse.json({ error: "Couldn't create the key. Try again." }, { status: 500 });
  return NextResponse.json({ key: makeKey(g.secret, g.user.id, epoch) }, { headers: { "Cache-Control": "no-store" } });
}

/** DELETE — turn the key off. */
export async function DELETE() {
  const g = await guard();
  if ("res" in g) return g.res;
  const err = await setEpoch(g.sb, g.user.id, null);
  if (err) return NextResponse.json({ error: "Couldn't revoke the key. Try again." }, { status: 500 });
  return NextResponse.json({ active: false });
}
