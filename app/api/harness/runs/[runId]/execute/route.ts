import { sharedModelPrivacyHold } from "@/lib/ai/shared-model-hold";
import { NextRequest, NextResponse } from "next/server";
import { getRequestUser, createServiceClient } from "@/lib/supabase/server";
import { hubForUser, type CheckpointPhase, type ClaimState } from "@/lib/rostr/hub";
import { rostrSkill, checkRostrSkillAccess } from "@/lib/rostr/skills";
import { textWorkerEligible, generateReviewDraft, RUN_TOKEN_RESERVATION } from "@/lib/rostr/text-worker";
import { verifyCompletion, checkDraft } from "@/lib/rostr/verification";
import { getProduct, DEFAULT_PREVIEW_QUOTA } from "@/lib/products";
import { logRun } from "@/lib/cost";
import { checkEndpointRateLimit } from "@/lib/rate-limit";

import { getUserKey } from "@/lib/ai/user-key";
import { aiAllowance } from "@/lib/ai/entitlement";
import { providerError } from "@/lib/ai/provider";
import { cfAgentsWorkerConfig, runWorkerAgent, workerAgentForSkill, WorkerAgentError } from "@/lib/agents/cf-agents-worker";

export const dynamic = "force-dynamic";
// Synchronous by design: one no-tool model call inside the 60-second
// function cap. Long-running, resumable execution waits for durable workflows.
export const maxDuration = 60;
const PROJECT = "artispreneur";

/** One synchronous, no-tool review draft, metered and verified.
 * Free and subscription runs claim the run's token reservation; preview runs
 * also consume one preview in the same DB transaction (refunded on failure).
 * Every phase is checkpointed to rostr_run_steps and every executed run
 * writes one rostr_usage_ledger row. */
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
  const runId = run.id;
  // Checkpoints are observability: a failed write never blocks or fails a run.
  const mark = (phase: CheckpointPhase, detail: Record<string, unknown> = {}) =>
    hub.checkpoint(PROJECT, runId, phase, detail).catch(() => undefined);

  let credential;
  try { credential = await getUserKey(user.id); } catch { return NextResponse.json({ error: "byok_store_unavailable" }, { status: 503 }); }
  if (!credential) return sharedModelPrivacyHold();
  if (!credential && process.env.ARTISPRENEUR_BYOK_ENABLED === "true") {
    try { if (!(await aiAllowance(user.id))) return NextResponse.json({ error: "Free AI needs your own key in Settings." }, { status: 402 }); }
    catch { return NextResponse.json({ error: "ai_entitlement_unavailable" }, { status: 503 }); }
  }
  let access;
  try { access = credential ? { allowed: true, reason: "free" as const } : await checkRostrSkillAccess(createServiceClient(), user.id, skill); }
  catch { return NextResponse.json({ error: "entitlement_unavailable" }, { status: 503 }); }
  // Unpaid: refuse before any model call, claim, or partial output.
  if (!access.allowed || access.reason === "none")
    return NextResponse.json({ error: "skill_not_entitled", upgrade: "/pricing" }, { status: 402 });
  const entitlement = access.reason;
  if (!credential && !process.env.AI_GATEWAY_API_KEY) return NextResponse.json({ error: "model_not_configured" }, { status: 503 });
  await mark("entitled", { reason: entitlement });

  let claimed: { state: ClaimState; record?: { id: string } };
  try {
    if (credential) {
      claimed = await hub.claimRunByok(PROJECT, runId);
    } else if (entitlement === "preview") {
      const product = getProduct(skill.id);
      if (!product) return NextResponse.json({ error: "skill_not_entitled", upgrade: "/pricing" }, { status: 402 });
      claimed = await hub.claimRunWithPreview(PROJECT, runId, product.slug, DEFAULT_PREVIEW_QUOTA);
    } else {
      claimed = await hub.claimRun(PROJECT, runId);
    }
  } catch {
    return NextResponse.json({ error: entitlement === "preview" ? "preview_ledger_unavailable" : "harness_storage_unavailable" }, { status: 503 });
  }
  if (claimed.state === "preview_exhausted") return NextResponse.json({ error: "skill_not_entitled", upgrade: "/pricing" }, { status: 402 });
  if (claimed.state === "budget_exhausted") return NextResponse.json({ error: "daily_token_budget_exhausted" }, { status: 429 });
  if (claimed.state === "budget_unavailable") return NextResponse.json({ error: "budget_unavailable" }, { status: 503 });
  if (claimed.state !== "claimed" || claimed.record?.id !== runId)
    return NextResponse.json({ error: "run_already_claimed" }, { status: 409 });
  await mark("claimed", { entitlement, reservedTokens: credential ? 0 : RUN_TOKEN_RESERVATION });

  const criteria = task.manifest.completionCriteria;
  try {
    await mark("model_started");
    // Cloudflare agents Worker (cloudflare/), behind CF_AGENTS_WORKER_ENABLED:
    // entitlement is already checked and the run claimed above, so the Worker
    // gets a one-time ticket for exactly this agent, artist and skill. BYOK
    // runs never leave the app. Any Worker failure falls back to the in-app
    // draft below, so turning the flag on can't break a run.
    const workerCfg = credential ? null : cfAgentsWorkerConfig();
    const workerAgent = workerAgentForSkill(skill.id, workerCfg);
    let result: Awaited<ReturnType<typeof generateReviewDraft>> | null = null;
    let backend: "cloudflare_agents" | "inline" = "inline";
    let workerRunId: string | undefined;
    if (workerCfg && workerAgent) {
      try {
        const w = await runWorkerAgent(workerCfg, { agent: workerAgent, skill: skill.id, artistId: user.id, facts: run.goal });
        const text = w.draft.trim().slice(0, 12000);
        if (!text) throw new WorkerAgentError(200, "empty_draft");
        // The Worker does not report token usage yet: record 0 and settle the full reservation below.
        result = { text, model: `cloudflare/${w.model || workerAgent}`, inputTokens: 0, outputTokens: 0 };
        backend = "cloudflare_agents";
        workerRunId = w.runId;
      } catch (err) {
        const code = err instanceof WorkerAgentError ? `${err.status} ${err.code}` : "client_error";
        console.warn(JSON.stringify({ event: "cf_agents_worker_fallback", agent: workerAgent, skill: skill.id, code }));
      }
    }
    if (!result) result = await generateReviewDraft(run.goal, task.manifest, credential);
    const tokens = result.inputTokens + result.outputTokens;
    const settleTokens = backend === "cloudflare_agents" ? RUN_TOKEN_RESERVATION : Math.min(tokens, RUN_TOKEN_RESERVATION);
    await mark("model_finished", { model: result.model, tokensIn: result.inputTokens, tokensOut: result.outputTokens, backend, ...(workerRunId ? { workerRunId } : {}) });
    // Model output is real execution, not proof of facts or of a Library
    // artifact. Deterministic checks run against the exact stored output;
    // human review stays unverified, so the receipt is never complete.
    const checks = checkDraft(run.goal, result.text, criteria, `rostr_runs:${runId}:tasks/0/output`);
    const receipt = verifyCompletion(run.goal, criteria, checks);
    await mark("verified", { complete: receipt.complete, rejected: receipt.rejected, unverified: receipt.unverified });
    const settled = credential ? await hub.settleRunByok(PROJECT, runId, task.id, "done", result.text, receipt) : await hub.settleRun(PROJECT, runId, task.id, "done", result.text, receipt,
      settleTokens);
    if (!settled) return NextResponse.json({ error: "settlement_conflict" }, { status: 409 });
    const persisted = await hub.getRun(PROJECT, runId);
    if (persisted?.status !== "done" || persisted.tasks[0]?.output !== result.text ||
        persisted.receipt?.complete !== false)
      return NextResponse.json({ error: "readback_not_confirmed", run_id: runId }, { status: 503 });
    await mark("settled", { status: "done" });
    await hub.recordUsage(PROJECT, { runId, skill: skill.id, model: result.model,
      tokensIn: result.inputTokens, tokensOut: result.outputTokens, status: "done", entitlement })
      .catch(() => undefined);
    await logRun({ endpoint: "/api/harness/runs/execute", service: skill.id,
      userId: user.id, model: result.model, tokensIn: result.inputTokens,
      tokensOut: result.outputTokens, status: "complete", inputSummary: { runId, entitlement } });
    return NextResponse.json({ run_id: runId, status: persisted.status,
      execution: "model_review_draft", backend, ...(workerRunId ? { worker_run_id: workerRunId } : {}),
      verified_complete: persisted.receipt.complete,
      entitlement, output: result.text, receipt: persisted.receipt });
  } catch (error) {
    const receipt = verifyCompletion(run.goal, criteria, []);
    try { if (credential) await hub.settleRunByok(PROJECT, runId, task.id, "failed", "Worker execution failed", receipt); else await hub.settleRun(PROJECT, runId, task.id, "failed", "Worker execution failed", receipt, RUN_TOKEN_RESERVATION); }
    catch { /* The running record remains visible for operator recovery. */ }
    await mark("failed", { previewRefunded: entitlement === "preview" });
    await hub.recordUsage(PROJECT, { runId, skill: skill.id, model: null,
      tokensIn: 0, tokensOut: 0, status: "failed", entitlement }).catch(() => undefined);
    const safe = credential ? providerError(error) : { status: 503, message: "worker_failed" };
    return NextResponse.json({ error: safe.message, run_id: runId }, { status: safe.status });
  }
}
