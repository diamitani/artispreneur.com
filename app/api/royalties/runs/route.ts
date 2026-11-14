import { NextRequest, NextResponse } from "next/server";
import { guard, NO_STORE } from "@/lib/royalties/http";
import { CreateRunSchema, createRun, listRuns } from "@/lib/royalties/service";

/** POST: build a portal plan (no secrets: tax ID by token only). GET: the artist's runs. */
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const g = await guard("royalty-runs");
  if (!g.ok) return g.res;
  let parsed;
  try {
    parsed = CreateRunSchema.safeParse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!parsed.success) return NextResponse.json({ error: "Check the form.", details: parsed.error.flatten().fieldErrors }, { status: 422 });
  const r = await createRun(g.sb, g.userId, parsed.data);
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 422 });
  return NextResponse.json({ run: r.run, missing: r.missing }, { status: 201, headers: NO_STORE });
}

export async function GET() {
  const g = await guard("royalty-runs");
  if (!g.ok) return g.res;
  return NextResponse.json({ runs: await listRuns(g.sb, g.userId) }, { headers: NO_STORE });
}
