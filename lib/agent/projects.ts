/**
 * Projects + thread store for the agent dashboard.
 *
 * v2: account-side. Projects and their chats live in Supabase (table
 * agent_projects, migration 050) behind /api/projects, so a project an
 * artist starts on their phone is there on their laptop. The client calls
 * the API with whole-project reads and debounced whole-project writes.
 *
 * The old v1 localStorage store is read exactly once, to migrate any
 * projects an artist already had onto their account, then cleared.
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

/* ---------- API ---------- */

export class ProjectsApiError extends Error {
  setupRequired: boolean;
  constructor(message: string, setupRequired = false) {
    super(message);
    this.setupRequired = setupRequired;
  }
}

async function parseError(res: Response): Promise<ProjectsApiError> {
  try {
    const body = (await res.json()) as { error?: string; setup_required?: boolean };
    return new ProjectsApiError(body.error ?? "Something went wrong. Try again.", body.setup_required === true);
  } catch {
    return new ProjectsApiError("Something went wrong. Try again.");
  }
}

/**
 * The artist's projects with their chats. Runs the one-time browser
 * migration first, so no caller has to think about it.
 */
export async function fetchProjects(): Promise<AgentProject[]> {
  await ensureMigrated();
  const res = await fetch("/api/projects", { cache: "no-store" });
  if (!res.ok) throw await parseError(res);
  const body = (await res.json()) as { projects: AgentProject[] };
  return body.projects ?? [];
}

export async function fetchProject(id: string): Promise<AgentProject | null> {
  const res = await fetch(`/api/projects/${encodeURIComponent(id)}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw await parseError(res);
  const body = (await res.json()) as { project: AgentProject };
  return body.project ?? null;
}

export async function createProjectApi(
  name: string,
  description: string,
  threads?: AgentThread[],
): Promise<AgentProject> {
  const res = await fetch("/api/projects", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, description, threads }),
  });
  if (!res.ok) throw await parseError(res);
  const body = (await res.json()) as { project: AgentProject };
  return body.project;
}

export async function saveProjectApi(project: {
  id: string;
  name?: string;
  description?: string;
  threads?: AgentThread[];
}): Promise<void> {
  const { id, ...patch } = project;
  const res = await fetch(`/api/projects/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw await parseError(res);
}

export async function deleteProjectApi(id: string): Promise<void> {
  const res = await fetch(`/api/projects/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!res.ok) throw await parseError(res);
}

/* ---------- One-time migration from the browser store ---------- */

export function loadLocalProjects(): AgentProject[] {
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

export function clearLocalProjects(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* nothing to lose */
  }
}

/**
 * Move any browser-saved projects onto the account. Runs at most once
 * per page load (in-flight promise shared across callers): the local
 * copy is cleared after every project lands on the server.
 */
let migrationPromise: Promise<void> | null = null;

function migrateLocalProjects(): Promise<void> {
  const local = loadLocalProjects();
  if (local.length === 0) return Promise.resolve();
  return (async () => {
    for (const p of local) {
      await createProjectApi(p.name, p.description, p.threads);
    }
    clearLocalProjects();
  })();
}

function ensureMigrated(): Promise<void> {
  if (!migrationPromise) {
    migrationPromise = migrateLocalProjects().catch(() => {
      // Leave the local copy in place so a later load can retry.
      migrationPromise = null;
    });
  }
  return migrationPromise;
}

/**
 * Projects whose updatedAt changed between two snapshots: the ones a
 * whole-list mutation needs to persist.
 */
export function diffProjects(prev: AgentProject[] | null, next: AgentProject[]): AgentProject[] {
  if (!prev) return next;
  const prevById = new Map(prev.map((p) => [p.id, p.updatedAt]));
  return next.filter((p) => prevById.get(p.id) !== p.updatedAt);
}

/* ---------- Client-side helpers ---------- */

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

/**
 * Starter ideas shown when an artist has no projects yet. They are only
 * written to the account if the artist picks one, never automatically.
 */
export const STARTER_IDEAS: ReadonlyArray<{ name: string; description: string }> = [
  {
    name: "Debut EP rollout",
    description: "Release plan, promo calendar, and outreach for the next EP.",
  },
  {
    name: "Press kit refresh",
    description: "Bio, one-sheet, and photos for the current EPK.",
  },
];
