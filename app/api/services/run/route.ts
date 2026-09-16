import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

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

  const rostrUrl = process.env.ROSTR_API_URL;
  const rostrKey = process.env.ROSTR_API_KEY;

  // --- Mock mode: honest stub, no fake execution ---
  if (!rostrUrl || !rostrKey) {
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
      return NextResponse.json(
        { error: `Rostr run failed (${res.status}): ${JSON.stringify(data).slice(0, 300)}` },
        { status: 502 },
      );
    }
    return NextResponse.json({ mock: false, service, result: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: `Could not reach Rostr: ${message}` }, { status: 502 });
  }
}
