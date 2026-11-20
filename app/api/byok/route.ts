import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import {
  byokEncryptionConfigured,
  byokProvider,
  deleteByokKey,
  listByokKeys,
  saveByokKey,
  validateByokBaseUrl,
  type ByokProviderId,
} from "@/lib/byok";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

/**
 * /api/byok — multi-provider bring-your-own-key management (migration 032).
 * Auth required, owner-scoped, same-origin for writes. Keys are stored
 * AES-256-GCM encrypted and NEVER returned — GET returns last4 metadata only.
 */

async function identity(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) return null;
  if (req.method !== "GET" && req.headers.get("origin") !== req.nextUrl.origin) return null;
  return user;
}

export async function GET(req: NextRequest) {
  const user = await identity(req);
  if (!user) return NextResponse.json({ error: "Sign in to manage your keys." }, { status: 401, headers });
  try {
    const keys = await listByokKeys(user.id);
    return NextResponse.json({ keys, encryptionConfigured: byokEncryptionConfigured() }, { headers });
  } catch {
    return NextResponse.json({ error: "Key storage is unavailable. Try later." }, { status: 503, headers });
  }
}

export async function PUT(req: NextRequest) {
  const user = await identity(req);
  if (!user) return NextResponse.json({ error: "Sign in from this site to manage your keys." }, { status: 401, headers });
  const rate = await checkEndpointRateLimit(user.id, "chat");
  if (!rate.allowed) return NextResponse.json({ error: "Wait before trying again." }, { status: 429, headers });
  if (!byokEncryptionConfigured()) {
    return NextResponse.json(
      { error: "Key storage is not configured on this server yet (BYOK_ENCRYPTION_KEY missing). Nothing was stored." },
      { status: 503, headers },
    );
  }
  try {
    const raw = await req.text();
    if (raw.length > 8192) return NextResponse.json({ error: "Request too large." }, { status: 413, headers });
    const body = JSON.parse(raw) as { provider?: unknown; key?: unknown; model?: unknown; baseUrl?: unknown; consent?: unknown; googleEligible?: unknown; paidPrivate?: unknown };
    const provider = byokProvider(body.provider);
    if (body.consent !== true || (provider?.id === "gemini" && body.googleEligible !== true)) return NextResponse.json({ error: "Review and confirm provider data-use terms and Gemini eligibility first." }, { status: 422, headers });
    const key = typeof body.key === "string" ? body.key.trim() : "";
    // Ollama runs keyless on a local/tunnel endpoint; every other provider needs a real key.
    const keyOk = provider?.id === "ollama" ? key.length <= 512 : key.length >= 8 && key.length <= 512 && !/\s/.test(key);
    if (!provider || !keyOk) {
      return NextResponse.json({ error: "Choose a provider and paste a valid key." }, { status: 422, headers });
    }
    const model = typeof body.model === "string" && body.model.trim().length <= 120 ? body.model.trim() : null;
    // SSRF guard (F6): never store a base URL the test/chat fetch paths
    // would refuse (policy in lib/byok-url.ts). A supplied-but-invalid
    // address is a hard 422 rather than a silent drop.
    let baseUrl: string | null = null;
    if (typeof body.baseUrl === "string" && body.baseUrl.trim() !== "") {
      const validation = validateByokBaseUrl(body.baseUrl, provider.id);
      if (!validation.ok) {
        return NextResponse.json(
          { error: "That provider address is not allowed. Use the provider's public https address." },
          { status: 422, headers },
        );
      }
      baseUrl = validation.url;
    }
    await saveByokKey(user.id, provider.id as ByokProviderId, key, { model, baseUrl, contextMode: provider.id === "gemini" && body.paidPrivate === true ? "paid-private" : "restricted" });
    return NextResponse.json({ saved: true, provider: provider.id, last4: key.slice(-4) }, { headers });
  } catch {
    return NextResponse.json({ error: "Could not save the key. Check the input or try later." }, { status: 503, headers });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await identity(req);
  if (!user) return NextResponse.json({ error: "Sign in from this site to manage your keys." }, { status: 401, headers });
  try {
    const provider = byokProvider(req.nextUrl.searchParams.get("provider"));
    if (!provider) return NextResponse.json({ error: "Choose a provider." }, { status: 422, headers });
    await deleteByokKey(user.id, provider.id as ByokProviderId);
    return NextResponse.json({ deleted: true, provider: provider.id }, { headers });
  } catch {
    return NextResponse.json({ error: "Could not delete the key. Try later." }, { status: 503, headers });
  }
}
