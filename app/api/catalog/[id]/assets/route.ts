import {catalogScopeError} from "@/lib/catana/workspace-safety";
import { NextRequest, NextResponse } from "next/server";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import {
  AudioStorageUnavailableError,
  ensureAudioBucket,
  adjustUserStorageUsed,
  getUserStorageQuota,
} from "@/lib/catana/storage";

export const runtime = "nodejs";

function safeFileName(name: string): string {
  return (
    name
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 100) || "asset"
  );
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const sb = createServiceClient();
  const scopeError = await catalogScopeError(sb,user.id);
  if (scopeError) return NextResponse.json({error:scopeError.error,code:scopeError.code},{status:scopeError.status});
  const { data: track, error: fetchErr } = await sb
    .from("catalog_tracks")
    .select("id, user_id, title")
    .eq("id", params.id)
    .eq("user_id", user.id)
    .single();

  if (fetchErr || !track || track.user_id !== user.id) {
    return NextResponse.json({ error: "Track not found" }, { status: 404 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Multipart form-data expected" }, { status: 400 });
  }

  const file = form.get("file");
  if (!file || typeof file === "string") {
    return NextResponse.json({ error: "File is required" }, { status: 422 });
  }

  const ASSET_TYPES = [
    "master_wav", "mp3_preview", "stem_zip", "cover_art",
    "contract_pdf", "split_sheet_pdf", "lyrics_doc",
  ];
  const assetType = (typeof form.get("asset_type") === "string" ? String(form.get("asset_type")) : "") || "contract_pdf";
  if (!ASSET_TYPES.includes(assetType)) {
    return NextResponse.json({ error: "Unsupported asset type." }, { status: 422 });
  }
  // This route receives the file body, so Vercel's ~4.5 MB request cap applies.
  if (file.size === 0) {
    return NextResponse.json({ error: "Choose a file that is not empty." }, { status: 422 });
  }
  if (file.size > 4 * 1024 * 1024) {
    return NextResponse.json({ error: "Asset files must be 4 MB or smaller." }, { status: 413 });
  }
  const assetQuota = await getUserStorageQuota(sb, user.id);
  if (assetQuota.usedBytes + file.size > assetQuota.limitBytes) {
    return NextResponse.json({ error: "Storage quota exceeded for your tier." }, { status: 413 });
  }
  const fileName = file.name || "asset";
  const cleanName = safeFileName(fileName);
  const mimeType = file.type || "application/octet-stream";

  const buffer = Buffer.from(await file.arrayBuffer());
  let bucketName: string;
  try {
    bucketName = await ensureAudioBucket(sb);
  } catch (err) {
    if (err instanceof AudioStorageUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    throw err;
  }
  const storagePath = `${user.id}/assets/${Date.now()}-${cleanName}`;

  const { error: uploadError } = await sb.storage.from(bucketName).upload(storagePath, buffer, {
    contentType: mimeType,
    upsert: false,
  });

  if (uploadError) {
    return NextResponse.json(
      { error: `Storage upload failed: ${uploadError.message}` },
      { status: 502 }
    );
  }

  const { data: assetRecord, error: insertError } = await sb
    .from("catalog_assets")
    .insert({
      track_id: track.id,
      user_id: user.id,
      asset_type: assetType,
      file_name: cleanName,
      file_url: storagePath,
      file_size_bytes: file.size,
      mime_type: mimeType,
    })
    .select()
    .single();

  if (insertError || !assetRecord) {
    // A stored file is not a saved catalog asset without its returned record.
    try {
      const { error: cleanupError } = await sb.storage.from(bucketName).remove([storagePath]);
      if (cleanupError) console.error("[catana/assets] Upload rollback failed", cleanupError);
    } catch (cleanupError) {
      console.error("[catana/assets] Upload rollback failed", cleanupError);
    }
    return NextResponse.json({ error: "Your asset could not be saved to the catalog. Please refresh before trying again." }, { status: 502 });
  }

  // Adjust storage used
  await adjustUserStorageUsed(sb, user.id, file.size);

  return NextResponse.json({ success: true, asset: assetRecord }, { status: 201 });
}
