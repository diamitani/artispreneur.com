/**
 * POST /api/agent-jobs/callback — the agent runtime reports a finished job.
 *
 * Signed by the Worker (HMAC, audience "app"). This route:
 *   1. settles the spend reserved when the job was queued (real gateway cost
 *      from the job's generation ids; unknown cost keeps the reservation),
 *   2. saves the result (text + file links) to the agent's conversation so it
 *      is there after a reload,
 *   3. logs the run.
 * The Worker retries on non-2xx; the status endpoint works without this.
 */
import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { finishedReplyText } from "@/lib/agent/background";
import type { JobCallbackBody } from "@/lib/agent/job-contract";
import { readSignedJobRequest } from "@/lib/agent/job-auth-server";
import { isUuid, recordAssistantTurn } from "@/lib/desks/server";
import { gatewayCostUsd, settleRunCredits } from "@/lib/credits/server";
import { settlePaidAi } from "@/lib/ai/paid-budget";
import { logRun } from "@/lib/cost";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const signed = await readSignedJobRequest<JobCallbackBody>(req);
  if (!signed.ok) return signed.response;
  const b = signed.body;
  if (typeof b?.jobId !== "string" || typeof b.userId !== "string" || (b.state !== "succeeded" && b.state !== "failed")) {
    return NextResponse.json({ error: "jobId, userId and state are required" }, { status: 400 });
  }
  const meta = b.meta ?? {};
  const result = b.result;
  const usageTotal = (result?.usage.inputTokens ?? 0) + (result?.usage.outputTokens ?? 0);

  // 1. Spend. Never throws past here: a failed settle leaves the conservative reservation.
  try {
    const billing = meta.billing;
    if (billing?.mode === "credits" && billing.reservationId && typeof billing.reserved === "number") {
      const cost = result?.generationIds?.length ? await gatewayCostUsd(result.generationIds) : (usageTotal === 0 && !billing.capAtReserve ? 0 : undefined);
      await settleRunCredits(b.userId, billing.reservationId, billing.reserved, cost, result?.model ?? "agent-job", billing.capAtReserve ? { capAtReserve: true, requireSettlement: true } : undefined);
    } else if (billing?.mode === "tokens" && typeof billing.reservedTokens === "number") {
      await settlePaidAi(b.userId, billing.reservedTokens, usageTotal, billing.reservationId);
    }
  } catch (err) {
    if (meta.billing?.capAtReserve) return NextResponse.json({ error: "retry_credit_settlement" }, { status: 503 });
    console.error("[agent-jobs/callback] settle:", err instanceof Error ? err.message : err);
  }

  // 2. The reply, saved where the artist will see it.
  if (isSupabaseConfigured() && isUuid(meta.conversationId)) {
    try {
      const sb = createServiceClient();
      const { data: conv } = await sb
        .from("desk_conversations")
        .select("id")
        .eq("id", meta.conversationId)
        .eq("user_id", b.userId)
        .maybeSingle();
      if (conv) {
        await recordAssistantTurn(sb, b.userId, meta.conversationId, finishedReplyText({
          title: meta.title,
          state: b.state,
          text: result?.text,
          files: result?.files,
          error: b.error,
        }));
      }
    } catch (err) {
      console.error("[agent-jobs/callback] save reply:", err instanceof Error ? err.message : err);
    }
  }

  // 3. Cost log (same table as chat turns).
  await logRun({
    endpoint: "/api/agent-jobs",
    service: `job:${b.agentKind ?? "main"}`,
    model: result?.model ?? null,
    userId: b.userId,
    tokensIn: result?.usage.inputTokens ?? 0,
    tokensOut: result?.usage.outputTokens ?? 0,
    status: b.state === "succeeded" ? "complete" : "failed",
    inputSummary: {
      jobId: b.jobId,
      steps: result?.steps ?? 0,
      toolCalls: result?.toolCalls ?? 0,
      files: result?.files?.length ?? 0,
      ...(b.error ? { error: b.error.slice(0, 200) } : {}),
    },
  });

  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
