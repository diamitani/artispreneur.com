import {catalogScopeError} from "@/lib/catana/workspace-safety";
import { NextRequest, NextResponse } from "next/server";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import {isOwnedCatalogAudio} from "@/lib/catana/audio-object";
import { CATALOG_AUDIO_BUCKET } from "@/lib/catana/storage";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Catalog is not configured yet." },
      { status: 503 }
    );
  }

  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const trackId = params.id;
  if (!trackId) {
    return NextResponse.json({ error: "Track ID required." }, { status: 400 });
  }

  const sb = createServiceClient();
  const scopeError = await catalogScopeError(sb,user.id);
  if (scopeError) return NextResponse.json({error:scopeError.error,code:scopeError.code},{status:scopeError.status});
  const { data: track, error } = await sb
    .from("catalog_tracks")
    .select("id, user_id, title, audio_file_url, metadata")
    .eq("id", trackId)
    .eq("user_id", user.id)
    .single();

  if (error || !track) {
    return NextResponse.json({ error: "Track not found." }, { status: 404 });
  }

  // Authorization check
  if (track.user_id !== user.id) {
    return NextResponse.json({ error: "Unauthorized access to track." }, { status: 403 });
  }

  if (!track.audio_file_url) {
    return NextResponse.json({ error: "No audio file attached to track." }, { status: 404 });
  }

  const metadata = (track.metadata as Record<string, unknown>) || {};
  const bucket = (metadata.storage_bucket as string) || CATALOG_AUDIO_BUCKET;
  const storagePath = track.audio_file_url;
  if (!isOwnedCatalogAudio(user.id, bucket, storagePath)) {
    return NextResponse.json({ error: "Audio ownership could not be confirmed." }, { status: 409 });
  }

  // Generate 1-hour signed URL for secure streaming
  const { data: signed, error: signErr } = await sb.storage
    .from(bucket)
    .createSignedUrl(storagePath, 3600);

  if (signErr || !signed?.signedUrl) {
    // Try fallback bucket 'artist-assets'
    const { data: fallbackSigned } = await sb.storage
      .from("artist-assets")
      .createSignedUrl(storagePath, 3600);

    if (fallbackSigned?.signedUrl) {
      return req.nextUrl.searchParams.get("stream") === "1"
        ? NextResponse.redirect(fallbackSigned.signedUrl)
        : NextResponse.json({ signedUrl: fallbackSigned.signedUrl });
    }

    return NextResponse.json(
      { error: "Could not create secure audio stream." },
      { status: 502 }
    );
  }

  // If query param ?stream=1, redirect directly to signed url
  const shouldStream = req.nextUrl.searchParams.get("stream") === "1";
  if (shouldStream) {
    return NextResponse.redirect(signed.signedUrl);
  }

  return NextResponse.json({ signedUrl: signed.signedUrl });
}
