import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

/**
 * /api/catalog — the catalog backend: the artist's source of truth for
 * tracks, masters, ISRCs, splits, credits, releases.
 *
 * Real Supabase now (table `catalog_tracks`); no mock fallback. Every
 * request requires a signed-in user, and users only ever see their own
 * tracks (user_id = auth user id), enforced server-side.
 *
 * Privacy rule: never accept SSN or raw PII here — the free-package rule.
 */

const TrackSchema = z.object({
  title: z.string().min(1, "title is required").max(200),
  isrc: z.string().max(15).optional(),
  status: z.enum(["draft", "unreleased", "released"]).default("draft"),
  splits: z.record(z.string(), z.number()).optional(),
  credits: z.string().max(500).optional(),
});

const COLUMNS = "id,user_id,title,isrc,status,metadata,created_at";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Catalog is not configured yet — Supabase env vars are missing." },
      { status: 503 },
    );
  }
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  try {
    const sb = createServiceClient();
    const { data, error } = await sb
      .from("catalog_tracks")
      .select(COLUMNS)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (error) {
      return NextResponse.json(
        { error: `Catalog read failed: ${error.message}` },
        { status: 502 },
      );
    }
    return NextResponse.json({ tracks: data ?? [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Catalog read failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Catalog is not configured yet — Supabase env vars are missing." },
      { status: 503 },
    );
  }
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  let parsed;
  try {
    parsed = TrackSchema.safeParse(await req.json());
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid track", details: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const sb = createServiceClient();
    const { data, error } = await sb
      .from("catalog_tracks")
      .insert({
        user_id: user.id,
        title: parsed.data.title,
        isrc: parsed.data.isrc ?? null,
        status: parsed.data.status,
        metadata: {
          ...(parsed.data.splits ? { splits: parsed.data.splits } : {}),
          ...(parsed.data.credits ? { credits: parsed.data.credits } : {}),
        },
      })
      .select(COLUMNS)
      .single();
    if (error) {
      return NextResponse.json(
        { error: `Catalog write failed: ${error.message}` },
        { status: 502 },
      );
    }
    return NextResponse.json({ track: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Catalog write failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
