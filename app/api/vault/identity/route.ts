import { NextRequest, NextResponse } from "next/server";
import { IdentitySchema, requireVaultUser } from "@/lib/vault/api";
import { loadBusinessIdentity, saveBusinessIdentity } from "@/lib/vault/contracts";

export const runtime = "nodejs";

/** The artist's business identity (legal name, company, PRO...) used to pre-fill contracts. */
export async function GET() {
  const auth = await requireVaultUser();
  if ("error" in auth) return auth.error;
  const { identity, ready } = await loadBusinessIdentity(auth.sb, auth.user.id);
  return NextResponse.json({ identity, ready });
}

export async function PUT(req: NextRequest) {
  const auth = await requireVaultUser("vault-contracts");
  if ("error" in auth) return auth.error;
  const parsed = IdentitySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the highlighted fields." }, { status: 422 });
  const ok = await saveBusinessIdentity(auth.sb, auth.user.id, parsed.data);
  if (!ok) return NextResponse.json({ error: "Couldn't save. Apply migration 024 in Supabase, then try again." }, { status: 503 });
  return NextResponse.json({ identity: parsed.data });
}
