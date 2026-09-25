import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbError, deskContext, getOwnedDesk } from "@/lib/desks/server";

const FeedbackSchema = z.object({
  desk_id: z.string().uuid(),
  conversation_id: z.string().uuid().nullable().optional(),
  item_id: z.string().uuid().nullable().optional(),
  rating: z.union([z.literal(1), z.literal(-1)]),
  note: z.string().trim().max(1000).optional(),
  excerpt: z.string().max(4000).optional(),
});

/** POST /api/desks/feedback — artist 👍/👎 on an answer or a Library item. */
export async function POST(req: NextRequest) {
  const ctx = await deskContext();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;

  const parsed = FeedbackSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid feedback" }, { status: 422 });
  const f = parsed.data;

  const { data: desk, error: deskErr } = await getOwnedDesk(sb, user.id, f.desk_id);
  if (deskErr) return dbError(deskErr, "save your feedback");
  if (!desk) return NextResponse.json({ error: "Desk not found" }, { status: 404 });

  const { error } = await sb.from("desk_feedback").insert({
    user_id: user.id,
    desk_id: desk.id,
    conversation_id: f.conversation_id ?? null,
    item_id: f.item_id ?? null,
    rating: f.rating,
    note: f.note || null,
    excerpt: f.excerpt?.slice(0, 500) ?? null,
  });
  if (error) return dbError(error, "save your feedback");
  return NextResponse.json({ ok: true }, { status: 201 });
}
