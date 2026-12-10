import { NextRequest, NextResponse } from "next/server";
import { getRequestUser, createServiceClient } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { getUserKey } from "@/lib/ai/user-key";
import { listenAndPlan, workDeliverRemember, isSharedFreeModel, teamSystemPrompt, ARTIE_MODEL, type PathStep } from "@/lib/artie/path";
import { ensureDefaultDesks, recordUserTurn, recordAssistantTurn } from "@/lib/desks/server";
import { selectLongRunBackend } from "@/lib/agent/long-run";
import { backgroundReason, jobTitle, appBaseUrl } from "@/lib/agent/background";
import { getTier } from "@/lib/entitlements";
import { creditsEnabled, ensureGrants, settleRunCredits } from "@/lib/credits/server";
import { createHash } from "node:crypto";
import { ARTIE_JOB_MAX_CREDITS, artieJobId, canQueueArtie, enqueueArtieJob } from "@/lib/artie/queue";

export const dynamic = "force-dynamic";
// One no-tool model call plus file render, inside the 60-second function cap.
export const maxDuration = 60;

const MAX_GOAL = 6000;

/** POST /api/artie/run — walk the Artie path for one message.
 * Body: { message: string, skill?: string }
 * Step 3 (CHECK) lives here: authenticated, rate-limited, model configured.
 * Everything else is lib/artie/path.ts. */
export async function POST(req: NextRequest) {
  const steps: PathStep[] = [];

  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "authentication_required" }, { status: 401 });

  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "invalid_json" }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const { message, skill, background, requestId, approvedMaxCredits } = body as Record<string, unknown>;
  if (typeof message !== "string" || !message.trim() || message.length > MAX_GOAL ||
      (skill !== undefined && (typeof skill !== "string" || !/^[a-z0-9-]{1,80}$/.test(skill)))) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }
  if (/(?:\b\d{3}[- ]?\d{2}[- ]?\d{4}\b|\b(?:ssn|itin)\s*[:=]\s*\d)/i.test(message)) {
    return NextResponse.json({ error: "sensitive_identifier_not_accepted" }, { status: 400 });
  }

  const rate = await checkEndpointRateLimit(user.id, "services-run");
  if (!rate.allowed) return NextResponse.json({ error: "rate_limited" }, {
    status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) },
  });
  if (!process.env.AI_GATEWAY_API_KEY && !process.env.OPENROUTER_API_KEY) return NextResponse.json({ error: "model_not_configured" }, { status: 503 });
  steps.push({ step: "check", detail: "Signed in, within rate limits, model configured. Allowed." });

  const sb = createServiceClient({ fetchCache: "no-store" });

  // A failed BYOK lookup is not proof the artist has no key.
  let credential = null;
  try { credential = await getUserKey(user.id); } catch {
    return NextResponse.json({ error: "byok_store_unavailable" }, { status: 503 });
  }

  // Shared free pool trial: OpenRouter caps free models for the whole account
  // (20 req/min, 50 req/day), so keyless artists get a small trial, then an
  // honest prompt to add their own free key. BYOK artists are never gated.
  if (!credential) {
    const allowance = Math.max(0, Number(process.env.ARTIE_FREE_RUN_ALLOWANCE ?? "2") || 0);
    let used = 0;
    try {
      const { data: priorRuns } = await sb
        .from("agent_runs")
        .select("output")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100);
      used = (priorRuns ?? []).filter((r) => isSharedFreeModel((r as { output?: { model?: string } }).output?.model)).length;
    } catch { /* count unavailable: allow, the chain still fails closed on 429 */ }
    if (used >= allowance) {
      return NextResponse.json({
        error: "free_trial_exhausted",
        reason: `Your ${allowance} free runs on the shared pool are used. Add your own free AI key (Google AI Studio or OpenRouter, both free) and Artie runs on your key with no trial cap.`,
        add_key: "/app/settings/keys#add-key",
        steps,
      }, { status: 402 });
    }
  }

  let planned;
  try {
    planned = await listenAndPlan(sb, user.id, message, typeof skill === "string" ? skill : undefined);
  } catch {
    return NextResponse.json({ error: "artie_storage_unavailable" }, { status: 503 });
  }
  if (!planned.skill) {
    return NextResponse.json({
      error: "no_matching_skill",
      reason: "No enabled skill matches that message. Name one explicitly with the skill field.",
      steps: [...planned.steps, ...steps],
    }, { status: 404 });
  }

  try {
    // Running a paid job requires a separate rollout switch, a paid tier,
    // credits, and an explicit request field. The regular chat does not opt in.
    if (background === true) {
      if (typeof requestId !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(requestId) || approvedMaxCredits !== ARTIE_JOB_MAX_CREDITS) {
        return NextResponse.json({
          error: "artie_credit_approval_required", max_credits: ARTIE_JOB_MAX_CREDITS,
          reason: "A confirmed job holds up to 3 AI credits. The finished draft is saved in Artie chat. No sending or publishing.",
        }, { status: 409 });
      }
      const worker = selectLongRunBackend();
      const reason = backgroundReason(message) ?? "explicit";
      const tier = await getTier(sb, user.id).catch(() => "free" as const);
      if (!canQueueArtie({
        enabled: process.env.ARTIE_BACKGROUND_JOBS_ENABLED === "true" && process.env.ARTIE_JOB_RECONCILIATION_ENABLED === "true",
        creditsEnabled: creditsEnabled(), optedIn: true, keyKnownAbsent: credential === null,
        tier, durable: worker.durable, gateway: !!process.env.AI_GATEWAY_API_KEY,
      })) {
        return NextResponse.json({ error: "artie_background_unavailable" }, { status: 409 });
      }
      const team = planned.team!;
      const title = jobTitle(reason, team.name);
      // Finish all preparation before reserving. Never enqueue without a
      // real, individually identifiable reservation and a result destination.
      await ensureDefaultDesks(sb, user.id);
      const { data: desk } = await sb.from("desks").select("id").eq("user_id", user.id).eq("kind", "main").maybeSingle();
      if (!desk) return NextResponse.json({ error: "artie_history_unavailable" }, { status: 503 });
      const conversationId = await recordUserTurn(sb, user.id, desk.id as string, null, message);
      if (!conversationId) return NextResponse.json({ error: "artie_history_unavailable" }, { status: 503 });
      const run = {
        system: teamSystemPrompt(planned.skill, team, planned.memory),
        messages: [{ role: "user" as const, content: message }],
        model: ARTIE_MODEL, maxSteps: 1, maxOutputTokens: 1500, tools: [],
        appBaseUrl: appBaseUrl(process.env, req.url),
      };
      const normalizedRequestId = requestId.toLowerCase();
      const idempotencyKey = `artie:${normalizedRequestId}`;
      const requestHash = createHash("sha256").update(JSON.stringify([message, planned.skill.slug, ARTIE_JOB_MAX_CREDITS])).digest("hex");
      const expectedJobId = artieJobId(user.id, idempotencyKey);
      await ensureGrants(user.id);
      const enqueueBy = Date.now() + 60_000;
      const { data: reserve, error: reserveError } = await sb.rpc("artie_reserve_job_intent", {
        p_user_id: user.id, p_request_id: normalizedRequestId, p_job_id: expectedJobId,
        p_request_hash: requestHash, p_max: ARTIE_JOB_MAX_CREDITS, p_enqueue_by: new Date(enqueueBy).toISOString(),
      });
      if (reserveError || typeof reserve?.allowed !== "boolean") return NextResponse.json({ error: "artie_budget_unavailable" }, { status: 503 });
      if (!reserve.allowed) return NextResponse.json({ error: reserve.reason === "conflict" ? "artie_request_conflict" : "artie_budget_unavailable" }, { status: reserve.reason === "conflict" ? 409 : 402 });
      if (reserve.repeat === true) return NextResponse.json({
        job_id: expectedJobId, state: "unconfirmed", title, status_url: `/api/agent-jobs/${expectedJobId}`,
      }, { status: 202, headers: { "Cache-Control": "no-store" } });
      if (typeof reserve.reservation_id !== "string" || reserve.reserved !== ARTIE_JOB_MAX_CREDITS) {
        return NextResponse.json({ error: "artie_invalid_reservation" }, { status: 503 });
      }
      const dispatch = await enqueueArtieJob(worker, {
        userId: user.id, agentKind: team.desk, skillSlug: planned.skill.slug, input: { prompt: message },
        idempotencyKey, run,
        meta: {
          title, enqueueBy, deskId: desk.id as string, conversationId, skillSlug: planned.skill.slug, team: team.id,
          billing: { mode: "credits", reservationId: reserve.reservation_id, reserved: reserve.reserved, capAtReserve: true },
        },
      });
      if (dispatch.state === "rejected") {
        await settleRunCredits(user.id, reserve.reservation_id, reserve.reserved, 0, "agent-job", { capAtReserve: true, requireSettlement: true });
        return NextResponse.json({ error: "artie_job_rejected" }, { status: 503 });
      }
      const accepted = dispatch.state === "accepted";
      const jobId = dispatch.jobId;
      if (!accepted) console.warn(JSON.stringify({ event: "artie_job_enqueue_unconfirmed", jobId, reservationId: reserve.reservation_id }));
      // Don't race the completion callback with a second history write.
      return NextResponse.json({
        job_id: jobId, state: accepted ? "queued" : "unconfirmed", title, skill: planned.skill.slug, team,
        status_url: `/api/agent-jobs/${jobId}`,
      }, { status: 202, headers: { "Cache-Control": "no-store" } });
    }
    const result = await workDeliverRemember(sb, user.id, message, planned.memory, planned.skill, planned.team!, [...planned.steps, ...steps], credential);
    // Save the turn into the artist's chat history (main desk) so the run
    // shows in the sidebar like any other chat. History is a convenience:
    // a hiccup here never fails the run.
    try {
      await ensureDefaultDesks(sb, user.id);
      const { data: desk } = await sb.from("desks").select("id").eq("user_id", user.id).eq("kind", "main").maybeSingle();
      if (desk) {
        const convId = await recordUserTurn(sb, user.id, desk.id as string, null, message);
        const reply = [result.plan, result.document?.download_url ? `Your file is ready: ${result.document.download_url}` : ""]
          .filter(Boolean).join("\n\n");
        await recordAssistantTurn(sb, user.id, convId, reply);
      }
    } catch (historyErr) {
      console.warn(JSON.stringify({ event: "artie_history_save_failed", reason: String(historyErr).slice(0, 120) }));
    }
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message_ = err instanceof Error && err.message === "empty_model_output" ? "empty_model_output" : "worker_failed";
    // Temporary diagnosis surface for the first live runs: error class only,
    // truncated, authed callers only. Remove once the path is proven.
    const debug = err instanceof Error ? `${err.name}: ${err.message}`.slice(0, 300) : String(err).slice(0, 300);
    console.warn(JSON.stringify({ event: "artie_path_failed", debug }));
    return NextResponse.json({ error: message_, debug, steps: [...planned.steps, ...steps] }, { status: 503 });
  }
}
