import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { takeToken } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/**
 * POST /api/events — behaviour events for the proactive agent + the Resend
 * nurture campaigns (migration 032, public.agent_events).
 *
 * Auth optional (anonymous pageview / nudge events carry an anon_id).
 * Strictly shaped: whitelisted types, short strings, small flat meta with
 * no PII-shaped keys or values. Fails open with 202 {stored:false} when the
 * table is not there yet — an analytics hiccup must never break the page.
 */

const TYPES = new Set([
  "pageview",
  "nudge_shown",
  "nudge_clicked",
  "nudge_dismissed",
  "quiz_started",
  "quiz_completed",
  "signup_started",
  "chat_trial_started",
  "chat_trial_capped",
  "byok_guide_viewed",
  "chat_cap_reached",
]);

const PII_KEY = /email|ssn|password|token|key|phone|address/i;
const EMAIL_VALUE = /[^\s@]+@[^\s@]+\.[^\s@]+/;

function cleanMeta(raw: unknown): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>).slice(0, 10)) {
    if (PII_KEY.test(k)) continue;
    if (typeof v === "string") {
      if (EMAIL_VALUE.test(v)) continue;
      out[k.slice(0, 40)] = v.slice(0, 120);
    } else if (typeof v === "number" || typeof v === "boolean") {
      out[k.slice(0, 40)] = v;
    }
  }
  return out;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const bucket = await takeToken({ key: `events:${ip}`, capacity: 60, refillPerSecond: 1 });
  if (!bucket.allowed) return NextResponse.json({ stored: false }, { status: 429 });

  let body: { type?: unknown; page?: unknown; anonId?: unknown; meta?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  const type = typeof body.type === "string" ? body.type : "";
  if (!TYPES.has(type)) return NextResponse.json({ error: "Unknown event type." }, { status: 422 });
  const page = typeof body.page === "string" ? body.page.slice(0, 200) : null;
  const anonId = typeof body.anonId === "string" ? body.anonId.slice(0, 64) : null;

  if (!isSupabaseConfigured()) return NextResponse.json({ stored: false }, { status: 202 });
  try {
    const user = await getRequestUser().catch(() => null);
    const { error } = await createServiceClient().from("agent_events").insert({
      user_id: user?.id ?? null,
      anon_id: anonId,
      type,
      page,
      meta: cleanMeta(body.meta),
    });
    if (error) return NextResponse.json({ stored: false }, { status: 202 });
    return NextResponse.json({ stored: true }, { status: 202 });
  } catch {
    return NextResponse.json({ stored: false }, { status: 202 });
  }
}
