import { NextRequest, NextResponse } from "next/server";
import { getRequestUser, createServiceClient } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { saveUserKey, deleteUserKey, validProvider } from "@/lib/ai/user-key";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
async function identity(req: NextRequest) {
  if (process.env.ARTISPRENEUR_BYOK_ENABLED !== "true") return null;
  const user = await getRequestUser();
  if (!user) return null;
  if (req.method !== "GET" && req.headers.get("origin") !== req.nextUrl.origin) return null;
  return user;
}
export async function GET(req: NextRequest) {
  const user = await identity(req);
  if (!user) return NextResponse.json({ error: "Sign in to manage your key." }, { status: 401, headers });
  try {
    const { data, error } = await createServiceClient().from("user_ai_keys")
      .select("provider,updated_at").eq("user_id", user.id).maybeSingle();
    if (error) throw new Error();
    return NextResponse.json({ configured: Boolean(data), provider: data?.provider ?? null, updatedAt: data?.updated_at ?? null }, { headers });
  } catch { return NextResponse.json({ error: "Key storage is unavailable. Try later." }, { status: 503, headers }); }
}
export async function PUT(req: NextRequest) {
  const user = await identity(req);
  if (!user) return NextResponse.json({ error: "Sign in from this site to manage your key." }, { status: 401, headers });
  const rate = await checkEndpointRateLimit(user.id, "chat");
  if (!rate.allowed) return NextResponse.json({ error: "Wait before trying again." }, { status: 429, headers });
  if (Number(req.headers.get("content-length") ?? 0) > 4096) return NextResponse.json({ error: "Request too large." }, { status: 413, headers });
  try {
    const raw = await req.text();
    if (raw.length > 4096) return NextResponse.json({ error: "Request too large." }, { status: 413, headers });
    const body = JSON.parse(raw);
    if (!validProvider(body.provider) || typeof body.key !== "string" || body.key.trim().length < 20 || body.key.length > 512 || /\s/.test(body.key.trim()) || body.consent !== true || (body.provider === "google" && body.googleEligible !== true))
      return NextResponse.json({ error: "Choose a provider, enter a key, and confirm the usage and eligibility notice." }, { status: 422, headers });
    if (body.provider === "google") return NextResponse.json({ error: "Use Settings > Your AI keys for Gemini setup and privacy consent." }, { status: 422, headers });
    await saveUserKey(user.id, body.provider, body.key.trim());
    return NextResponse.json({ saved: true, provider: body.provider }, { headers });
  } catch { return NextResponse.json({ error: "Could not save the key. Check the input or try later." }, { status: 503, headers }); }
}
export async function DELETE(req: NextRequest) {
  const user = await identity(req);
  if (!user) return NextResponse.json({ error: "Sign in from this site to manage your key." }, { status: 401, headers });
  try { await deleteUserKey(user.id); return NextResponse.json({ deleted: true }, { headers }); }
  catch { return NextResponse.json({ error: "Could not delete the key. Try later." }, { status: 503, headers }); }
}
