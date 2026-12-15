import "server-only";
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
  type RequestUser,
} from "@/lib/supabase/server";
import { DESKS, DESK_KINDS, type ItemType } from "./config";
import { trackAndFlush } from "@/lib/analytics/posthog-server";
import { titleFrom } from "@/lib/agent/history";

export interface DeskCtx {
  user: RequestUser;
  sb: SupabaseClient;
}

/** Auth + DB for every desk route. Returns a ready response on failure. */
export async function deskContext(): Promise<DeskCtx | NextResponse> {
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to use your teams." }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Database isn't configured, so teams can't be saved yet.", setup_required: true },
      { status: 503 },
    );
  }
  return { user, sb: createServiceClient() };
}

interface PgError {
  code?: string;
  message?: string;
}

/** Which part of the desks schema the database is missing, if any. */
function schemaProblem(err: PgError | null | undefined): "table" | "column" | null {
  if (!err) return null;
  const msg = err.message ?? "";
  if (err.code === "42P01" || err.code === "PGRST205" || /relation .* does not exist|could not find the table/i.test(msg)) {
    return "table";
  }
  if (err.code === "42703" || err.code === "PGRST204" || /column .* does not exist|could not find the .* column/i.test(msg)) {
    return "column";
  }
  return null;
}

/** True when the desks migrations haven't (fully) landed yet. */
export function isMissingTable(err: PgError | null | undefined): boolean {
  return schemaProblem(err) !== null;
}

export function dbError(err: PgError, context: string): NextResponse {
  const problem = schemaProblem(err);
  if (problem) {
    // Schema names only, never row data, so it's safe to show the artist.
    const detail = `${err.code ?? "error"}: ${(err.message ?? "").slice(0, 300)}`;
    console.error(`[desks] schema problem while trying to ${context}:`, detail);
    return NextResponse.json(
      {
        error:
          problem === "table"
            ? "The desks tables aren't visible to the app yet. Run the setup SQL below in the Supabase project this site uses."
            : "The desks tables exist but are missing a column (usually 010 ran before 009). Run the setup SQL below.",
        setup_required: true,
        detail,
      },
      { status: 503 },
    );
  }
  console.error(`[desks] ${context}:`, err.message);
  return NextResponse.json({ error: `Couldn't ${context}. Try again.` }, { status: 500 });
}

/** Create any missing built-in desks for this artist. */
export async function ensureDefaultDesks(sb: SupabaseClient, userId: string): Promise<PgError | null> {
  const { data, error } = await sb.from("desks").select("kind").eq("user_id", userId);
  if (error) return error;
  const have = new Set((data ?? []).map((d) => d.kind as string));
  const missing = DESK_KINDS.filter((k) => !have.has(k));
  if (missing.length === 0) return null;
  const rows = missing.map((kind) => ({
    user_id: userId,
    kind,
    base_kind: kind,
    name: DESKS[kind].name,
    tagline: DESKS[kind].tagline,
    position: DESK_KINDS.indexOf(kind),
  }));
  const { error: insErr } = await sb.from("desks").insert(rows);
  // A concurrent first visit may have inserted them already (unique index).
  if (insErr && insErr.code !== "23505") return insErr;
  return null;
}

export async function getOwnedDesk(sb: SupabaseClient, userId: string, deskId: string) {
  return sb
    .from("desks")
    .select("id, kind, base_kind, name, tagline, position, updated_at")
    .eq("id", deskId)
    .eq("user_id", userId)
    .maybeSingle();
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}

/** Next free canvas slot: a 4-wide grid of cards. */
export function canvasSlot(index: number): { canvas_x: number; canvas_y: number } {
  return { canvas_x: 32 + (index % 4) * 292, canvas_y: 80 + Math.floor(index / 4) * 212 };
}

export async function nextCanvasSlot(sb: SupabaseClient, deskId: string) {
  const { count } = await sb
    .from("desk_items")
    .select("id", { count: "exact", head: true })
    .eq("desk_id", deskId);
  return canvasSlot(count ?? 0);
}


/**
 * Resolve (or create) the conversation for a desk chat turn and store the
 * artist's latest message. Returns the conversation id.
 */
export async function recordUserTurn(
  sb: SupabaseClient,
  userId: string,
  deskId: string,
  conversationId: string | null,
  userText: string,
): Promise<string> {
  let convId = conversationId;
  if (convId) {
    const { data } = await sb
      .from("desk_conversations")
      .select("id")
      .eq("id", convId)
      .eq("user_id", userId)
      .eq("desk_id", deskId)
      .maybeSingle();
    if (!data) convId = null;
  }
  if (!convId) {
    const { data, error } = await sb
      .from("desk_conversations")
      .insert({ user_id: userId, desk_id: deskId, title: titleFrom(userText) })
      .select("id")
      .single();
    if (error || !data) throw new Error(error?.message ?? "could not create conversation");
    convId = data.id as string;
  }
  await sb.from("desk_messages").insert({
    user_id: userId,
    conversation_id: convId,
    role: "user",
    content: userText,
  });
  await bumpConversation(sb, convId);
  return convId;
}

export async function recordAssistantTurn(
  sb: SupabaseClient,
  userId: string,
  conversationId: string,
  text: string,
  session?: ContextSessionMeta,
): Promise<void> {
  if (!text.trim()) return;
  await sb.from("desk_messages").insert({
    user_id: userId,
    conversation_id: conversationId,
    role: "assistant",
    content: text,
  });
  await bumpConversation(sb, conversationId);
  await logContextSession(sb, userId, conversationId, text, session);
}

/** What an Artie run adds to its context-engine record (chat turns need none). */
export interface ContextSessionMeta {
  source?: "chat" | "artie_run";
  summary?: string;
  tags?: string[];
  whatWorked?: string[];
}

/**
 * Artist context engine CACHE step: every saved reply also lands in the
 * artist's session log (lib/agent/context-engine.ts). Off unless
 * ARTIE_CONTEXT_ENGINE=on; loaded lazily so desk routes and tests that never
 * turn it on don't pull in the workspace registry. Never fails the turn.
 */
async function logContextSession(sb: SupabaseClient, userId: string, conversationId: string, reply: string, meta?: ContextSessionMeta) {
  if ((process.env.ARTIE_CONTEXT_ENGINE ?? "").trim().toLowerCase() !== "on") return;
  try {
    const { data } = await sb
      .from("desk_messages")
      .select("content")
      .eq("conversation_id", conversationId)
      .eq("user_id", userId)
      .eq("role", "user")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const artistSaid = typeof (data as { content?: unknown } | null)?.content === "string" ? (data as { content: string }).content : "";
    const { cacheChatTurn } = await import("@/lib/agent/context-engine");
    await cacheChatTurn(sb, { userId, conversationId, artistSaid, reply, ...meta });
  } catch (err) {
    console.warn(JSON.stringify({ event: "context_engine_log_failed", reason: String(err).slice(0, 120) }));
  }
}

async function bumpConversation(sb: SupabaseClient, conversationId: string) {
  const { count } = await sb
    .from("desk_messages")
    .select("id", { count: "exact", head: true })
    .eq("conversation_id", conversationId);
  await sb
    .from("desk_conversations")
    .update({ message_count: count ?? 0, updated_at: new Date().toISOString() })
    .eq("id", conversationId);
}

/** Save an agent-produced deliverable into the desk Library + Canvas. */
export async function saveAgentItem(
  sb: SupabaseClient,
  args: {
    userId: string;
    deskId: string;
    conversationId: string | null;
    type: ItemType;
    title: string;
    body: string;
    payload?: Record<string, unknown>;
  },
): Promise<string | null> {
  const slot = await nextCanvasSlot(sb, args.deskId);
  const { data, error } = await sb
    .from("desk_items")
    .insert({
      user_id: args.userId,
      desk_id: args.deskId,
      conversation_id: args.conversationId,
      type: args.type,
      title: args.title,
      body: args.body,
      ...(args.payload ? { payload: args.payload } : {}),
      source: "agent",
      status: "draft",
      ...slot,
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("[desks] saveAgentItem:", error?.message);
    return null;
  }
  await sb.from("desks").update({ updated_at: new Date().toISOString() }).eq("id", args.deskId);
  await trackAndFlush(args.userId, "deliverable_saved", {
    desk_id: args.deskId,
    type: args.type,
    source: "agent",
  });
  return data.id as string;
}
