import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ITEM_STATUSES, ITEM_TYPE_IDS } from "@/lib/desks/config";
import { dbError, deskContext, getOwnedDesk, isUuid, nextCanvasSlot } from "@/lib/desks/server";
import { trackAndFlush } from "@/lib/analytics/posthog-server";

const CreateSchema = z.object({
  type: z.enum(ITEM_TYPE_IDS as [string, ...string[]]).default("note"),
  title: z.string().trim().min(1).max(160).default("Untitled"),
  body: z.string().max(60_000).default(""),
  status: z.enum(ITEM_STATUSES).default("draft"),
  canvas_x: z.number().int().min(0).max(20_000).optional(),
  canvas_y: z.number().int().min(0).max(20_000).optional(),
});

/** POST /api/desks/[id]/items — add a Library item (note, doc, …). */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await deskContext();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;
  if (!isUuid(params.id)) return NextResponse.json({ error: "Team not found" }, { status: 404 });

  const parsed = CreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid item" }, { status: 422 });

  const { data: desk, error: deskErr } = await getOwnedDesk(sb, user.id, params.id);
  if (deskErr) return dbError(deskErr, "add the item");
  if (!desk) return NextResponse.json({ error: "Team not found" }, { status: 404 });

  const { canvas_x, canvas_y, ...fields } = parsed.data;
  const slot =
    canvas_x !== undefined && canvas_y !== undefined
      ? { canvas_x, canvas_y }
      : await nextCanvasSlot(sb, desk.id);

  const { data, error } = await sb
    .from("desk_items")
    .insert({ ...fields, ...slot, user_id: user.id, desk_id: desk.id, source: "manual" })
    .select(
      "id, desk_id, type, title, body, status, source, conversation_id, canvas_x, canvas_y, payload, created_at, updated_at",
    )
    .single();
  if (error) return dbError(error, "add the item");
  await trackAndFlush(user.id, "deliverable_saved", {
    desk_id: desk.id,
    type: data.type,
    source: "manual",
  });
  return NextResponse.json({ item: data }, { status: 201 });
}
