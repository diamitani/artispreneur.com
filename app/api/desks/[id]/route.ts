import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbError, deskContext, getOwnedDesk, isUuid } from "@/lib/desks/server";

type Params = { params: { id: string } };

const ITEM_COLUMNS =
  "id, desk_id, type, title, body, status, source, conversation_id, canvas_x, canvas_y, payload, created_at, updated_at";

/** GET /api/desks/[id] — desk + Library items + saved conversations. */
export async function GET(_req: NextRequest, { params }: Params) {
  const ctx = await deskContext();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;
  if (!isUuid(params.id)) return NextResponse.json({ error: "Team not found" }, { status: 404 });

  const { data: desk, error } = await getOwnedDesk(sb, user.id, params.id);
  if (error) return dbError(error, "load the team");
  if (!desk) return NextResponse.json({ error: "Team not found" }, { status: 404 });

  const [itemsRes, convRes] = await Promise.all([
    sb
      .from("desk_items")
      .select(ITEM_COLUMNS)
      .eq("desk_id", desk.id)
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(500),
    sb
      .from("desk_conversations")
      .select("id, title, message_count, updated_at")
      .eq("desk_id", desk.id)
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(100),
  ]);
  if (itemsRes.error) return dbError(itemsRes.error, "load the team library");
  if (convRes.error) return dbError(convRes.error, "load saved chats");

  return NextResponse.json({ desk, items: itemsRes.data, conversations: convRes.data });
}

const PatchSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  tagline: z.string().trim().max(140).nullable().optional(),
});

/** PATCH /api/desks/[id] — rename / retagline. */
export async function PATCH(req: NextRequest, { params }: Params) {
  const ctx = await deskContext();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;
  if (!isUuid(params.id)) return NextResponse.json({ error: "Team not found" }, { status: 404 });

  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 422 });

  const { data, error } = await sb
    .from("desks")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", params.id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();
  if (error) return dbError(error, "update the team");
  if (!data) return NextResponse.json({ error: "Team not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

/** DELETE /api/desks/[id] — custom desks only; built-ins are permanent. */
export async function DELETE(_req: NextRequest, { params }: Params) {
  const ctx = await deskContext();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;
  if (!isUuid(params.id)) return NextResponse.json({ error: "Team not found" }, { status: 404 });

  const { data: desk, error } = await getOwnedDesk(sb, user.id, params.id);
  if (error) return dbError(error, "delete the team");
  if (!desk) return NextResponse.json({ error: "Team not found" }, { status: 404 });
  if (desk.kind !== "custom") {
    return NextResponse.json({ error: "Built-in teams can't be deleted." }, { status: 422 });
  }
  const { error: delErr } = await sb.from("desks").delete().eq("id", desk.id).eq("user_id", user.id);
  if (delErr) return dbError(delErr, "delete the team");
  return NextResponse.json({ ok: true });
}
