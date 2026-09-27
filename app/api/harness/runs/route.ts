import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";
import { hubForUser } from "@/lib/rostr/hub";
import { checkEndpointRateLimit } from "@/lib/rate-limit";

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
  const { goal, agent } = body as Record<string, unknown>;
  if (typeof goal !== "string" || goal.trim().length < 1 || goal.length > 6000 ||
      agent !== "artispreneur-master") {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }
  // Reserving a run is bounded even though no model or credit is spent.
  const rate = checkEndpointRateLimit(user.id, "services-run");
  if (!rate.allowed) return NextResponse.json({ error: "rate_limited" }, {
    status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) },
  });
  // The full entitlement and token-budget gates belong before execution.
  try {
    const run = await hubForUser(user.id).createRun("artispreneur", agent, goal);
    return NextResponse.json({ run_id: run.id, status: run.status }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "harness_storage_unavailable" }, { status: 503 });
  }
}
