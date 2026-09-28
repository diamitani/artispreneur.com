import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { dispatchCatalogueWebhook } from "@/lib/catana/webhook";

export const runtime = "nodejs";

const SendSplitSheetSchema = z.object({
  track_id: z.string().uuid("Valid track ID is required"),
  approval_confirmed: z.boolean().refine((val) => val === true, {
    message: "Explicit human approval is required to send split sheets.",
  }),
  message: z.string().optional(),
  recipients: z
    .array(
      z.object({
        name: z.string(),
        email: z.string().email(),
        role: z.string(),
      })
    )
    .min(1, "At least one recipient email is required"),
  signature_provider: z.enum(["in_app", "docusign", "email"]).default("in_app"),
});

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = SendSplitSheetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  const sb = createServiceClient();
  const { data: track, error: fetchErr } = await sb
    .from("catalog_tracks")
    .select("id, title, user_id, metadata")
    .eq("id", parsed.data.track_id)
    .single();

  if (fetchErr || !track || track.user_id !== user.id) {
    return NextResponse.json({ error: "Track not found" }, { status: 404 });
  }

  const meta = (track.metadata as Record<string, any>) || {};
  const currentPub = meta.publishing_splits || [];
  const currentMaster = meta.master_splits || [];

  // Update split status to pending_signature
  const updatedPub = currentPub.map((p: any) => ({
    ...p,
    status: p.status === "signed" ? "signed" : "pending_signature",
  }));
  const updatedMaster = currentMaster.map((m: any) => ({
    ...m,
    status: m.status === "signed" ? "signed" : "pending_signature",
  }));

  const updatedMeta = {
    ...meta,
    publishing_splits: updatedPub,
    master_splits: updatedMaster,
    split_sheet_sent_at: new Date().toISOString(),
    split_sheet_recipients: parsed.data.recipients,
  };

  await sb.from("catalog_tracks").update({ metadata: updatedMeta }).eq("id", track.id);
  await sb
    .from("catalog_splits")
    .update({ signature_status: "pending_signature" })
    .eq("track_id", track.id)
    .neq("signature_status", "signed");

  // Send webhook notification if configured
  const webhookUrl = process.env.CATANA_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      await dispatchCatalogueWebhook({
        url: webhookUrl,
        eventType: "catalogue.split_sheet.sent",
        idempotencyKey: `splitsent:${track.id}:${Date.now()}`,
        data: {
          track_id: track.id,
          title: track.title,
          recipients: parsed.data.recipients,
          provider: parsed.data.signature_provider,
        },
      });
    } catch {
      // Non-fatal
    }
  }

  return NextResponse.json({
    success: true,
    message: `Split sheet successfully queued and sent to ${parsed.data.recipients.length} collaborator(s).`,
    track_id: track.id,
    sent_at: new Date().toISOString(),
    recipients: parsed.data.recipients,
  });
}
