import { NextRequest, NextResponse } from "next/server";
import { dbError, deskContext, isUuid } from "@/lib/desks/server";
import { cleanTitle } from "@/lib/agent/history";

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
  // Restore persisted drafts separately from text history. Never replay tool calls.
  const { data: items, error: itemErr } = await sb
    .from("desk_items")
    .select("id, title, body, type, status")
    .eq("conversation_id", conv.id)
    .eq("desk_id", params.id)
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(100);
  if (itemErr) return dbError(itemErr, "load saved drafts");
  return NextResponse.json({ conversation: conv, messages, items });
}

/** PATCH — rename a saved conversation. Body: { title }. */
export async function PATCH(req: NextRequest, { params }: Params) {
  const ctx = await deskContext();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;
  if (!isUuid(params.id) || !isUuid(params.conversationId)) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }
  const body = (await req.json().catch(() => null)) as { title?: unknown } | null;
  const title = cleanTitle(body?.title);
  if (!title) return NextResponse.json({ error: "Give the chat a name (up to 80 characters)." }, { status: 400 });
  const { data, error } = await sb
    .from("desk_conversations")
    .update({ title })
    .eq("id", params.conversationId)
    .eq("desk_id", params.id)
    .eq("user_id", user.id)
    .select("id, title")
    .maybeSingle();
  if (error) return dbError(error, "rename the conversation");
  if (!data) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  return NextResponse.json({ conversation: data });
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
