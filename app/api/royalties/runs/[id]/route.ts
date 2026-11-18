import { NextResponse } from "next/server";
import { guard, NO_STORE } from "@/lib/royalties/http";
import { getRun, publicRun } from "@/lib/royalties/service";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const g = await guard("royalty-runs");
  if (!g.ok) return g.res;
  const run = await getRun(g.sb, g.userId, params.id);
  if (!run) return NextResponse.json({ error: "Run not found." }, { status: 404 });
  const { data: audit } = await g.sb.from("royalty_audit_log").select("event,detail,created_at").eq("run_id", run.id).eq("user_id", g.userId).order("id", { ascending: true }).limit(200);
  return NextResponse.json({ run: publicRun(run), audit: audit ?? [] }, { headers: NO_STORE });
}
