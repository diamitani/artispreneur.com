import { NextRequest, NextResponse } from "next/server";
import { getRequestUser, createServiceClient } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { getUserKey } from "@/lib/ai/user-key";
import { listenAndPlan, workDeliverRemember, isSharedFreeModel, classifySkillFreeChain, type PathStep } from "@/lib/artie/path";
import { ARTIE_RUN_BUDGET_MS, ArtieContinue, readArtieResume } from "@/lib/artie/budget";
import { ensureDefaultDesks, recordUserTurn, recordAssistantTurn } from "@/lib/desks/server";
import { getTier } from "@/lib/entitlements";
import { artieWorkerMode, artieWorkerRoute, cfAgentsWorkerConfig } from "@/lib/agents/cf-agents-worker";

export const dynamic = "force-dynamic";
// Hobby kills the isolate at 60s. The handler budgets ARTIE_RUN_BUDGET_MS so
// it can still return a draft, a 202 checkpoint, or a clean error.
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
  const deadline = Date.now() + ARTIE_RUN_BUDGET_MS;
  // Continuation only: a 202 checkpoint names the skill and the models already tried.
  const resume = typeof skill === "string" ? readArtieResume(body as Record<string, unknown>) : { skipModels: [], skipProviders: [] };

  const sb = createServiceClient({ fetchCache: "no-store" });

  // The artist's own key comes first when one is stored; a BYOK store hiccup
  // degrades to the gateway/free chain rather than failing the run.
  let credential = null;
  try { credential = await getUserKey(user.id); } catch { /* degrade */ }

  // Who goes to the agents Worker (ARTIE_VIA_AGENTS_WORKER): paid tiers on
  // its main model, free tier on its house pool when set to "all". BYOK
  // never leaves the app. The tier read fails closed to "free".
  const workerMode = artieWorkerMode();
  const workerCfg = credential || workerMode === "off" ? null : cfAgentsWorkerConfig();
  let tier: string = "free";
  if (workerCfg) { try { tier = await getTier(sb, user.id); } catch { /* free */ } }
  const paidOnWorker = !!workerCfg && tier !== "free";
  const freeOnHouse = !!workerCfg && tier === "free" && workerMode === "all";
  let pastFreeTrial = false;

  // Shared free pool trial: OpenRouter caps free models for the whole account
  // (20 req/min, 50 req/day), so keyless artists get a small trial, then an
  // honest prompt to add their own free key. BYOK artists are never gated, and
  // neither are paid artists or free artists the Worker's house pool serves
  // (the house pool is not the shared pool; past the trial it gets no fallback).
  if (!credential && !paidOnWorker) {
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
    pastFreeTrial = used >= allowance;
    if (pastFreeTrial && !freeOnHouse) {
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
    planned = await listenAndPlan(
      sb, user.id, message, typeof skill === "string" ? skill : undefined,
      (msg, skills) => classifySkillFreeChain(msg, skills, credential, deadline),
    );
  } catch {
    return NextResponse.json({ error: "artie_storage_unavailable" }, { status: 503 });
  }
  // Multi-step or tool-requiring requests (research, web search, several
  // deliverables) exceed the single-shot path: fall through so the adapter
  // sends them to the full /api/chat agent loop, which runs to completion.
  if (planned.multi) {
    return NextResponse.json({
      error: "multi_step_routed_to_chat",
      reason: "That request has more than one step or needs tools; the full agent loop handles it.",
      steps: [...planned.steps, ...steps],
    }, { status: 404 });
  }
  if (!planned.skill) {
    return NextResponse.json({
      error: "no_matching_skill",
      reason: "No enabled skill matches that message. Name one explicitly with the skill field.",
      steps: [...planned.steps, ...steps],
    }, { status: 404 });
  }

  try {
    const route = artieWorkerRoute({ mode: workerMode, tier, ownKey: !!credential, skillSlug: planned.skill.slug, cfg: workerCfg, specWorker: planned.skill.spec?.worker });
    if (freeOnHouse && pastFreeTrial && !route) {
      // This skill has no Worker agent and the shared-pool trial is used.
      return NextResponse.json({ error: "free_trial_exhausted", add_key: "/app/settings/keys#add-key", steps: [...planned.steps, ...steps] }, { status: 402 });
    }
    // Any Worker failure falls back to the in-app draft (OpenRouter free models as backup).
    const worker = route && workerCfg ? { cfg: workerCfg, ...route } : null;
    const result = await workDeliverRemember(sb, user.id, message, planned.memory, planned.skill, planned.team!, [...planned.steps, ...steps], credential, {
      deadline,
      skipModels: resume.skipModels,
      skipProviders: resume.skipProviders,
    }, worker);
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
    if (err instanceof ArtieContinue && planned.skill) {
      return NextResponse.json({
        continue: true,
        skill: planned.skill.slug,
        skipModels: err.skipModels,
        skipProviders: err.skipProviders,
        reason: "The draft did not finish inside this request. Continuing with the next model.",
        steps: [...planned.steps, ...steps],
      }, { status: 202 });
    }
    const message_ = err instanceof Error && err.message === "empty_model_output" ? "empty_model_output" : "worker_failed";
    // Temporary diagnosis surface for the first live runs: error class only,
    // truncated, authed callers only. Remove once the path is proven.
    const debug = err instanceof Error ? `${err.name}: ${err.message}`.slice(0, 300) : String(err).slice(0, 300);
    console.warn(JSON.stringify({ event: "artie_path_failed", debug }));
    return NextResponse.json({ error: message_, debug, steps: [...planned.steps, ...steps] }, { status: 503 });
  }
}
