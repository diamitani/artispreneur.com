/**
 * Projects + thread store for the agent dashboard.
 *
 * v1: localStorage-backed, honestly labeled "saved in this browser".
 * A project groups agent chats (threads) around one body of work:
 * an EP rollout, a tour, a release campaign.
 */

export interface StoredMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface AgentThread {
  id: string;
  title: string;
  messages: StoredMessage[];
  updatedAt: string;
}

export interface AgentProject {
  id: string;
  name: string;
  description: string;
  threads: AgentThread[];
  createdAt: string;
  updatedAt: string;
}

const KEY = "artispreneur-agent-projects-v1";

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function loadProjects(): AgentProject[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AgentProject[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjects(projects: AgentProject[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(projects));
  } catch {
    /* storage full or unavailable, so threads stay in memory */
  }
}

export function createProject(name: string, description: string): AgentProject {
  const now = new Date().toISOString();
  return { id: uid(), name, description, threads: [], createdAt: now, updatedAt: now };
}

export function createThread(firstUserText?: string): AgentThread {
  const title = firstUserText
    ? firstUserText.length > 48
      ? `${firstUserText.slice(0, 48)}…`
      : firstUserText
    : "New chat";
  return { id: uid(), title, messages: [], updatedAt: new Date().toISOString() };
}

export function threadTitleFromMessages(messages: StoredMessage[]): string {
  const firstUser = messages.find((m) => m.role === "user");
  if (!firstUser) return "New chat";
  const t = firstUser.content.trim();
  return t.length > 48 ? `${t.slice(0, 48)}…` : t;
}

/** Seed projects shown on first run so the page never looks empty. */
export function seedProjects(): AgentProject[] {
  const now = new Date().toISOString();
  return [
    {
      id: uid(),
      name: "Debut EP rollout",
      description: "Release plan, promo calendar, and outreach for the next EP.",
      threads: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: uid(),
      name: "Press kit refresh",
      description: "Bio, one-sheet, and photos for the current EPK.",
      threads: [],
      createdAt: now,
      updatedAt: now,
    },
  ];
}
