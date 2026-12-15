import { NextResponse } from "next/server";
import { deskContext } from "@/lib/desks/server";
import { loadArtistMemory, memoryScope } from "@/lib/agent/artist-memory";
import { contextEngineEnabled, deleteHistory, listHistory } from "@/lib/agent/context-engine";
export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };
export async function GET(req: Request) {
  const ctx = await deskContext(); if (ctx instanceof NextResponse) return ctx;
  if (new URL(req.url).searchParams.get("history") === "1") {
    // Artist context engine log for the active workspace; empty when it's off.
    if (!contextEngineEnabled()) return NextResponse.json({ enabled: false, sessions: [] }, { headers: NO_STORE });
    try { return NextResponse.json({ enabled: true, ...await listHistory(ctx.sb, ctx.user.id) }, { headers: NO_STORE }); }
    catch { return NextResponse.json({ error: "History could not be loaded." }, { status: 503 }); }
  }
  try { return NextResponse.json(await loadArtistMemory(ctx.sb, ctx.user.id), { headers: NO_STORE }); }
  catch { return NextResponse.json({ error: "Memory could not be loaded." }, { status: 503 }); }
}
export async function DELETE(req: Request) {
  const ctx = await deskContext(); if (ctx instanceof NextResponse) return ctx;
  const params = new URL(req.url).searchParams;
  const session = params.get("session");
  if (session !== null) {
    // Deleting history is always allowed, on or off, scoped to owner + active workspace.
    if (session !== "all" && !/^[a-f0-9-]{36}$/i.test(session)) return NextResponse.json({ error: "Invalid session." }, { status: 400 });
    try {
      const deleted = await deleteHistory(ctx.sb, ctx.user.id, session === "all" ? "all" : session);
      if (session !== "all" && !deleted) return NextResponse.json({ error: "Session not found in this workspace." }, { status: 404 });
      return NextResponse.json({ deleted });
    } catch { return NextResponse.json({ error: "History could not be deleted." }, { status: 503 }); }
  }
  const id = params.get("id") ?? "";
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
