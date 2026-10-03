import { NextResponse } from "next/server";
import { gptContext } from "@/lib/gpt/auth";
import { asIntakeProfile, INTAKE_LABELS, INTAKE_FIELDS } from "@/lib/intake";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/gpt/record — the artist's own profile answers (no email, no billing). */
export async function GET(req: Request) {
  const ctx = await gptContext(req);
  if (ctx instanceof NextResponse) return ctx;
  const { data } = await ctx.sb.from("profiles").select("intake").eq("user_id", ctx.userId).maybeSingle();
  const profile = asIntakeProfile(data?.intake);
  if (!profile) return NextResponse.json({ complete: false, record: {}, note: "The artist has not finished the intake questions yet." });
  const record: Record<string, string> = {};
  for (const f of INTAKE_FIELDS) if (profile[f]) record[INTAKE_LABELS[f]] = profile[f];
  return NextResponse.json({ complete: true, record });
}
