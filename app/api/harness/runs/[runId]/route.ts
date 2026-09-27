import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";
import { hubForUser } from "@/lib/rostr/hub";

export const dynamic = "force-dynamic";

// Artispreneur owns this readback. No cross-origin API key or caller-selected
// project/user is accepted. A missing migration or secret fails closed.
export async function GET(_req: NextRequest, { params }: { params: { runId: string } }) {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "authentication_required" }, { status: 401 });
  if (!/^[0-9a-f-]{36}$/i.test(params.runId)) {
    return NextResponse.json({ error: "invalid_run_id" }, { status: 400 });
  }
  try {
    const run = await hubForUser(user.id).getRun("artispreneur", params.runId);
    if (!run) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json(run, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "harness_storage_unavailable" }, { status: 503 });
  }
}
