import { NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";

/**
 * POST /api/services/run — retired.
 *
 * This endpoint used to proxy to the external rostr-platform runtime, which
 * is retired. Skill execution now runs in-app through the Rostr v2 harness:
 *   1. POST /api/harness/runs                  — reserve an entitled run
 *   2. POST /api/harness/runs/{runId}/execute  — execute it (metered, verified)
 * No budget, preview, or credit is touched here.
 */
export async function POST() {
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required. Sign in to run a service." },
      { status: 401 },
    );
  }
  return NextResponse.json(
    {
      error: "endpoint_retired",
      message: "Service runs moved to the in-app harness.",
      reserve: "/api/harness/runs",
      execute: "/api/harness/runs/{runId}/execute",
    },
    { status: 410 },
  );
}
