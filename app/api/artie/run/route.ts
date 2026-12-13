import { NextRequest, NextResponse } from "next/server";
import { getRequestUser, createServiceClient } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { getUserKey } from "@/lib/ai/user-key";
import { listenAndPlan, workDeliverRemember, isSharedFreeModel, classifySkillFreeChain, type PathStep } from "@/lib/artie/path";
import { ensureDefaultDesks, recordUserTurn, recordAssistantTurn } from "@/lib/desks/server";
import { getTier } from "@/lib/entitlements";
import { artieWorkerMode, artieWorkerRoute, cfAgentsWorkerConfig } from "@/lib/agents/cf-agents-worker";
import { cacheSession, contextReceipt, loadArtistContext } from "@/lib/agent/context-engine";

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
      (msg, skills) => classifySkillFreeChain(msg, skills, credential),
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

  // Artist context engine (ARTIE_CONTEXT_ENGINE=on): this artist's approved
  // notes, last sessions and past sessions that match this message. Null when
  // off or unavailable; the run goes on without it.
  const context = await loadArtistContext(sb, user.id, message);
  if (context) planned.steps.push({ step: "listen", detail: contextReceipt(context) });

  try {
    const route = artieWorkerRoute({ mode: workerMode, tier, ownKey: !!credential, skillSlug: planned.skill.slug, cfg: workerCfg });
    if (freeOnHouse && pastFreeTrial && !route) {
      // This skill has no Worker agent and the shared-pool trial is used.
      return NextResponse.json({ error: "free_trial_exhausted", add_key: "/app/settings/keys#add-key", steps: [...planned.steps, ...steps] }, { status: 402 });
    }
    // Any Worker failure falls back to the in-app draft (OpenRouter free models as backup).
    const worker = route && workerCfg ? { cfg: workerCfg, ...route } : null;
    const result = await workDeliverRemember(sb, user.id, message, planned.memory, planned.skill, planned.team!, [...planned.steps, ...steps], credential, worker, context);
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
        await recordAssistantTurn(sb, user.id, convId, reply, {
          source: "artie_run",
          summary: `Artie ran ${planned.skill.name} with ${planned.team!.name}${result.document ? ` and saved ${result.document.file_name}` : ""}`,
          tags: [planned.skill.slug, planned.team!.desk, "artie"],
          whatWorked: [`${planned.skill.name} delivered${result.document ? `: ${result.document.file_name}` : ""} (${result.model})`],
        });
      }
    } catch (historyErr) {
      console.warn(JSON.stringify({ event: "artie_history_save_failed", reason: String(historyErr).slice(0, 120) }));
    }
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message_ = err instanceof Error && (err.message === "empty_model_output" || err.message === "house_model_unavailable") ? err.message : "worker_failed";
    // Temporary diagnosis surface for the first live runs: error class only,
    // truncated, authed callers only. Remove once the path is proven.
    const debug = err instanceof Error ? `${err.name}: ${err.message}`.slice(0, 300) : String(err).slice(0, 300);
    console.warn(JSON.stringify({ event: "artie_path_failed", debug }));
    if (context) {
      await cacheSession(sb, {
        userId: user.id, workspaceId: context.workspaceId, source: "artie_run",
        summary: `Artie could not finish ${planned.skill.name}`, artistSaid: message,
        result: "failed", whatFailed: [message_], tags: [planned.skill.slug, "artie", message_],
      });
    }
    return NextResponse.json({ error: message_, debug, steps: [...planned.steps, ...steps] }, { status: 503 });
  }
}
