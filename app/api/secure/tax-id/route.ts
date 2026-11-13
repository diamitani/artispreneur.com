import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { guard, NO_STORE } from "@/lib/royalties/http";
import { sensitiveEncryptionConfigured } from "@/lib/secure/crypto";
import { SupabaseVaultStore } from "@/lib/secure/store";
import { maskTaxId, validateTaxId } from "@/lib/secure/tax-id";

/**
 * Secure form endpoint for SSN / ITIN / EIN.
 *
 * POST { kind, value, label? } → { token, kind, last4, masked }. The number is
 * validated, encrypted with the app key, stored in Supabase Vault and dropped.
 * It is never logged, never returned and never shown to the agent: the chat
 * and the runner plans only ever hold the token.
 * GET → masked list. DELETE ?token= → removes the Vault secret.
 *
 * Do not add request logging/middleware that records bodies for this path.
 */
export const dynamic = "force-dynamic";

const Body = z.object({ kind: z.enum(["ssn", "itin", "ein"]), value: z.string().max(20), label: z.string().trim().max(60).optional() });

export async function POST(req: NextRequest) {
  const g = await guard("secure-tax-id");
  if (!g.ok) return g.res;
  if (!sensitiveEncryptionConfigured()) return NextResponse.json({ error: "Secure storage isn't set up yet (SENSITIVE_DATA_KEY)." }, { status: 503, headers: NO_STORE });
  let body: z.infer<typeof Body>;
  try {
    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 422, headers: NO_STORE });
    body = parsed.data;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400, headers: NO_STORE });
  }
  const check = validateTaxId(body.kind, body.value);
  body.value = "";
  if (!check.ok || !check.digits || !check.last4) return NextResponse.json({ error: check.error ?? "Invalid number." }, { status: 422, headers: NO_STORE });
  try {
    const meta = await new SupabaseVaultStore(g.sb).put(g.userId, body.kind, check.digits, check.last4, body.label);
    return NextResponse.json({ token: meta.token, kind: meta.kind, last4: meta.last4, masked: maskTaxId(meta.kind, meta.last4) }, { headers: NO_STORE });
  } catch {
    // Never include the error object: drivers can echo parameters.
    console.error("[secure/tax-id] store failed");
    return NextResponse.json({ error: "Secure storage is unavailable (apply migration 046)." }, { status: 503, headers: NO_STORE });
  }
}

export async function GET() {
  const g = await guard("secure-tax-id");
  if (!g.ok) return g.res;
  const items = await new SupabaseVaultStore(g.sb).list(g.userId);
  return NextResponse.json({ items: items.map((i) => ({ ...i, masked: maskTaxId(i.kind, i.last4) })) }, { headers: NO_STORE });
}

export async function DELETE(req: NextRequest) {
  const g = await guard("secure-tax-id");
  if (!g.ok) return g.res;
  const token = req.nextUrl.searchParams.get("token") ?? "";
  if (!/^tok_[a-f0-9]{32}$/.test(token)) return NextResponse.json({ error: "Invalid token." }, { status: 422, headers: NO_STORE });
  const removed = await new SupabaseVaultStore(g.sb).remove(g.userId, token);
  return NextResponse.json({ removed }, { status: removed ? 200 : 404, headers: NO_STORE });
}
