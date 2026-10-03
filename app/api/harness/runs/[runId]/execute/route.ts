import { NextRequest, NextResponse } from "next/server";
import { getRequestUser, createServiceClient } from "@/lib/supabase/server";
import { hubForUser } from "@/lib/rostr/hub";
import { rostrSkill, checkRostrSkillAccess } from "@/lib/rostr/skills";
import { textWorkerEligible, generateReviewDraft } from "@/lib/rostr/text-worker";
import { verifyCompletion } from "@/lib/rostr/verification";
import { logRun } from "@/lib/cost";
import { checkEndpointRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const PROJECT = "artispreneur";

/** One synchronous, no-tool review draft. No preview or purchase credit is consumed;
 * preview-only users are held until an atomic consumption ledger is available. */
export async function POST(_req: NextRequest, { params }: { params: { runId: string } }) {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "authentication_required" }, { status: 401 });
  if (process.env.ARTISPRENEUR_HARNESS_ENABLED !== "true")
    return NextResponse.json({ error: "harness_not_enabled" }, { status: 503 });
  if (!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(params.runId))
    return NextResponse.json({ error: "invalid_run_id" }, { status: 400 });
  const rate = await checkEndpointRateLimit(user.id, "services-run");
  if (!rate.allowed) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  let hub;
  try { hub = hubForUser(user.id); }
  catch { return NextResponse.json({ error: "harness_storage_unavailable" }, { status: 503 }); }
  let run;
  try { run = await hub.getRun(PROJECT, params.runId); }
  catch { return NextResponse.json({ error: "harness_storage_unavailable" }, { status: 503 }); }
  if (!run) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (run.status !== "queued") return NextResponse.json({ error: "run_not_queued", status: run.status }, { status: 409 });
  const task = run.tasks[0];
  const skill = run.skillName ? rostrSkill(run.skillName) : undefined;
  if (!skill || !task?.manifest || !textWorkerEligible(skill, task.manifest) ||
    run.tasks.length !== 1 || run.goal.length > 6000 ||
    task.title !== run.goal || task.manifest.projectId !== PROJECT ||
    task.manifest.goal.toLowerCase().replace(/[.!?:]$/, "") !== run.goal.trim().toLowerCase().replace(/[.!?:]$/, "")) {
    return NextResponse.json({ error: "skill_worker_unavailable" }, { status: 503 });
  }
  try {
    const access = await checkRostrSkillAccess(createServiceClient(), user.id, skill);
    if (!access.allowed) return NextResponse.json({ error: "skill_not_entitled" }, { status: 402 });
    if (access.reason === "preview") return NextResponse.json({ error: "atomic_preview_ledger_required" }, { status: 503 });
  } catch { return NextResponse.json({ error: "entitlement_unavailable" }, { status: 503 }); }
  if (!process.env.AI_GATEWAY_API_KEY) return NextResponse.json({ error: "model_not_configured" }, { status: 503 });
  let claimed;
  try { claimed = await hub.claimRun(PROJECT, run.id); }
  catch { return NextResponse.json({ error: "harness_storage_unavailable" }, { status: 503 }); }
  if (claimed.state === "budget_exhausted") return NextResponse.json({ error: "daily_token_budget_exhausted" }, { status: 429 });
  if (claimed.state === "budget_unavailable") return NextResponse.json({ error: "budget_unavailable" }, { status: 503 });
  if (claimed.state !== "claimed" || claimed.record?.id !== run.id)
    return NextResponse.json({ error: "run_already_claimed" }, { status: 409 });
  try {
    const result = await generateReviewDraft(run.goal, task.manifest);
    // Model output is real execution, not proof of facts or of a Library artifact.
    const receipt = verifyCompletion(run.goal, task.manifest.completionCriteria, []);
    const settled = await hub.settleRun(PROJECT, run.id, task.id, "done", result.text, receipt, result.inputTokens + result.outputTokens);
    if (!settled) return NextResponse.json({ error: "settlement_conflict" }, { status: 409 });
    const persisted = await hub.getRun(PROJECT, run.id);
    if (persisted?.status !== "done" || persisted.tasks[0]?.output !== result.text ||
        persisted.receipt?.complete !== false)
      return NextResponse.json({ error: "readback_not_confirmed", run_id: run.id }, { status: 503 });
    await logRun({ endpoint: "/api/harness/runs/execute", service: skill.id,
      userId: user.id, model: result.model, tokensIn: result.inputTokens,
      tokensOut: result.outputTokens, status: "complete", inputSummary: { runId: run.id } });
    return NextResponse.json({ run_id: run.id, status: persisted.status,
      execution: "model_review_draft", verified_complete: false, output: result.text,
      receipt: persisted.receipt });
  } catch {
    const receipt = verifyCompletion(run.goal, task.manifest.completionCriteria, []);
    try { await hub.settleRun(PROJECT, run.id, task.id, "failed", "Worker execution failed", receipt, 10000); }
    catch { /* The running record remains visible for operator recovery. */ }
    return NextResponse.json({ error: "worker_failed", run_id: run.id }, { status: 503 });
  }
}
