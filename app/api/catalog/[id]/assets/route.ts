import { NextRequest, NextResponse } from "next/server";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { ensureAudioBucket, adjustUserStorageUsed } from "@/lib/catana/storage";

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
  const { data: track, error: fetchErr } = await sb
    .from("catalog_tracks")
    .select("id, user_id, title")
    .eq("id", params.id)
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

  const assetType = (form.get("asset_type") as string) || "contract_pdf";
  const fileName = file.name || "asset";
  const cleanName = safeFileName(fileName);
  const mimeType = file.type || "application/octet-stream";

  const buffer = Buffer.from(await file.arrayBuffer());
  const bucketName = await ensureAudioBucket(sb);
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

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 502 });
  }

  // Adjust storage used
  await adjustUserStorageUsed(sb, user.id, file.size);

  return NextResponse.json({ success: true, asset: assetRecord }, { status: 201 });
}
