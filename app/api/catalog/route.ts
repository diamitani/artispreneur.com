import {catalogScopeError} from "@/lib/catana/workspace-safety";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { getUserStorageQuota } from "@/lib/catana/storage";

/**
 * /api/catalog — the catalog backend: the artist's source of truth for
 * tracks, masters, ISRCs, splits, credits, releases.
 */

const TrackSchema = z.object({
  title: z.string().trim().min(1, "title is required").max(200),
  isrc: z.string().max(20).optional(),
  status: z.enum(["draft", "unreleased", "released"]).default("draft"),
  bpm: z.number().int().min(30).max(300).optional(),
  musical_key: z.string().max(20).optional(),
  primary_genre: z.string().max(50).optional(),
  splits: z.record(z.string(), z.number().min(0).max(100)).optional(),
  credits: z.string().max(500).optional(),
});

const COLUMNS =
  "id,user_id,title,isrc,status,duration_seconds,bpm,musical_key,primary_genre,sub_genres,audio_file_url,audio_file_size,audio_format,completeness_score,sync_ready,copyright_alert,lyrics,audio_features,metadata,created_at";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Catalog is not available right now." },
      { status: 503 },
    );
  }
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  try {
    const sb = createServiceClient();
  const scopeError = await catalogScopeError(sb,user.id);
  if (scopeError) return NextResponse.json({error:scopeError.error,code:scopeError.code},{status:scopeError.status});
    const [tracksResult, quota] = await Promise.all([
      sb
        .from("catalog_tracks")
        .select(COLUMNS)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      getUserStorageQuota(sb, user.id),
    ]);

    if (tracksResult.error) {
      return NextResponse.json(
        { error: `Catalog read failed: ${tracksResult.error.message}` },
        { status: 502 },
      );
    }
    return NextResponse.json({
      tracks: tracksResult.data ?? [],
      storageQuota: quota,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Catalog read failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Catalog is not available right now." },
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
  const scopeError = await catalogScopeError(sb,user.id);
  if (scopeError) return NextResponse.json({error:scopeError.error,code:scopeError.code},{status:scopeError.status});
    const { data, error } = await sb
      .from("catalog_tracks")
      .insert({
        user_id: user.id,
        title: parsed.data.title,
        isrc: parsed.data.isrc ?? null,
        status: parsed.data.status,
        bpm: parsed.data.bpm ?? null,
        musical_key: parsed.data.musical_key ?? null,
        primary_genre: parsed.data.primary_genre ?? null,
        sync_ready: false,
        copyright_alert: null,
        metadata: {
          rights: {status: "unverified"},
          ...(parsed.data.splits ? { splits: parsed.data.splits } : {}),
          ...(parsed.data.credits ? { credits: parsed.data.credits } : {}),
        },
      })
      .select(COLUMNS)
      .single();
    if (error || !data) {
      return NextResponse.json(
        { error: "The catalog did not confirm the new track. Please try again." },
        { status: 502 },
      );
    }
    return NextResponse.json({ track: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Catalog write failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
