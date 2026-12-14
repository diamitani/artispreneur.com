/**
 * The run engine. One honest execution path, "single-pass draft":
 *
 *   validate -> claim ticket nonce -> one model call -> deterministic checks
 *   -> persist receipt -> wait for the artist's approval
 *
 * It never reports a run as complete on its own: the human-review criterion
 * (AGENTS.md rule 4) only passes through approveRun(), driven by the artist.
 */
import { checkDraft, verifyCompletion } from "../../../lib/rostr/verification";
import { ModelError } from "./model";
import { buildSystemPrompt, buildUserPrompt } from "./prompt";
import type { AgentDef, CheckRecord, EngineDeps, EngineResult, RunRecord, RunRequest } from "./types";

export const HUMAN_REVIEW_CRITERION = "Artist reviews and approves the draft before using it";
export const MAX_FACTS_CHARS = 20_000;
export const MAX_GOAL_CHARS = 2_000;

export interface RunContext {
  artistHash: string;
  traceId: string;
  /** The ticket nonce; consumed exactly once. */
  nonce: string;
}

function reject(
  deps: EngineDeps, ctx: Pick<RunContext, "traceId" | "artistHash">,
  status: number, error: string, message: string, extra: Record<string, unknown> = {},
): EngineResult {
  deps.emit("agent.run.rejected", {
    agent: deps.agent.id, reason: error, status, trace_id: ctx.traceId, artist_hash: ctx.artistHash, ...extra,
  });
  return { ok: false, status, error, message };
}

function receiptOf(agent: AgentDef, run: RunRecord) {
  const receipt = verifyCompletion(`${agent.id}: ${run.skill}`, agent.completionCriteria, run.checks);
  return { complete: receipt.complete, checks: receipt.checks, unverified: receipt.unverified, rejected: receipt.rejected };
}

function view(deps: EngineDeps, run: RunRecord): Record<string, unknown> {
  return {
    run_id: run.runId, agent: run.agent, skill: run.skill, status: run.status,
    draft: run.draft, receipt: receiptOf(deps.agent, run), trace_id: run.traceId, model: run.model,
  };
}

export async function executeRun(deps: EngineDeps, req: RunRequest, ctx: RunContext): Promise<EngineResult> {
  const { agent } = deps;
  const started = deps.now();
  if (!agent.completionCriteria.includes(HUMAN_REVIEW_CRITERION) || agent.allowedTools.length > 0) {
    // Defense in depth: build-time validation should make this unreachable.
    return reject(deps, ctx, 500, "service_unconfigured", "Agent contract is invalid.");
  }
  const skill = agent.skills.find((s) => s.id === req.skill);
  if (!skill) return reject(deps, ctx, 404, "unknown_skill", `Unknown skill "${String(req.skill)}" for ${agent.id}.`);
  if (typeof req.facts !== "string" || !req.facts.trim()) {
    return reject(deps, ctx, 422, "facts_required",
      "No artist facts supplied. Agents only draft from facts the artist provides, so there is nothing to draft yet.", { skill: skill.id });
  }
  if (req.facts.length > MAX_FACTS_CHARS || (req.goal !== undefined && (typeof req.goal !== "string" || req.goal.length > MAX_GOAL_CHARS))) {
    return reject(deps, ctx, 400, "bad_request", "facts or goal too long.", { skill: skill.id });
  }
  if (skill.maturity !== "playbook") {
    return reject(deps, ctx, 501, "skill_not_ready",
      skill.maturity === "needs-tools"
        ? `${skill.name} needs a tool that is not built yet (${skill.blockedBy}). ${agent.name} will not run it without one, because it would have to invent the results.`
        : `${skill.name} is still a generic template without a real playbook, so ${agent.name} will not run it.`, { skill: skill.id });
  }
  if (!deps.store.claimNonce(ctx.nonce, deps.now())) {
    return reject(deps, ctx, 409, "ticket_replayed", "This ticket was already used.", { skill: skill.id });
  }

  const runId = deps.uuid();
  const goal = (req.goal ?? "").trim() || `Run the ${skill.name} skill.`;
  const model = deps.env.pinModel ? deps.env.defaultModel : (agent.model ?? deps.env.defaultModel);
  const base = {
    runId, agent: agent.id, skill: skill.id, artistHash: ctx.artistHash, goal, facts: req.facts,
    traceId: ctx.traceId, model, createdAt: started,
  };
  deps.emit("agent.run.requested", {
    run_id: runId, agent: agent.id, skill: skill.id, artist_hash: ctx.artistHash, trace_id: ctx.traceId,
    goal_chars: goal.length, facts_chars: req.facts.length,
  });

  const system = buildSystemPrompt(agent, skill);
  const user = buildUserPrompt(goal, req.facts);
  const modelStart = deps.now();
  let text: string;
  let promptTokens: number | undefined;
  let completionTokens: number | undefined;
  try {
    const out = await deps.model({ model, system, user, metadata: { agent: agent.id, skill: skill.id, run_id: runId } });
    text = out.text;
    promptTokens = out.promptTokens;
    completionTokens = out.completionTokens;
    deps.emit("agent.model.call", {
      run_id: runId, agent: agent.id, model, ok: true, latency_ms: deps.now() - modelStart,
      input_chars: system.length + user.length, output_chars: text.length, trace_id: ctx.traceId,
      ...(promptTokens !== undefined ? { prompt_tokens: promptTokens } : {}),
      ...(completionTokens !== undefined ? { completion_tokens: completionTokens } : {}),
    });
  } catch (err) {
    const code = err instanceof ModelError ? err.code : "model_http_error";
    const latency = deps.now() - modelStart;
    deps.emit("agent.model.call", {
      run_id: runId, agent: agent.id, model, ok: false, latency_ms: latency,
      input_chars: system.length + user.length, output_chars: 0, trace_id: ctx.traceId,
    });
    deps.store.insertRun({ ...base, status: "failed", draft: "", checks: [], errorCode: code, updatedAt: deps.now() });
    deps.emit("agent.run.failed", {
      run_id: runId, agent: agent.id, skill: skill.id, error_code: code,
      duration_ms: deps.now() - started, trace_id: ctx.traceId, model_latency_ms: latency,
    });
    return { ok: false, status: 502, error: code, message: "The model call failed. Nothing was drafted; try again.", runId };
  }

  const evidenceId = `run:${runId}`;
  const checks: CheckRecord[] = checkDraft(req.facts, text, agent.completionCriteria, evidenceId);
  const passed = checks.filter((c) => c.state === "passed").length;
  const failed = checks.filter((c) => c.state === "failed").length;
  const notRun = agent.completionCriteria.length - passed - failed;
  deps.emit("agent.run.verified", {
    run_id: runId, agent: agent.id, skill: skill.id, passed, failed, not_run: notRun, trace_id: ctx.traceId,
  });

  const run: RunRecord = {
    ...base, status: failed ? "verification_failed" : "draft_pending_review", draft: text, checks, errorCode: null,
    updatedAt: deps.now(),
  };
  deps.store.insertRun(run);
  deps.emit("agent.run.completed", {
    run_id: runId, agent: agent.id, skill: skill.id, status: run.status, duration_ms: deps.now() - started,
    trace_id: ctx.traceId, model_latency_ms: deps.now() - modelStart,
    checks_failed: failed,
    ...(promptTokens !== undefined ? { prompt_tokens: promptTokens } : {}),
    ...(completionTokens !== undefined ? { completion_tokens: completionTokens } : {}),
  });
  return { ok: true, status: 201, body: view(deps, run) };
}

/** The artist approves a draft. This is the only path to the human-review check. */
export function approveRun(deps: EngineDeps, runId: string, ctx: Pick<RunContext, "traceId" | "artistHash" | "nonce">): EngineResult {
  const run = deps.store.getRun(runId);
  if (!run || run.agent !== deps.agent.id) return reject(deps, ctx, 404, "run_not_found", "No such run.", { run_id: runId });
  if (!deps.store.claimNonce(ctx.nonce, deps.now())) return reject(deps, ctx, 409, "ticket_replayed", "This ticket was already used.");
  if (run.status !== "draft_pending_review") {
    return reject(deps, ctx, 409, "not_approvable",
      run.status === "verification_failed"
        ? "This draft failed the fact checks. Fix the facts and run it again; it cannot be approved."
        : `A ${run.status} run cannot be approved.`, { run_id: runId });
  }
  const now = deps.now();
  const checks = run.checks.filter((c) => c.criterion !== HUMAN_REVIEW_CRITERION);
  checks.push({ criterion: HUMAN_REVIEW_CRITERION, state: "passed", kind: "human_review", evidenceId: `approval:${runId}` });
  const approved: RunRecord = { ...run, status: "approved", checks, updatedAt: now };
  deps.store.updateRun(approved);
  deps.store.insertApproval(runId, now);
  deps.emit("agent.run.approved", { run_id: runId, agent: deps.agent.id, trace_id: ctx.traceId, artist_hash: ctx.artistHash });
  return { ok: true, status: 200, body: view(deps, approved) };
}

export function readRun(deps: EngineDeps, runId: string, ctx: Pick<RunContext, "traceId" | "artistHash">): EngineResult {
  const run = deps.store.getRun(runId);
  if (!run || run.agent !== deps.agent.id) return reject(deps, ctx, 404, "run_not_found", "No such run.", { run_id: runId });
  return { ok: true, status: 200, body: view(deps, run) };
}
