import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { selectLongRunBackend } from "@/lib/agent/long-run";
import { gatewayCostUsd, settleRunCredits } from "@/lib/credits/server";
import { reconcileArtieIntent } from "@/lib/artie/reconcile";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || process.env.ARTIE_JOB_RECONCILIATION_ENABLED !== "true") {
    return NextResponse.json({ error: "reconciliation_not_enabled" }, { status: 503 });
  }
  const auth = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (auth.length !== expected.length || !timingSafeEqual(auth, expected)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const worker = selectLongRunBackend();
  if (!worker.durable) return NextResponse.json({ error: "job_service_unavailable" }, { status: 503 });
  const { data, error } = await createServiceClient().rpc("artie_open_job_intents", { p_limit: 10 });
  if (error || !Array.isArray(data)) return NextResponse.json({ error: "reconciliation_store_unavailable" }, { status: 503 });
  const counts = { pending: 0, refunded: 0, settled: 0, errors: 0 };
  for (const row of data) {
    try {
      const action = await reconcileArtieIntent(worker, row);
      if (action.state === "pending") { counts.pending++; continue; }
      const cost = action.state === "refund" ? 0 : action.state === "settle" && action.generationIds.length ? await gatewayCostUsd(action.generationIds) : undefined;
      await settleRunCredits(row.user_id, row.reservation_id, row.reserved, cost, action.state === "settle" ? action.model : "agent-job", {
        capAtReserve: true, requireSettlement: true,
      });
      if (action.state === "refund") counts.refunded++; else counts.settled++;
    } catch { counts.errors++; }
  }
  return NextResponse.json(counts, { status: counts.errors ? 503 : 200, headers: { "Cache-Control": "no-store" } });
}
