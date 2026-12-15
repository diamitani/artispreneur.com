import { sharedModelPrivacyHold } from "@/lib/ai/shared-model-hold";
import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const MAX_GOAL = 6000;

export async function POST(req: NextRequest) {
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
  return sharedModelPrivacyHold("This Artie route is paused to protect artist data. Use Ask Artie with your own key.");
}
