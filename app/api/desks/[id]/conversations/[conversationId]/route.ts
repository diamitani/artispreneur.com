import { NextRequest, NextResponse } from "next/server";
import { dbError, deskContext, isUuid } from "@/lib/desks/server";

type Params = { params: { id: string; conversationId: string } };

/** GET — a saved conversation's messages, oldest first. */
export async function GET(_req: NextRequest, { params }: Params) {
  const ctx = await deskContext();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;
  if (!isUuid(params.id) || !isUuid(params.conversationId)) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }

  const { data: conv, error } = await sb
    .from("desk_conversations")
    .select("id, title")
    .eq("id", params.conversationId)
    .eq("desk_id", params.id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) return dbError(error, "load the conversation");
  if (!conv) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });

  const { data: messages, error: msgErr } = await sb
    .from("desk_messages")
    .select("role, content")
    .eq("conversation_id", conv.id)
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(400);
  if (msgErr) return dbError(msgErr, "load the conversation");
  return NextResponse.json({ conversation: conv, messages });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const ctx = await deskContext();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;
  if (!isUuid(params.id) || !isUuid(params.conversationId)) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }
  const { error } = await sb
    .from("desk_conversations")
    .delete()
    .eq("id", params.conversationId)
    .eq("desk_id", params.id)
    .eq("user_id", user.id);
  if (error) return dbError(error, "delete the conversation");
  return NextResponse.json({ ok: true });
}
