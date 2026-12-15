import { sharedModelPrivacyHold } from "@/lib/ai/shared-model-hold";
import { NextRequest, NextResponse } from "next/server";
import { getRequestUser, createServiceClient } from "@/lib/supabase/server";
import { rostrSkill, MUSIC_CONTRACT_FINDER, checkRostrSkillAccess, applySkillContract } from "@/lib/rostr/skills";
import { routeWithJev } from "@/lib/rostr/jev";
import { compileManifest, validateManifest } from "@/lib/rostr/pal";
import { hubForUser } from "@/lib/rostr/hub";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { textWorkerEligible } from "@/lib/rostr/text-worker";

import { aiAllowance } from "@/lib/ai/entitlement";
import { getUserKey } from "@/lib/ai/user-key";
import { routeDeterministic } from "@/lib/rostr/jev";

export const dynamic = "force-dynamic";

/** Reserve a durable, artist-owned run before any model or tool call. This
 * endpoint does not execute work, grant skill access, or spend credits. */
export async function POST(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "authentication_required" }, { status: 401 });
  if (process.env.ARTISPRENEUR_HARNESS_ENABLED !== "true") {
    return NextResponse.json({ error: "harness_not_enabled" }, { status: 503 });
  }
  let body: unknown;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: "invalid_json" }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const { goal, agent, skill } = body as Record<string, unknown>;
  if (typeof goal !== "string" || goal.trim().length < 1 || goal.length > 6000 ||
      agent !== "artispreneur-master" ||
      (skill !== undefined && (typeof skill !== "string" || skill.length > 80))) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }
  // Missing artifacts are distinct from contract review or split-sheet drafting.
  if (skill === MUSIC_CONTRACT_FINDER.id) {
    return NextResponse.json({ error: MUSIC_CONTRACT_FINDER.availability, reason: MUSIC_CONTRACT_FINDER.reason }, { status: 503 });
  }
  if (typeof skill === "string" && !rostrSkill(skill)) {
    return NextResponse.json({ error: "unknown_skill" }, { status: 404 });
  }
  // Reserving a run is bounded even though no worker or user credit is spent.
  const rate = await checkEndpointRateLimit(user.id, "services-run");
  if (!rate.allowed) return NextResponse.json({ error: "rate_limited" }, {
    status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) },
  });
  // Never write a raw responsible-party identifier into the durable run log.
  if (/(?:\b\d{3}[- ]?\d{2}[- ]?\d{4}\b|\b(?:ssn|itin)\s*[:=]\s*\d)/i.test(goal)) {
    return NextResponse.json({ error: "sensitive_identifier_not_accepted" }, { status: 400 });
  }
  let credential;
  try { credential = await getUserKey(user.id); } catch { return NextResponse.json({ error: "byok_store_unavailable" }, { status: 503 }); }
  if (!credential) return sharedModelPrivacyHold();
  if (!credential && process.env.ARTISPRENEUR_BYOK_ENABLED === "true") {
    try { if (!(await aiAllowance(user.id))) return NextResponse.json({ error: "Free AI needs your own key in Settings." }, { status: 402 }); }
    catch { return NextResponse.json({ error: "ai_entitlement_unavailable" }, { status: 503 }); }
  }
  // An explicit skill is gated before any paid model request. For implicit
  // routing, Jev selects a candidate, then the deterministic ledger gates it.
  if (typeof skill === "string" && !credential) {
    try {
      const preflight = await checkRostrSkillAccess(createServiceClient(), user.id, rostrSkill(skill)!);
      if (!preflight.allowed) return NextResponse.json({ error: "skill_not_entitled", upgrade: "/pricing" }, { status: 402 });
    } catch { return NextResponse.json({ error: "entitlement_unavailable" }, { status: 503 }); }
  }
  // Jev is an evaluation signal, not an authorization check. No heuristic fallback.
  const selected = credential ? routeDeterministic(goal, typeof skill === "string" ? skill : undefined) : null;
  const routing = credential ? (selected ? { status: "selected" as const, skill: selected, model: "deterministic" as const } : { status: "ambiguous" as const, reason: "Choose a skill explicitly for BYOK." }) : await routeWithJev(goal, typeof skill === "string" ? skill : undefined);
  if (routing.status !== "selected") {
    return NextResponse.json({ error: "routing_" + routing.status, reason: routing.reason }, { status: 503 });
  }
  try {
    const access = credential ? { allowed: true } : await checkRostrSkillAccess(createServiceClient(), user.id, routing.skill);
    if (!access.allowed) return NextResponse.json({ error: "skill_not_entitled", upgrade: "/pricing" }, { status: 402 });
  } catch { return NextResponse.json({ error: "entitlement_unavailable" }, { status: 503 }); }
  // This endpoint reserves only. It does not consume a preview, token budget,
  // or a purchase credit; execution must re-check and atomically debit them.
  try {
    // Typed PAL criteria travel with the queued record. No skill file is
    // executed, and no model text can widen the hard read-only tool policy.
    const manifest = applySkillContract(compileManifest({
      projectId: "artispreneur", agent: { id: routing.skill.owner ?? agent, name: routing.skill.title,
        systemPrompt: "", skills: [routing.skill.id] }, goal, skillName: routing.skill.id,
      allowedTools: [], maxSteps: 12,
    }), routing.skill);
    validateManifest(manifest);
    const hub = hubForUser(user.id);
    const run = await hub.createRun("artispreneur", agent, goal, routing.skill.id, manifest);
    await hub.checkpoint("artispreneur", run.id, "reserved", { skill: routing.skill.id }).catch(() => undefined);
    // "available" = POST /api/harness/runs/{run_id}/execute will run it now.
    const execution = textWorkerEligible(routing.skill, manifest) ? "available" : "unavailable";
    return NextResponse.json({ run_id: run.id, status: run.status, skill: routing.skill.id, routing_model: routing.model, execution }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "harness_storage_unavailable" }, { status: 503 });
  }
}
