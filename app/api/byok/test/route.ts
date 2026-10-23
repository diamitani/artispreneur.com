import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { byokProvider, listByokKeys, testByokKey, type ByokProviderId } from "@/lib/byok";
import { createServiceClient } from "@/lib/supabase/server";
import { decryptKey } from "@/lib/ai/key-crypto";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

/**
 * POST /api/byok/test — validate a key with one tiny provider call
 * (GET /models, no generation, no token spend). Body either carries a
 * not-yet-saved key {provider, key, baseUrl?} or {provider, saved: true}
 * to test the stored key. Auth + same-origin + rate-limited. The key is
 * never echoed back.
 */
export async function POST(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in to test a key." }, { status: 401, headers });
  if (req.headers.get("origin") !== req.nextUrl.origin) {
    return NextResponse.json({ error: "Sign in from this site to test a key." }, { status: 401, headers });
  }
  const rate = await checkEndpointRateLimit(user.id, "integrations-connect");
  if (!rate.allowed) return NextResponse.json({ error: "Wait before trying again." }, { status: 429, headers });

  try {
    const body = (await req.json()) as { provider?: unknown; key?: unknown; baseUrl?: unknown; saved?: unknown };
    const provider = byokProvider(body.provider);
    if (!provider) return NextResponse.json({ error: "Choose a provider." }, { status: 422, headers });
    const baseUrl = typeof body.baseUrl === "string" && /^https?:\/\//.test(body.baseUrl) ? body.baseUrl : null;

    let key = typeof body.key === "string" ? body.key.trim() : "";
    let effectiveBase = baseUrl;
    if (!key && body.saved === true) {
      const metas = await listByokKeys(user.id);
      const meta = metas.find((m) => m.provider === provider.id);
      if (!meta) return NextResponse.json({ error: "No saved key for that provider." }, { status: 404, headers });
      const { data, error } = await createServiceClient()
        .from("user_api_keys")
        .select("encrypted_key,base_url")
        .eq("user_id", user.id)
        .eq("provider", provider.id)
        .maybeSingle();
      if (error || !data) return NextResponse.json({ error: "Key storage is unavailable." }, { status: 503, headers });
      key = decryptKey(String(data.encrypted_key), user.id, provider.id);
      effectiveBase = effectiveBase ?? ((data.base_url as string | null) ?? null);
    }
    if (!key && provider.id !== "ollama") {
      return NextResponse.json({ error: "Paste a key to test." }, { status: 422, headers });
    }
    const result = await testByokKey(provider.id as ByokProviderId, key, effectiveBase);
    return NextResponse.json(result, { headers });
  } catch {
    return NextResponse.json({ ok: false, message: "Could not run the test. Try again." }, { status: 503, headers });
  }
}
