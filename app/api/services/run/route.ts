import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { logRun, extractRostrCost } from "@/lib/cost";
import { authorizeServiceRun } from "@/lib/entitlements";
import { createServiceClient, getRequestUser } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import {
  checkAndReserveBudget,
  settleTokenUsage,
  SERVICE_RUN_RESERVE_TOKENS,
} from "@/lib/budgets";
import { trackAndFlush } from "@/lib/analytics/posthog-server";

/**
 * POST /api/services/run — executes an artist-development service.
 *
 * Configured: proxies to the Rostr runtime (ROSTR_API_URL, bearer ROSTR_API_KEY).
 * Unconfigured: honest mock describing what would run.
 */

const RunSchema = z.object({
  service: z.string().min(1, "service is required").max(80),
  input: z.record(z.string(), z.unknown()).default({}),
});

export async function POST(req: NextRequest) {
  // --- Phase 0 hardening (item 2): auth + rate limits + per-user budget ---
  // Insertion anchor: top of the handler only. Sibling worker (item 1)
  // owns cost logging at the end — do not touch below.
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required. Sign in to run a service." },
      { status: 401 },
    );
  }
  const rate = await checkEndpointRateLimit(user.id, "services-run");
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit exceeded (${rate.window} window). Try again in ${rate.retryAfterSeconds}s.`,
      },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }
  const budget = await checkAndReserveBudget(user.id, SERVICE_RUN_RESERVE_TOKENS);
  if (!budget.allowed) {
    if (budget.storeError) {
      return NextResponse.json(
        {
          error:
            "Spending controls are temporarily unavailable, so this is paused rather than risking unbudgeted spend. Try again in a few minutes.",
        },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "Daily token budget exhausted. Your budget resets tomorrow." },
      { status: 429 },
    );
  }

  let parsed;
  try {
    parsed = RunSchema.safeParse(await req.json());
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }
  const { service, input } = parsed.data;

  // --- Entitlement gate: purchase / subscription / preview ---
  // Placed after body parsing (needs the service slug) and before any work
  // or cost attribution. Phase 0 auth/rate-limit/budget above untouched.
  let gate: Awaited<ReturnType<typeof authorizeServiceRun>>;
  try {
    gate = await authorizeServiceRun(createServiceClient(), user.id, service);
  } catch {
    // createServiceClient throws when Supabase is unconfigured — deny, same
    // as every other entitlement failure path.
    gate = { allowed: false, reason: "none", previewsLeft: 0 };
  }
  if (!gate.allowed) {
    return NextResponse.json(
      {
        error: "This service needs a purchase, an All-Access subscription, or a free preview.",
        upgrade: "/pricing",
        previewsLeft: 0,
      },
      { status: 402 },
    );
  }

  // Resolve the user at the end of the handler, for cost attribution.
  const reqUser = await getRequestUser();

  const rostrUrl = process.env.ROSTR_API_URL;
  const rostrKey = process.env.ROSTR_API_KEY;

  // --- Mock mode: honest stub, no fake execution ---
  if (!rostrUrl || !rostrKey) {
    // Phase 0 cost instrumentation: mock runs write a zero-cost row.
    await logRun({
      endpoint: "/api/services/run",
      service,
      userId: reqUser?.id ?? null,
      tokensIn: 0,
      tokensOut: 0,
      rostrCostUsd: null,
      mock: true,
      status: "complete",
      inputSummary: { service, inputKeys: Object.keys(input ?? {}) },
    });
    // Mock consumed nothing — release the reservation.
    await settleTokenUsage(user.id, SERVICE_RUN_RESERVE_TOKENS, 0);
    await trackAndFlush(user.id, "service_run_completed", { service, mock: true });
    return NextResponse.json({
      mock: true,
      message:
        `Mock mode — Rostr is not configured, so the "${service}" service was not executed. ` +
        `With ROSTR_API_URL + ROSTR_API_KEY set, this would run the ${service} service on the Rostr runtime ` +
        `with the provided input, pulling catalog context for the artist.`,
      wouldRun: { service, input },
    });
  }

  // --- Live mode: proxy to Rostr ---
  try {
    const res = await fetch(rostrUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${rostrKey}`,
      },
      body: JSON.stringify({ service, input }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      // Phase 0 cost instrumentation: failed Rostr runs get a row too.
      await logRun({
        endpoint: "/api/services/run",
        service,
        userId: reqUser?.id ?? null,
        tokensIn: 0,
        tokensOut: 0,
        rostrCostUsd: extractRostrCost(data),
        status: "failed",
        inputSummary: { service, rostrStatus: res.status },
      });
      // Rostr runs consume no gateway tokens — release the reservation
      // (their cost is tracked separately in USD via rostrCostUsd).
      await settleTokenUsage(user.id, SERVICE_RUN_RESERVE_TOKENS, 0);
      return NextResponse.json(
        { error: `Rostr run failed (${res.status}): ${JSON.stringify(data).slice(0, 300)}` },
        { status: 502 },
      );
    }
    // Phase 0 cost instrumentation: per-run row with the Rostr call cost.
    await logRun({
      endpoint: "/api/services/run",
      service,
      userId: reqUser?.id ?? null,
      tokensIn: 0,
      tokensOut: 0,
      rostrCostUsd: extractRostrCost(data),
      status: "complete",
      inputSummary: { service, inputKeys: Object.keys(input ?? {}) },
    });
    // Rostr runs consume no gateway tokens — release the reservation
    // (their cost is tracked separately in USD via rostrCostUsd).
    await settleTokenUsage(user.id, SERVICE_RUN_RESERVE_TOKENS, 0);
    await trackAndFlush(user.id, "service_run_completed", { service, mock: false });
    return NextResponse.json({ mock: false, service, result: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    // Phase 0 cost instrumentation: unreachable-Rostr runs get a row too.
    await logRun({
      endpoint: "/api/services/run",
      service,
      userId: reqUser?.id ?? null,
      tokensIn: 0,
      tokensOut: 0,
      status: "failed",
      inputSummary: { service, error: message.slice(0, 200) },
    });
    // Failed run consumed nothing — release the reservation.
    await settleTokenUsage(user.id, SERVICE_RUN_RESERVE_TOKENS, 0);
    return NextResponse.json({ error: `Could not reach Rostr: ${message}` }, { status: 502 });
  }
}
