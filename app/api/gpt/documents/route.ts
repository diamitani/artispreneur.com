import { NextResponse } from "next/server";
import { gptContext } from "@/lib/gpt/auth";
import { SaveDocumentSchema } from "@/lib/gpt/documents";
import { ensureDefaultDesks, nextCanvasSlot } from "@/lib/desks/server";
import { trackAndFlush } from "@/lib/analytics/posthog-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/gpt/documents — save a finished document into the artist's Library. */
export async function POST(req: Request) {
  const ctx = await gptContext(req);
  if (ctx instanceof NextResponse) return ctx;
  const { sb, userId } = ctx;

  const parsed = SaveDocumentSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Send a title and a body (Markdown text). Optional: type." }, { status: 422 });
  }
  const { title, body, type } = parsed.data;

  const deskErr = await ensureDefaultDesks(sb, userId);
  if (deskErr) return NextResponse.json({ error: "Couldn't open your workspace. Try again." }, { status: 500 });
  const { data: desk } = await sb.from("desks").select("id").eq("user_id", userId).eq("kind", "main").maybeSingle();
  if (!desk) return NextResponse.json({ error: "Couldn't find your main desk." }, { status: 500 });

  const slot = await nextCanvasSlot(sb, desk.id);
  const { data, error } = await sb
    .from("desk_items")
    .insert({
      user_id: userId, desk_id: desk.id, type, title, body,
      source: "agent", status: "draft", payload: { via: "custom_gpt" }, ...slot,
    })
    .select("id")
    .single();
  if (error || !data) return NextResponse.json({ error: "Couldn't save the document. Try again." }, { status: 500 });
  await trackAndFlush(userId, "deliverable_saved", { desk_id: desk.id, type, source: "custom_gpt" });
  return NextResponse.json({ saved: true, id: data.id, where: "Workspace → Library" }, { status: 201 });
}
