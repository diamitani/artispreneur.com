import { NextRequest, NextResponse } from "next/server";
import { handleContractWebhook } from "@/lib/contracts/send-flow";
import {
  markVaultContractSigned,
  serviceClientOrNull,
  supabaseContractSendStore,
  supabaseSpineWriter,
} from "@/lib/contracts/sends";

export const runtime = "nodejs";

/**
 * WS10 completion webhook for the e-sign provider.
 *
 * Signature verification is HMAC-SHA256 over the raw body against
 * ESIGN_WEBHOOK_SECRET, checked in lib/contracts/provider.ts. It fails
 * closed: when the secret is unset, or the signature is missing or wrong,
 * the route returns 401 and changes nothing.
 *
 * On a verified completion: the contract_sends row is marked signed with
 * the signed PDF reference and audit trail, the linked Vault contract is
 * marked signed, and catalog_splits for the track move to signed.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.ESIGN_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 401 });
  }
  const store = supabaseContractSendStore();
  const sb = serviceClientOrNull();
  if (!store || !sb) {
    return NextResponse.json({ error: "Storage is not configured in this environment." }, { status: 503 });
  }

  const rawBody = await req.text();
  const signature =
    req.headers.get("x-esign-signature") ?? req.headers.get("x-docuseal-signature");

  const result = await handleContractWebhook({
    store,
    rawBody,
    signature,
    secret,
    spine: supabaseSpineWriter(sb),
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.message }, { status: result.status });
  }
  if (result.action === "signed" && result.send) {
    await markVaultContractSigned(sb, result.send);
  }
  return NextResponse.json({ ok: true, action: result.action, spineUpdated: result.spineUpdated });
}
