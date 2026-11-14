import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { guard, NO_STORE } from "@/lib/royalties/http";
import { confirmRun } from "@/lib/royalties/service";

/**
 * The artist's explicit confirmation. Only this route (a signed-in browser
 * session, not the agent, not MCP) can confirm, and only for the exact plan
 * hash they reviewed.
 */
export const dynamic = "force-dynamic";

const Body = z.object({ plan_hash: z.string().regex(/^[a-f0-9]{64}$/), i_confirm: z.literal(true) });

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await guard("royalty-runs");
  if (!g.ok) return g.res;
  let parsed;
  try {
    parsed = Body.safeParse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!parsed.success) return NextResponse.json({ error: "Tick the confirmation box and try again." }, { status: 422 });
  const r = await confirmRun(g.sb, g.userId, params.id, parsed.data.plan_hash);
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json({ confirmed: true, confirmed_at: r.confirmedAt }, { headers: NO_STORE });
}
