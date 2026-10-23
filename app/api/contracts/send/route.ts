import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { getESignProvider } from "@/lib/contracts/provider";
import { CONTRACT_SENDING_UNAVAILABLE, getESignTemplate } from "@/lib/contracts/templates";
import { createContractSend } from "@/lib/contracts/send-flow";
import { listContractSends, supabaseContractSendStore } from "@/lib/contracts/sends";

export const runtime = "nodejs";

/**
 * WS10: send a Vault template for signature, and list the artist's sends.
 *
 * Auth is required and every read and write is scoped to the signed-in
 * user. When the e-sign service is not configured (ESIGN_BASE_URL and
 * ESIGN_API_TOKEN unset) POST returns 503 with the honest not-switched-on
 * message and sends nothing. No request is ever sent from here without a
 * signed-in artist asking for it.
 */

const SignerSchema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(200),
  role: z.string().trim().min(1).max(80),
});

const SendSchema = z.object({
  templateSlug: z.string().trim().min(2).max(80),
  signers: z.array(SignerSchema).min(1).max(20),
  trackId: z.string().uuid().nullable().optional(),
  vaultContractId: z.string().uuid().nullable().optional(),
  splitsTotalPercent: z.number().min(0).max(1000).nullable().optional(),
});

export async function GET() {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { sends, ready } = await listContractSends(user.id);
  return NextResponse.json({
    sends: sends.map((s) => ({
      id: s.id,
      templateSlug: s.templateSlug,
      title: s.title,
      status: s.status,
      signedCount: s.signedCount,
      totalCount: s.totalCount,
      splitsTotalPercent: s.splitsTotalPercent,
      stub: s.stub,
      createdAt: s.createdAt,
      signedAt: s.signedAt,
    })),
    ready,
    sendingAvailable: getESignProvider().isAvailable(),
    unavailableMessage: CONTRACT_SENDING_UNAVAILABLE,
  });
}

export async function POST(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Storage is not configured in this environment." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const parsed = SendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed.", details: parsed.error.flatten() }, { status: 422 });
  }
  const template = getESignTemplate(parsed.data.templateSlug);
  if (!template) return NextResponse.json({ error: "Contract template not found." }, { status: 404 });

  const provider = getESignProvider();
  if (!provider.isAvailable()) {
    return NextResponse.json(
      { error: CONTRACT_SENDING_UNAVAILABLE, unavailable: true },
      { status: 503 },
    );
  }

  const store = supabaseContractSendStore();
  if (!store) return NextResponse.json({ error: "Storage is not configured in this environment." }, { status: 503 });

  const result = await createContractSend({
    store,
    provider,
    userId: user.id,
    templateSlug: parsed.data.templateSlug,
    signers: parsed.data.signers,
    trackId: parsed.data.trackId ?? null,
    vaultContractId: parsed.data.vaultContractId ?? null,
    splitsTotalPercent: parsed.data.splitsTotalPercent ?? null,
    newId: () => randomUUID(),
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.message, unavailable: result.unavailable },
      { status: result.unavailable ? 503 : 502 },
    );
  }
  return NextResponse.json({
    success: true,
    stored: result.stored,
    send: {
      id: result.send.id,
      templateSlug: result.send.templateSlug,
      title: result.send.title,
      status: result.send.status,
      signedCount: result.send.signedCount,
      totalCount: result.send.totalCount,
      disclaimer: template.disclaimer,
    },
  });
}
