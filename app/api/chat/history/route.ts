import { NextResponse } from "next/server";
import { deskContext, ensureDefaultDesks, isMissingTable } from "@/lib/desks/server";
import { sortChats, type ChatSummary } from "@/lib/agent/history";

export const dynamic = "force-dynamic";

/**
 * GET — the artist's saved Ask Artie chats, newest first. They live in the
 * artist's Manager (main desk row); the response carries its id so the chat can save
 * into it (and so open/rename/delete use the desk conversation routes).
 */
export async function GET() {
  const ctx = await deskContext();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;

  const ensureErr = await ensureDefaultDesks(sb, user.id);
  if (ensureErr) {
    if (isMissingTable(ensureErr)) return NextResponse.json({ available: false, deskId: null, conversations: [] });
    return NextResponse.json({ error: "Couldn't load your chats." }, { status: 500 });
  }
  const { data: desk } = await sb.from("desks").select("id").eq("user_id", user.id).eq("kind", "main").maybeSingle();
  if (!desk) return NextResponse.json({ available: false, deskId: null, conversations: [] });

  const { data, error } = await sb
    .from("desk_conversations")
    .select("id, title, message_count, updated_at")
    .eq("user_id", user.id)
    .eq("desk_id", desk.id)
    .order("updated_at", { ascending: false })
    .limit(100);
  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ available: false, deskId: null, conversations: [] });
    return NextResponse.json({ error: "Couldn't load your chats." }, { status: 500 });
  }
  return NextResponse.json({ available: true, deskId: desk.id, conversations: sortChats((data ?? []) as ChatSummary[]) });
}
