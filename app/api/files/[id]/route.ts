import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { AGENT_FILES_BUCKET } from "@/lib/files/store";

export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * GET /api/files/[id]: download a file the agent made for the signed-in
 * artist. Owner check on every request, then a 60-second signed URL.
 */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Files aren't configured yet." }, { status: 503 });
  const user = await getRequestUser();
  if (!user) {
    const login = new URL("/login", req.url);
    login.searchParams.set("next", `/api/files/${params.id}`);
    return NextResponse.redirect(login);
  }
  if (!UUID.test(params.id)) return NextResponse.json({ error: "File not found." }, { status: 404 });
  const sb = createServiceClient();
  const { data: row } = await sb
    .from("agent_files")
    .select("storage_path, file_name")
    .eq("id", params.id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!row) return NextResponse.json({ error: "File not found." }, { status: 404 });
  const { data, error } = await sb.storage
    .from(AGENT_FILES_BUCKET)
    .createSignedUrl(row.storage_path as string, 60, { download: row.file_name as string });
  if (error || !data) return NextResponse.json({ error: "Could not open the file. Try again." }, { status: 502 });
  return NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "no-store" } });
}

/** DELETE /api/files/[id]: remove a generated file (frees storage). Owner check first. */
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Files aren't configured yet." }, { status: 503 });
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in to manage your files." }, { status: 401 });
  if (!UUID.test(params.id)) return NextResponse.json({ error: "File not found." }, { status: 404 });
  const sb = createServiceClient();
  const { data: row } = await sb.from("agent_files").select("storage_path").eq("id", params.id).eq("user_id", user.id).maybeSingle();
  if (!row) return NextResponse.json({ error: "File not found." }, { status: 404 });
  const { error: rmErr } = await sb.storage.from(AGENT_FILES_BUCKET).remove([row.storage_path as string]);
  if (rmErr) return NextResponse.json({ error: "Could not delete the file. Try again." }, { status: 502 });
  await sb.from("agent_files").delete().eq("id", params.id).eq("user_id", user.id);
  return NextResponse.json({ ok: true });
}
