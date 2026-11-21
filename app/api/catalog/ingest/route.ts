import {catalogScopeError} from "@/lib/catana/workspace-safety";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { ingestCatalogueFileByUrl, CatalogueIngestInput, IngestInputError } from "@/lib/catana/ingest";
import { AudioStorageUnavailableError } from "@/lib/catana/storage";
import { checkEndpointRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const IngestSchema = z.object({
  file_url: z.string().url("Valid file URL is required"),
  source_label: z.string().optional(),
  catalogue_id: z.string().optional(),
  song_context: z
    .object({
      recording_title: z.string().optional(),
      primary_artist: z.string().optional(),
      release_date: z.string().optional(),
      isrc: z.string().optional(),
      upc: z.string().optional(),
      genre: z.string().optional(),
      style: z.string().optional(),
      features: z.array(z.string()).optional(),
      producers: z.array(z.string()).optional(),
      writers: z.array(z.string()).optional(),
      credits: z.string().optional(),
    })
    .optional(),
  destination: z
    .object({
      database: z.boolean().optional(),
      spreadsheet_id: z.string().optional(),
      webhook_url: z.string().url().optional(),
    })
    .optional(),
  options: z
    .object({
      extract_audio_analysis: z.boolean().optional(),
      create_download_link: z.boolean().optional(),
      dry_run: z.boolean().optional(),
    })
    .optional(),
});

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Catalogue is not configured yet. Supabase env vars are missing." },
      { status: 503 }
    );
  }

  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const rate = await checkEndpointRateLimit(user.id, "catalog-ingest");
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
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = IngestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  try {
    const sb = createServiceClient();
  const scopeError = await catalogScopeError(sb,user.id);
  if (scopeError) return NextResponse.json({error:scopeError.error,code:scopeError.code},{status:scopeError.status});
    const result = await ingestCatalogueFileByUrl(sb, user.id, parsed.data as CatalogueIngestInput);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof IngestInputError) {
      return NextResponse.json({ error: err.message }, { status: 422 });
    }
    if (err instanceof AudioStorageUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    const message = err instanceof Error ? err.message : "Ingestion failed";
    console.error("[catana/ingest] Error:", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
