import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { runCampaigns } from "@/lib/email/campaigns";

export const dynamic = "force-dynamic";

/**
 * GET /api/cron/resend-nudges — daily behaviour-triggered email run.
 *
 * Protected by CRON_SECRET (Authorization: Bearer <secret>, the Vercel Cron
 * convention, or x-cron-secret). Without CRON_SECRET set the route refuses:
 * an unprotected send endpoint must never exist. ?dry=1 returns the counts
 * it WOULD send, without sending or writing dedupe rows. Sends are
 * mock-safe: without RESEND_API_KEY nothing goes out and nothing is deduped.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured." }, { status: 503 });
  }
  const auth = req.headers.get("authorization");
  const provided = auth?.startsWith("Bearer ") ? auth.slice(7) : req.headers.get("x-cron-secret");
  if (provided !== secret) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }
  const dryRun = req.nextUrl.searchParams.get("dry") === "1";
  try {
    const result = await runCampaigns(createServiceClient(), { dryRun, max: 50 });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Campaign run failed";
    return NextResponse.json({ ok: false, error: message.slice(0, 200) }, { status: 500 });
  }
}
