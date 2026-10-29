import { NextRequest, NextResponse } from "next/server";
import { takeToken } from "@/lib/rate-limit";
import { compilePalPlan, confidenceBucket } from "@/lib/intent-router";
import { executePalPlan } from "@/lib/pal-plan";

export const dynamic = "force-dynamic";

/**
 * POST /api/intent: WS7 detection + PAL compile endpoint.
 *
 * Body: { message: string, execute?: boolean, confirmedSlugs?: string[] }
 * Returns the deterministic compile result. When execute is true and the
 * plan needs no clarification, read-only steps run through the existing
 * tool core (lib/pal-plan.ts, which calls lib/mcp/public.ts tools) and
 * consequential steps come back as requires_confirmation unless their
 * slug is listed in confirmedSlugs. No LLM call happens here, ever.
 *
 * Chat wiring: the chat surface calls this on each user message and
 * renders components/intent/PlanCard.tsx for plan and clarification
 * results. Wiring it inside /api/chat itself was left as that one spot
 * on purpose: /api/chat streams through the agent runtime, and bolting
 * plan cards into the stream is a bigger change than this endpoint.
 */
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const bucket = await takeToken({ key: `intent:${ip}`, capacity: 30, refillPerSecond: 0.5 });
  if (!bucket.allowed) return NextResponse.json({ error: "Too many requests." }, { status: 429 });

  let body: { message?: unknown; execute?: unknown; confirmedSlugs?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  const message = typeof body.message === "string" ? body.message.slice(0, 2000) : "";
  if (!message.trim()) return NextResponse.json({ error: "message is required." }, { status: 400 });

  const result = compilePalPlan(message);
  const confirmed = new Set(
    Array.isArray(body.confirmedSlugs) ? body.confirmedSlugs.filter((s): s is string => typeof s === "string") : [],
  );
  const executions =
    body.execute === true && result.kind === "plan" ? executePalPlan(result.plan.steps, { confirmedSlugs: confirmed }) : [];

  return NextResponse.json({
    kind: result.kind,
    plan: result.plan,
    executions,
    events: [
      ...(result.detection.matches.length
        ? [{ type: "intent_detected", meta: { top: result.detection.matches[0].skillSlug, bucket: confidenceBucket(result.detection.matches[0].confidence), count: result.detection.matches.length } }]
        : []),
      ...(result.kind === "plan" ? [{ type: "pal_plan_created", meta: { steps: result.plan.steps.length, bucket: confidenceBucket(result.plan.overallConfidence) } }] : []),
      ...executions.filter((e) => e.status === "executed").map((e) => ({ type: "skill_executed", meta: { skill: e.skillSlug } })),
    ],
  });
}
