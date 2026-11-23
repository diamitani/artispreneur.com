import {catalogScopeError} from "@/lib/catana/workspace-safety";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { dispatchCatalogueWebhook } from "@/lib/catana/webhook";
import { checkEndpointRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const WebhookTestSchema = z.object({
  target_url: z.string().url("Valid HTTPS webhook URL is required"),
  event_type: z
    .enum([
      "catalogue.track.ingested",
      "catalogue.recording.updated",
      "catalogue.split_sheet.created",
      "catalogue.split_sheet.sent",
      "catalogue.asset.uploaded",
    ])
    .default("catalogue.recording.updated"),
  track_id: z.string().uuid().optional(),
});

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const rate = await checkEndpointRateLimit(user.id, "catalog-webhook");
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many requests (${rate.window} window). Try again in ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = WebhookTestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  const sb = createServiceClient();
  const scopeError = await catalogScopeError(sb,user.id);
  if (scopeError) return NextResponse.json({error:scopeError.error,code:scopeError.code},{status:scopeError.status});
  let payloadData: Record<string, unknown> = {
    test: true,
    user_id: user.id,
    timestamp: new Date().toISOString(),
  };

  if (parsed.data.track_id) {
    const { data: track } = await sb
      .from("catalog_tracks")
      .select("*")
      .eq("id", parsed.data.track_id)
      .eq("user_id", user.id)
      .single();

    if (track) {
      payloadData = {
        ...payloadData,
        track_id: track.id,
        title: track.title,
        isrc: track.isrc,
        bpm: track.bpm,
        genre: track.primary_genre,
        status: track.status,
        completeness_score: track.completeness_score,
      };
    }
  }

  const result = await dispatchCatalogueWebhook({
    url: parsed.data.target_url,
    eventType: parsed.data.event_type,
    idempotencyKey: `test_wh_${Date.now()}`,
    data: payloadData,
  });

  return NextResponse.json(result);
}
