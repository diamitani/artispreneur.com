/**
 * Ask Artie chat history rules (pure; shared by the chat route, the history
 * API and tests). Chats are stored as Manager (main desk) conversations
 * (desk_conversations / desk_messages), so they also show in the Manager agent.
 */

/** How many recent messages the model sees. Older ones stay saved, just not resent. */
export const HISTORY_LIMIT = 30;

/** The last `limit` messages, starting on a user turn so the model never sees a dangling reply. */
export function recentHistory<M extends { role: string }>(messages: M[], limit = HISTORY_LIMIT): M[] {
  if (messages.length <= limit) return messages;
  const tail = messages.slice(-limit);
  const firstUser = tail.findIndex((m) => m.role === "user");
  return firstUser > 0 ? tail.slice(firstUser) : tail;
}

/** A new chat's title: its first message, one line, up to 60 characters. */
export function titleFrom(text: string): string {
  const t = text.trim().replace(/\s+/g, " ");
  return t.length > 60 ? `${t.slice(0, 60)}…` : t || "New chat";
}

/** A chat title the artist typed: trimmed, single-line, 1–80 chars. Null when unusable. */
export function cleanTitle(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const t = raw.replace(/\s+/g, " ").trim().slice(0, 80);
  return t.length ? t : null;
}

export interface ChatSummary {
  id: string;
  title: string;
  message_count: number;
  updated_at: string;
}

/** Newest first, the order the history list shows. */
export function sortChats(chats: ChatSummary[]): ChatSummary[] {
  return [...chats].sort((a, b) => (a.updated_at < b.updated_at ? 1 : a.updated_at > b.updated_at ? -1 : 0));
}
