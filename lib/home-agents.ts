/**
 * Server loaders for the agent-first dashboard home: the artist's AI team
 * (desks) and their recent chats across every agent. Pure data shaping; the
 * page decides the layout. Everything fails open to empty so the home never
 * 500s on a missing table.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  agentDisplayName,
  deskDefinition,
  type DeskKind,
} from "@/lib/desks/config";
import { skillsForDesk } from "@/lib/skills/catalog";

export interface HomeAgent {
  id: string;
  kind: string;
  name: string;
  tagline: string;
  accent: string;
  skillCount: number;
}

export interface HomeChat {
  id: string;
  title: string;
  agentName: string;
  /** Where the chat reopens: Ask Artie chats go to /app?c=, team chats to their desk. */
  href: string;
  updatedAt: string;
  messageCount: number;
}

interface DeskRow {
  id: string;
  kind: string;
  base_kind: string;
  name: string;
  tagline: string | null;
}

export async function loadHomeAgents(
  sb: SupabaseClient,
  userId: string,
): Promise<HomeAgent[]> {
  try {
    const { data, error } = await sb
      .from("desks")
      .select("id,kind,base_kind,name,tagline")
      .eq("user_id", userId)
      .order("position", { ascending: true });
    if (error || !data) return [];
    return (data as DeskRow[]).map((d) => {
      const def = deskDefinition(d.base_kind);
      return {
        id: d.id,
        kind: d.kind,
        name: agentDisplayName(d.name, d.kind),
        tagline: d.tagline || def.tagline,
        accent: def.accent,
        skillCount: skillsForDesk(d.base_kind as DeskKind).length,
      };
    });
  } catch {
    return [];
  }
}

export async function loadHomeChats(
  sb: SupabaseClient,
  userId: string,
  agents: HomeAgent[],
): Promise<HomeChat[]> {
  if (agents.length === 0) return [];
  try {
    const byId = new Map(agents.map((a) => [a.id, a]));
    const { data, error } = await sb
      .from("desk_conversations")
      .select("id,title,message_count,updated_at,desk_id")
      .eq("user_id", userId)
      .in(
        "desk_id",
        agents.map((a) => a.id),
      )
      .order("updated_at", { ascending: false })
      .limit(5);
    if (error || !data) return [];
    return (data as { id: string; title: string; message_count: number; updated_at: string; desk_id: string }[])
      .map((c) => {
        const agent = byId.get(c.desk_id);
        if (!agent) return null;
        const isMain = agent.kind === "main";
        return {
          id: c.id,
          title: c.title || "New chat",
          agentName: isMain ? "Ask Artie" : agent.name,
          href: isMain ? `/app?c=${c.id}` : `/app/desks/${agent.id}`,
          updatedAt: c.updated_at,
          messageCount: c.message_count ?? 0,
        };
      })
      .filter((c): c is HomeChat => c !== null);
  } catch {
    return [];
  }
}

/** Server-safe relative time (desks/ui timeAgo is a client module). */
export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
