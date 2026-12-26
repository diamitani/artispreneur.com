import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireVaultUser } from "@/lib/vault/api";
import { readEin, writeEin } from "@/lib/ein/status";

export const dynamic = "force-dynamic";

const Body = z.object({
  action: z.enum(["start", "done", "reset"]),
  source: z.string().max(40).default("app"),
  token: z.string().regex(/^tok_[a-f0-9]{32}$/).optional(),
}).strict();

export async function GET() {
  const auth = await requireVaultUser();
  if ("error" in auth) return auth.error;
  const record = await readEin(auth.sb, auth.user.id);
  return record ? NextResponse.json({ ein: record }) : NextResponse.json({ error: "Couldn't load your EIN progress." }, { status: 503 });
}

/** The artist tells us where they are. No tax number is accepted here, only a secure-form token. */
export async function POST(req: NextRequest) {
  const auth = await requireVaultUser("folders");
  if ("error" in auth) return auth.error;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 422 });
  const out = await writeEin(auth.sb, auth.user.id, parsed.data.action, parsed.data.source, parsed.data.token);
  return out.ok ? NextResponse.json({ ein: out.record }) : NextResponse.json({ error: out.error }, { status: 503 });
}
