import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ArtistServiceItem, ServiceCategory } from "@/lib/artist-economy";
import { createServiceClient, getRequestUser } from "@/lib/supabase/server";
import { requireConnectOwner } from "@/lib/stripe-connect-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CreateServiceSchema = z.object({
  stripeAccountId: z.string().startsWith("acct_", "Valid connected Stripe account ID required"),
  title: z.string().min(5, "Title must be at least 5 characters").max(120),
  category: z.enum(["features", "beats", "session_musician", "studio_booking", "audio_engineering", "collaboration"]),
  subcategory: z.string().min(2),
  description: z.string().min(20, "Please provide a detailed description of your service"),
  priceCents: z.number().int().positive("Price must be a positive integer in cents"),
  currency: z.string().length(3).default("usd"),
  pricingUnit: z.enum(["fixed", "per_hour", "per_day", "per_track", "per_verse"]).default("fixed"),
  turnaroundDays: z.number().int().min(1).max(90).default(3),
  revisionsIncluded: z.number().int().min(0).max(10).default(2),
  audioSampleUrl: z.string().url().optional(),
  coverImageUrl: z.string().url().optional(),
  deliverables: z.array(z.string()).default(["24-bit 48kHz WAV", "Dry & Wet Stems"]),
  requirementsPrompt: z.string().optional(),
  splitSheetPercentage: z.number().min(0).max(100).default(0),
  location: z.string().optional(),
});

// Public listing: explicit columns (no internal fields) and a hard cap.
const LISTING_COLUMNS =
  "id,user_id,stripe_account_id,title,category,subcategory,description,price_cents,currency,pricing_unit," +
  "turnaround_days,revisions_included,audio_sample_url,cover_image_url,deliverables,requirements_prompt," +
  "split_sheet_percentage,location,is_active,created_at";
const MAX_LISTINGS = 100;

/**
 * GET /api/economy/services
 *
 * Browses and searches music industry services with filters for category, price, turnaround, and search query.
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category") as ServiceCategory | null;
    const subcategory = searchParams.get("subcategory");
    const query = searchParams.get("q")?.toLowerCase();
    const maxPrice = searchParams.get("maxPrice") ? parseInt(searchParams.get("maxPrice")!, 10) : null;
    const sellerId = searchParams.get("sellerId");

    // Try fetching live services from Supabase
    let liveServices: ArtistServiceItem[] = [];
    try {
      const sb = createServiceClient();
      let dbQuery = sb
        .from("artist_services")
        .select(LISTING_COLUMNS)
        .eq("is_active", true);

      if (category) dbQuery = dbQuery.eq("category", category);
      if (subcategory) dbQuery = dbQuery.eq("subcategory", subcategory);
      if (sellerId) dbQuery = dbQuery.eq("user_id", sellerId);

      const { data, error } = await dbQuery.order("created_at", { ascending: false }).limit(MAX_LISTINGS);
      if (error) {
        // An empty list would read as "no services"; say it is unavailable.
        console.error("[api/economy/services] listing query failed:", error.message);
        return NextResponse.json({ error: "Services are not available right now." }, { status: 503 });
      }
      if (data && data.length > 0) {
        liveServices = data.map((d: any) => ({
          id: d.id,
          userId: d.user_id,
          stripeAccountId: d.stripe_account_id,
          artistName: d.title.split(" - ")[0] || "Artispreneur Creator",
          title: d.title,
          category: d.category,
          subcategory: d.subcategory,
          description: d.description,
          priceCents: d.price_cents,
          currency: d.currency,
          pricingUnit: d.pricing_unit,
          turnaroundDays: d.turnaround_days,
          revisionsIncluded: d.revisions_included,
          audioSampleUrl: d.audio_sample_url,
          coverImageUrl: d.cover_image_url,
          deliverables: d.deliverables || [],
          requirementsPrompt: d.requirements_prompt,
          splitSheetPercentage: d.split_sheet_percentage ? Number(d.split_sheet_percentage) : 0,
          location: d.location,
          isActive: d.is_active,
          createdAt: d.created_at,
        }));
      }
    } catch (err) {
      console.error("[api/economy/services] DB fetch failed:", err);
      return NextResponse.json({ error: "Services are not available right now." }, { status: 503 });
    }

    // Only real, active listings. No sample sellers or invented ratings in public.
    let allServices: ArtistServiceItem[] = liveServices;

    // Filter by category
    if (category) {
      allServices = allServices.filter((s) => s.category === category);
    }
    // Filter by subcategory
    if (subcategory) {
      allServices = allServices.filter((s) => s.subcategory === subcategory);
    }
    // Filter by search query
    if (query) {
      allServices = allServices.filter(
        (s) =>
          s.title.toLowerCase().includes(query) ||
          s.artistName.toLowerCase().includes(query) ||
          s.description.toLowerCase().includes(query) ||
          s.subcategory.toLowerCase().includes(query),
      );
    }
    // Filter by max price
    if (maxPrice) {
      allServices = allServices.filter((s) => s.priceCents <= maxPrice);
    }

    return NextResponse.json({
      services: allServices,
      totalCount: allServices.length,
    });
  } catch (err) {
    console.error("[api/economy/services] GET failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Services could not be loaded." }, { status: 500 });
  }
}

/**
 * POST /api/economy/services
 *
 * Creates a new music industry service listing tied to the creator's Stripe connected account.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getRequestUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in to list a service." }, { status: 401 });
    }
    const userId = user.id;

    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = CreateServiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 422 },
      );
    }

    const data = parsed.data;

    // Payouts go to this account, so the seller must own it.
    const access = await requireConnectOwner(data.stripeAccountId);
    if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

    const sb = createServiceClient();
    const { data: inserted, error } = await sb
      .from("artist_services")
      .insert({
        user_id: userId,
        stripe_account_id: data.stripeAccountId,
        title: data.title,
        category: data.category,
        subcategory: data.subcategory,
        description: data.description,
        price_cents: data.priceCents,
        currency: data.currency,
        pricing_unit: data.pricingUnit,
        turnaround_days: data.turnaroundDays,
        revisions_included: data.revisionsIncluded,
        audio_sample_url: data.audioSampleUrl,
        cover_image_url: data.coverImageUrl,
        deliverables: data.deliverables,
        requirements_prompt: data.requirementsPrompt,
        split_sheet_percentage: data.splitSheetPercentage,
        location: data.location,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      console.warn("[api/economy/services POST] DB insert failed:", error.message);
      return NextResponse.json({ error: "Could not save your listing. Try again in a moment." }, { status: 502 });
    }

    return NextResponse.json({
      success: true,
      service: inserted,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create service listing";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
