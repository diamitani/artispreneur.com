import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ITEM_STATUSES, ITEM_TYPE_IDS } from "@/lib/desks/config";
import { dbError, deskContext, isUuid } from "@/lib/desks/server";

type Params = { params: { id: string; itemId: string } };

const PatchSchema = z
  .object({
    type: z.enum(ITEM_TYPE_IDS as [string, ...string[]]),
    title: z.string().trim().min(1).max(160),
    body: z.string().max(60_000),
    status: z.enum(ITEM_STATUSES),
    canvas_x: z.number().int().min(0).max(20_000),
    canvas_y: z.number().int().min(0).max(20_000),
  })
  .partial();

/** PATCH — edit content/status, or move the card on the canvas. */
export async function PATCH(req: NextRequest, { params }: Params) {
  const ctx = await deskContext();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;
  if (!isUuid(params.id) || !isUuid(params.itemId)) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }

  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || Object.keys(parsed.data).length === 0) {
    return NextResponse.json({ error: "Invalid update" }, { status: 422 });
  }
  const moveOnly = Object.keys(parsed.data).every((k) => k === "canvas_x" || k === "canvas_y");

  const { data, error } = await sb
    .from("desk_items")
    .update(moveOnly ? parsed.data : { ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", params.itemId)
    .eq("desk_id", params.id)
    .eq("user_id", user.id)
    .select("id, updated_at")
    .maybeSingle();
  if (error) return dbError(error, "save the item");
  if (!data) return NextResponse.json({ error: "Item not found" }, { status: 404 });
  return NextResponse.json({ ok: true, updated_at: data.updated_at });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const ctx = await deskContext();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;
  if (!isUuid(params.id) || !isUuid(params.itemId)) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }
  const { error } = await sb
    .from("desk_items")
    .delete()
    .eq("id", params.itemId)
    .eq("desk_id", params.id)
    .eq("user_id", user.id);
  if (error) return dbError(error, "delete the item");
  return NextResponse.json({ ok: true });
}
