import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import type { ArtistAssetKind } from "@/lib/artist-context";

export const runtime = "nodejs";

const BUCKET = "artist-assets";
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const TEXT_MIME_TYPES = new Set(["text/plain", "text/markdown", "text/csv", "application/json"]);
const ALLOWED_MIME_TYPES = new Set([
  ...Array.from(TEXT_MIME_TYPES),
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "audio/mpeg", "audio/wav", "audio/x-wav", "audio/flac",
  "image/jpeg", "image/png", "image/webp",
]);
const AssetKindSchema = z.enum(["press_kit", "lyrics", "release_brief", "bio", "reference", "audio", "artwork"]);

function safeFileName(name: string): string {
  return name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120) || "artist-file";
}

function extension(name: string): string {
  const match = /\.([a-zA-Z0-9]{1,12})$/.exec(name);
  return match ? `.${match[1].toLowerCase()}` : "";
}

async function requireUser() {
  if (!isSupabaseConfigured()) {
    return { error: NextResponse.json({ error: "File uploads are not configured yet." }, { status: 503 }) };
  }
  const user = await getRequestUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in required." }, { status: 401 }) };
  return { user };
}

export async function GET() {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const sb = createServiceClient();
  const { data, error } = await sb
    .from("artist_assets")
    .select("id,asset_kind,file_name,mime_type,file_size_bytes,notes,created_at")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ assets: [], storageReady: false, error: "Your file library is not ready yet." }, { status: 503 });
  return NextResponse.json({ assets: data ?? [], storageReady: true });
}

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Upload a file using a multipart form." }, { status: 400 });
  }
  const file = form.get("file");
  const kindResult = AssetKindSchema.safeParse(form.get("kind"));
  const notes = typeof form.get("notes") === "string" ? String(form.get("notes")).trim().slice(0, 500) : "";
  if (!file || typeof file === "string" || !kindResult.success) {
    return NextResponse.json({ error: "Choose a file and a material type." }, { status: 422 });
  }
  if (file.size === 0 || file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ error: "Files must be between 1 byte and 10 MB." }, { status: 422 });
  }
  const mimeType = file.type || "application/octet-stream";
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return NextResponse.json({ error: "Use a PDF, DOCX, TXT, Markdown, CSV, JSON, MP3/WAV/FLAC, or JPG/PNG/WebP file." }, { status: 415 });
  }

  const sb = createServiceClient();
  const { data: bucket, error: bucketError } = await sb.storage.getBucket(BUCKET);
  if (bucketError || !bucket) {
    return NextResponse.json({ error: "File storage is not ready. Apply migration 015 before accepting uploads." }, { status: 503 });
  }

  const fileName = safeFileName(file.name);
  const storagePath = `${auth.user.id}/${crypto.randomUUID()}${extension(fileName)}`;
  const extractedText = TEXT_MIME_TYPES.has(mimeType)
    ? (await file.text()).replace(/\u0000/g, "").slice(0, 12_000)
    : null;
  const { error: uploadError } = await sb.storage.from(BUCKET).upload(storagePath, file, {
    contentType: mimeType,
    upsert: false,
  });
  if (uploadError) return NextResponse.json({ error: "Could not securely store that file." }, { status: 502 });

  const { data, error: insertError } = await sb.from("artist_assets").insert({
    user_id: auth.user.id,
    asset_kind: kindResult.data as ArtistAssetKind,
    file_name: fileName,
    storage_path: storagePath,
    mime_type: mimeType,
    file_size_bytes: file.size,
    extracted_text: extractedText,
    notes: notes || null,
  }).select("id,asset_kind,file_name,mime_type,file_size_bytes,notes,created_at").single();
  if (insertError) {
    await sb.storage.from(BUCKET).remove([storagePath]);
    return NextResponse.json({ error: "Could not add that file to your private artist library." }, { status: 502 });
  }
  return NextResponse.json({ asset: data }, { status: 201 });
}
