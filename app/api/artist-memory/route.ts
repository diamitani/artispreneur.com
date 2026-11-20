import { NextResponse } from "next/server";
import { deskContext } from "@/lib/desks/server";
import { loadArtistMemory, memoryScope } from "@/lib/agent/artist-memory";
export const dynamic = "force-dynamic";
export async function GET() {
  const ctx = await deskContext(); if (ctx instanceof NextResponse) return ctx;
  try { return NextResponse.json(await loadArtistMemory(ctx.sb, ctx.user.id), { headers: { "Cache-Control": "private, no-store" } }); }
  catch { return NextResponse.json({ error: "Memory could not be loaded." }, { status: 503 }); }
}
export async function DELETE(req: Request) {
  const ctx = await deskContext(); if (ctx instanceof NextResponse) return ctx;
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^[a-f0-9-]{36}$/i.test(id)) return NextResponse.json({ error: "Invalid note." }, { status: 400 });
  try {
    const scope = await memoryScope(ctx.sb, ctx.user.id);
    const { data, error } = await ctx.sb.from("desk_items").delete().eq("id", id).eq("user_id", ctx.user.id)
      .contains("payload", { memoryKind: "artist-memory-v1", memoryWorkspaceId: scope.workspaceId }).select("id");
    if (error) throw error;
    if (!data?.length) return NextResponse.json({ error: "Note not found in this workspace." }, { status: 404 });
    return NextResponse.json({ deleted: true });
  } catch { return NextResponse.json({ error: "Note could not be deleted." }, { status: 503 }); }
}
