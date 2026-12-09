import { NextRequest, NextResponse } from "next/server";
import { getRequestUser, createServiceClient } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { getUserKey } from "@/lib/ai/user-key";
import { listenAndPlan, workDeliverRemember, type PathStep } from "@/lib/artie/path";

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
    const result = await workDeliverRemember(sb, user.id, message, planned.memory, planned.skill, [...planned.steps, ...steps], credential);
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
