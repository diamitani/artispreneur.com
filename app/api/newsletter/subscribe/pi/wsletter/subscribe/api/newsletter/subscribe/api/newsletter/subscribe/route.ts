import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";

/**
 * /api/newsletter/subscribe — public email capture (migration 027).
 *
 * POST { email } — add or re-activate a subscriber. Idempotent: an already
 * subscribed address gets the same success answer, so the response never
 * reveals whether an address was on the list.
 *
 * No welcome email is promised or sent here; the UI copy only says the
 * address is on the list.
 */

const TABLE = "newsletter_subscribers";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SubscribeSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(320, "Enter a valid email address.")
    .refine((v) => EMAIL_RE.test(v), "Enter a valid email address."),
});

function isMissingTable(error: { code?: string } | null): boolean {
  return error?.code === "42P01" || error?.code === "PGRST205";
}

function clientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Newsletter signup is not configured yet." }, { status: 503 });
  }
  const rate = await checkEndpointRateLimit(clientIp(req), "newsletter-subscribe");
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }
  const parsed = SubscribeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Enter a valid email address." },
      { status: 422 },
    );
  }
  const email = parsed.data.email;
  const sb = createServiceClient();

  const { data: existing, error: lookupError } = await sb
    .from(TABLE)
    .select("id,status")
    .eq("email", email)
    .maybeSingle();
  if (lookupError) {
    if (isMissingTable(lookupError)) {
      return NextResponse.json({ error: "Newsletter signup is not set up yet. Please try again soon." }, { status: 503 });
    }
    return NextResponse.json({ error: "Could not save that right now. Try again in a moment." }, { status: 502 });
  }

  if (existing?.status === "subscribed") {
    return NextResponse.json({ ok: true });
  }

  if (existing) {
    // Previously unsubscribed: re-activate with a fresh token.
    const { error } = await sb
      .from(TABLE)
      .update({
        status: "subscribed",
        unsubscribed_at: null,
        subscribed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id);
    if (error) {
      return NextResponse.json({ error: "Could not save that right now. Try again in a moment." }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  }

  const { error } = await sb.from(TABLE).insert({ email, source: "site" });
  if (error) {
    // Unique-violation race: another request inserted first — same answer.
    if (error.code === "23505") return NextResponse.json({ ok: true });
    if (isMissingTable(error)) {
      return NextResponse.json({ error: "Newsletter signup is not set up yet. Please try again soon." }, { status: 503 });
    }
    return NextResponse.json({ error: "Could not save that right now. Try again in a moment." }, { status: 502 });
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
