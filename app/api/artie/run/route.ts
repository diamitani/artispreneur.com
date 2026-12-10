import { NextRequest, NextResponse } from "next/server";
import { getRequestUser, createServiceClient } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { getUserKey } from "@/lib/ai/user-key";
import { listenAndPlan, workDeliverRemember, isSharedFreeModel, teamSystemPrompt, ARTIE_MODEL, type PathStep } from "@/lib/artie/path";
import { ensureDefaultDesks, recordUserTurn, recordAssistantTurn } from "@/lib/desks/server";
import { selectLongRunBackend } from "@/lib/agent/long-run";
import { backgroundReason, backgroundEligible, jobTitle, appBaseUrl, BACKGROUND_SYSTEM_NOTE } from "@/lib/agent/background";
import { jobRunLimits } from "@/lib/agent/limits";
import { getTier } from "@/lib/entitlements";
import { messageLimitFor } from "@/lib/agent/usage";
import { creditsEnabled, settleRunCredits } from "@/lib/credits/server";
import { reservePaidAi, settlePaidAi } from "@/lib/ai/paid-budget";
import { CHAT_RESERVE_TOKENS } from "@/lib/budgets";
import { createHash } from "node:crypto";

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
  const { message, skill } = body as Record<string, unknown>;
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

  // The artist's own key comes first when one is stored; a BYOK store hiccup
  // degrades to the gateway/free chain rather than failing the run.
  let credential = null;
  try { credential = await getUserKey(user.id); } catch { /* degrade */ }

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
    // Long work (EPK builds, file generation, multi-step asks, explicit
    // "background job") leaves the 60-second request: the same team member
    // runs it on the durable backend with their soul + workflow brief, paid
    // gateway only (BYOK keys and the free pool never leave the app). When
    // no durable backend is configured, or the runtime is down, the run
    // continues inline exactly as before.
    const longRun = selectLongRunBackend();
    const bgReason = longRun.durable ? backgroundReason(message) : null;
    // Same paid gate as /api/chat: free-plan artists (daily message limit, no
    // credits) and BYOK keys never touch the paid gateway, inline or queued.
    const tier = await getTier(sb, user.id).catch(() => "free" as const);
    const isFreeTier = Boolean(messageLimitFor(tier)) && !creditsEnabled();
    if (bgReason && backgroundEligible({
      durableBackend: longRun.durable,
      paidGateway: !credential && !isFreeTier && !!process.env.AI_GATEWAY_API_KEY,
      needsVision: false,
      signedIn: true,
    })) {
      const team = planned.team!;
      const title = jobTitle(bgReason, team.name);
      let budget: Awaited<ReturnType<typeof reservePaidAi>> | null = null;
      try {
        const limits = jobRunLimits();
        // Gates before queueing, same shape as /api/chat: a paid budget
        // reservation the completion callback settles at real cost, and a
        // main-desk conversation for the finished reply to land in. No
        // reservation, no job - the run falls back to the inline path.
        budget = await reservePaidAi(user.id, CHAT_RESERVE_TOKENS, {});
        if (!budget.allowed) throw new Error("budget_not_allowed");
        await ensureDefaultDesks(sb, user.id);
        const { data: mainDesk } = await sb.from("desks").select("id").eq("user_id", user.id).eq("kind", "main").maybeSingle();
        let conversationId: string | null = null;
        if (mainDesk) conversationId = await recordUserTurn(sb, user.id, mainDesk.id as string, null, message);
        const { jobId } = await longRun.start({
          userId: user.id,
          agentKind: team.desk,
          skillSlug: planned.skill.slug,
          input: { prompt: message },
          idempotencyKey: `artie:${createHash("sha256").update(`${user.id}:${planned.skill.slug}:${message}`).digest("hex").slice(0, 32)}`,
          run: {
            system: teamSystemPrompt(planned.skill, team, planned.memory) + BACKGROUND_SYSTEM_NOTE,
            messages: [{ role: "user", content: message }],
            model: ARTIE_MODEL,
            maxSteps: limits.maxSteps,
            maxOutputTokens: limits.maxOutputTokens,
            tools: [],
            appBaseUrl: appBaseUrl(process.env, req.url),
          },
          meta: {
            title,
            deskId: mainDesk ? (mainDesk.id as string) : null,
            conversationId,
            skillSlug: planned.skill.slug,
            team: team.id,
            billing: budget.credits && budget.reservationId
              ? { mode: "credits" as const, reservationId: budget.reservationId, reserved: budget.credits.reserved }
              : { mode: "tokens" as const, reservedTokens: CHAT_RESERVE_TOKENS, ...(budget.reservationId ? { reservationId: budget.reservationId } : {}) },
          },
        });
        if (conversationId) {
          await recordAssistantTurn(sb, user.id, conversationId, `${title} queued. I'll post the finished result here. (Job ${jobId})`).catch(() => {});
        }
        const queuedSteps: PathStep[] = [...planned.steps, ...steps, {
          step: "work",
          detail: `${team.name} is running it as a background job (${bgReason.replace("_", " ")}). Progress lands under Jobs; the finished document saves to Files.`,
        }];
        console.log(JSON.stringify({ event: "artie_job_queued", jobId, reason: bgReason, team: team.id }));
        return NextResponse.json({ job_id: jobId, state: "queued", title, skill: planned.skill.slug, team, plan: planned.plan, steps: queuedSteps }, { status: 202 });
      } catch (jobErr) {
        // Queueing failed after a reservation may have been taken: release it
        // in full (actual cost 0) before the inline fallback spends anything.
        if (budget?.allowed && (budget.reservationId || budget.credits)) {
          const release = budget.credits && budget.reservationId
            ? settleRunCredits(user.id, budget.reservationId, budget.credits.reserved, 0, "agent-job")
            : settlePaidAi(user.id, CHAT_RESERVE_TOKENS, 0, budget.reservationId);
          await release.catch((e) => console.warn(JSON.stringify({ event: "artie_job_reservation_release_failed", reason: String(e).slice(0, 120) })));
        }
        console.warn(JSON.stringify({ event: "artie_job_start_failed", reason: String(jobErr).slice(0, 120) }));
        // fall through to the inline path
      }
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
