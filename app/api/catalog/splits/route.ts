import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import {
  validateSplits,
  generateSplitSheetHtml,
  PublishingSplitEntry,
  MasterSplitEntry,
  TrackAgreementEntry,
  SplitSheetDraft,
} from "@/lib/catana/split-sheets";
import { dispatchCatalogueWebhook } from "@/lib/catana/webhook";

export const runtime = "nodejs";

const SplitSchema = z.object({
  track_id: z.string().uuid("Valid track ID is required"),
  governing_jurisdiction: z.string().default("United States (State of California / New York)"),
  publishing_splits: z.array(
    z.object({
      id: z.string().optional(),
      contributor_name: z.string().min(1, "Contributor name required"),
      legal_name: z.string().optional(),
      email: z.string().email().optional().or(z.literal("")),
      role: z.string().default("Songwriter"),
      writer_share_percent: z.number().min(0).max(100).default(50),
      publisher_share_percent: z.number().min(0).max(100).default(50),
      total_composition_share_percent: z.number().min(0).max(100),
      pro_affiliation: z.string().optional(),
      pro_cae_ipi: z.string().optional(),
      publisher_name: z.string().optional(),
      publisher_ipi: z.string().optional(),
      status: z.enum(["draft", "pending_signature", "signed", "rejected"]).optional(),
    })
  ),
  master_splits: z.array(
    z.object({
      id: z.string().optional(),
      contributor_name: z.string().min(1, "Contributor name required"),
      legal_name: z.string().optional(),
      email: z.string().email().optional().or(z.literal("")),
      role: z.string().default("Primary Artist"),
      ownership_percent: z.number().min(0).max(100),
      revenue_share_percent: z.number().min(0).max(100),
      label_or_master_owner: z.string().optional(),
      recoupment_terms: z.string().optional(),
      status: z.enum(["draft", "pending_signature", "signed", "rejected"]).optional(),
    })
  ),
  agreements: z
    .array(
      z.object({
        id: z.string(),
        agreement_type: z.enum([
          "production",
          "work_for_hire",
          "songwriter",
          "label",
          "split_sheet",
          "sample_clearance",
          "featured_artist_release",
        ]),
        title: z.string(),
        parties: z.array(z.string()),
        effective_date: z.string().optional(),
        status: z.enum(["draft", "pending_review", "signed", "active"]),
        file_url: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .optional(),
});

export async function GET(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase is not configured" }, { status: 503 });
  }

  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const trackId = req.nextUrl.searchParams.get("track_id");
  if (!trackId) {
    return NextResponse.json({ error: "track_id query parameter is required" }, { status: 400 });
  }

  const sb = createServiceClient();
  const { data: track, error } = await sb
    .from("catalog_tracks")
    .select("id, title, isrc, user_id, metadata, created_at")
    .eq("id", trackId)
    .single();

  if (error || !track || track.user_id !== user.id) {
    return NextResponse.json({ error: "Track not found" }, { status: 404 });
  }

  const meta = (track.metadata as Record<string, any>) || {};
  const pubSplits: PublishingSplitEntry[] = meta.publishing_splits || [
    {
      contributor_name: meta.artist || "Independent Artist",
      role: "Songwriter",
      writer_share_percent: 50.0,
      publisher_share_percent: 50.0,
      total_composition_share_percent: 100.0,
      pro_affiliation: "None",
      status: "draft",
    },
  ];

  const masterSplits: MasterSplitEntry[] = meta.master_splits || [
    {
      contributor_name: meta.artist || "Independent Artist",
      role: "Primary Artist",
      ownership_percent: 100.0,
      revenue_share_percent: 100.0,
      label_or_master_owner: meta.artist || "Independent",
      status: "draft",
    },
  ];

  const agreements: TrackAgreementEntry[] = meta.agreements || [];
  const validation = validateSplits(pubSplits, masterSplits);

  const draft: SplitSheetDraft = {
    id: `spl_${track.id.slice(0, 8)}`,
    track_id: track.id,
    composition_title: track.title,
    recording_title: track.title,
    artist_name: meta.artist || "Independent Artist",
    isrc: track.isrc,
    upc: meta.upc || null,
    iswc: meta.iswc || null,
    created_at: track.created_at,
    governing_jurisdiction: meta.governing_jurisdiction || "United States (California / New York)",
    publishing_splits: pubSplits,
    master_splits: masterSplits,
    agreements,
    validation,
  };

  return NextResponse.json({ draft });
}

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase is not configured" }, { status: 503 });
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

  const parsed = SplitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  const sb = createServiceClient();
  const { data: track, error: fetchErr } = await sb
    .from("catalog_tracks")
    .select("*")
    .eq("id", parsed.data.track_id)
    .single();

  if (fetchErr || !track || track.user_id !== user.id) {
    return NextResponse.json({ error: "Track not found" }, { status: 404 });
  }

  const pubSplits = parsed.data.publishing_splits as PublishingSplitEntry[];
  const masterSplits = parsed.data.master_splits as MasterSplitEntry[];
  const agreements = (parsed.data.agreements || []) as TrackAgreementEntry[];
  const validation = validateSplits(pubSplits, masterSplits);

  const currentMeta = (track.metadata as Record<string, any>) || {};
  const updatedMeta = {
    ...currentMeta,
    publishing_splits: pubSplits,
    master_splits: masterSplits,
    agreements,
    governing_jurisdiction: parsed.data.governing_jurisdiction,
    split_validation: validation,
    splits: pubSplits.map((p) => ({
      name: p.contributor_name,
      role: p.role,
      publishing: p.total_composition_share_percent,
      master: masterSplits.find((m) => m.contributor_name === p.contributor_name)?.ownership_percent || 0,
      proAffiliation: p.pro_affiliation,
      signed: p.status === "signed",
    })),
  };

  // Update catalog_tracks
  const { data: updatedTrack, error: updateErr } = await sb
    .from("catalog_tracks")
    .update({
      metadata: updatedMeta,
      sync_ready: validation.is_complete,
      copyright_alert: !validation.is_complete,
    })
    .eq("id", track.id)
    .select()
    .single();

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 502 });
  }

  // Sync to catalog_splits table for relational queries
  try {
    await sb.from("catalog_splits").delete().eq("track_id", track.id);

    const rowsToInsert = [
      ...pubSplits.map((p) => ({
        track_id: track.id,
        user_id: user.id,
        collaborator_name: p.contributor_name,
        collaborator_email: p.email || null,
        role: p.role,
        publishing_percentage: p.total_composition_share_percent,
        master_percentage:
          masterSplits.find((m) => m.contributor_name === p.contributor_name)?.ownership_percent || 0.0,
        pro_affiliation: p.pro_affiliation || null,
        pro_cae_ipi: p.pro_cae_ipi || null,
        signature_status: p.status || "draft",
      })),
      ...masterSplits
        .filter((m) => !pubSplits.some((p) => p.contributor_name === m.contributor_name))
        .map((m) => ({
          track_id: track.id,
          user_id: user.id,
          collaborator_name: m.contributor_name,
          collaborator_email: m.email || null,
          role: m.role,
          publishing_percentage: 0.0,
          master_percentage: m.ownership_percent,
          pro_affiliation: null,
          pro_cae_ipi: null,
          signature_status: m.status || "draft",
        })),
    ];

    if (rowsToInsert.length > 0) {
      await sb.from("catalog_splits").insert(rowsToInsert);
    }
  } catch (syncErr) {
    console.warn("[catana/splits] Relational split sync warning:", syncErr);
  }

  const draft: SplitSheetDraft = {
    id: `spl_${track.id.slice(0, 8)}`,
    track_id: track.id,
    composition_title: track.title,
    recording_title: track.title,
    artist_name: currentMeta.artist || "Independent Artist",
    isrc: track.isrc,
    upc: currentMeta.upc || null,
    iswc: currentMeta.iswc || null,
    created_at: new Date().toISOString(),
    governing_jurisdiction: parsed.data.governing_jurisdiction,
    publishing_splits: pubSplits,
    master_splits: masterSplits,
    agreements,
    validation,
  };

  return NextResponse.json({
    success: true,
    draft,
    track: updatedTrack,
    validation,
  });
}
