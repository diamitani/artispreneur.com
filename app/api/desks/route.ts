import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DESK_KINDS, type DeskSummary } from "@/lib/desks/config";
import { dbError, deskContext, ensureDefaultDesks } from "@/lib/desks/server";

/** GET /api/desks — the artist's desks (built-ins auto-created) with counts. */
export async function GET() {
  const ctx = await deskContext();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;

  const provisionErr = await ensureDefaultDesks(sb, user.id);
  if (provisionErr) return dbError(provisionErr, "set up your desks");

  const [desksRes, itemsRes, convRes] = await Promise.all([
    sb
      .from("desks")
      .select("id, kind, base_kind, name, tagline, position, updated_at")
      .eq("user_id", user.id)
      .order("position", { ascending: true })
      .order("created_at", { ascending: true }),
    sb.from("desk_items").select("desk_id, status").eq("user_id", user.id),
    sb.from("desk_conversations").select("desk_id").eq("user_id", user.id),
  ]);
  if (desksRes.error) return dbError(desksRes.error, "load your desks");

  const items = new Map<string, { total: number; final: number }>();
  for (const r of itemsRes.data ?? []) {
    const c = items.get(r.desk_id) ?? { total: 0, final: 0 };
    c.total += 1;
    if (r.status === "final") c.final += 1;
    items.set(r.desk_id, c);
  }
  const convs = new Map<string, number>();
  for (const r of convRes.data ?? []) convs.set(r.desk_id, (convs.get(r.desk_id) ?? 0) + 1);

  const desks: DeskSummary[] = (desksRes.data ?? []).map((d) => ({
    ...d,
    item_count: items.get(d.id)?.total ?? 0,
    final_count: items.get(d.id)?.final ?? 0,
    conversation_count: convs.get(d.id) ?? 0,
  }));
  return NextResponse.json({ desks });
}

const CreateSchema = z.object({
  name: z.string().trim().min(1, "Name your desk").max(60),
  tagline: z.string().trim().max(140).optional(),
  base_kind: z.enum(DESK_KINDS).default("main"),
});

/** POST /api/desks — create a custom desk that borrows a built-in agent. */
export async function POST(req: NextRequest) {
  const ctx = await deskContext();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;

  const parsed = CreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid desk" }, { status: 422 });
  }
  const { count } = await sb
    .from("desks")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);
  if ((count ?? 0) >= 24) {
    return NextResponse.json({ error: "You can have up to 24 desks." }, { status: 422 });
  }

  const { data, error } = await sb
    .from("desks")
    .insert({
      user_id: user.id,
      kind: "custom",
      base_kind: parsed.data.base_kind,
      name: parsed.data.name,
      tagline: parsed.data.tagline || null,
      position: 100 + (count ?? 0),
    })
    .select("id")
    .single();
  if (error) return dbError(error, "create the desk");
  return NextResponse.json({ id: data.id }, { status: 201 });
}
