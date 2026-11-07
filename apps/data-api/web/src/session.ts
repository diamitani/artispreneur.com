/**
 * Sign-in for the Studio app.
 *
 * artispreneur.com sends people here as  https://agents.../#token=v1....
 * We move the token into sessionStorage (so it is not left in the address
 * bar or history) and use it for every call. Tokens expire; when one does,
 * the person is sent back to artispreneur.com to get a fresh one.
 */
export interface Me {
  user: { id: string; name: string | null; tier: string; expiresAt: string };
  server: { modelReady: boolean; model: string; shell: boolean; data: boolean };
}

const KEY = "ap-studio-token";
export const SITE_URL = (import.meta.env.VITE_SITE_URL as string | undefined) ?? "https://www.artispreneur.com";
export const SIGN_IN_URL = `${SITE_URL}/api/studio/session`;

function safeGet(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}
function safeSet(value: string | null) {
  try {
    if (value) sessionStorage.setItem(KEY, value);
    else sessionStorage.removeItem(KEY);
  } catch {
    /* private mode: token lives for this page only */
  }
}

let memoryToken: string | null = null;

export function takeTokenFromUrl(): void {
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const token = hash.get("token");
  if (token) {
    memoryToken = token;
    safeSet(token);
    history.replaceState(null, "", window.location.pathname + window.location.search);
  }
}

export function getToken(): string | null {
  return memoryToken ?? safeGet();
}

export function setToken(token: string | null) {
  memoryToken = token;
  safeSet(token);
}

export async function fetchMe(): Promise<Me | { error: string }> {
  const token = getToken();
  if (!token) return { error: "missing_token" };
  const res = await fetch(`/studio-api/me?token=${encodeURIComponent(token)}`);
  if (!res.ok) return { error: ((await res.json().catch(() => ({}))) as { error?: string }).error ?? `http_${res.status}` };
  return (await res.json()) as Me;
}

export async function devSignIn(): Promise<boolean> {
  const res = await fetch("/studio-api/dev-session", { method: "POST" });
  if (!res.ok) return false;
  setToken(((await res.json()) as { token: string }).token);
  return true;
}

export interface SkillCard {
  name: string;
  title: string;
  kind: "skill" | "specialist";
  description: string;
}
export interface AgentCard {
  slug: string;
  name: string;
  team: "artist" | "label";
  department: string;
  reportsTo: string | null;
  tagline: string;
  mission: string;
  skills: SkillCard[];
  handoffs: { to: string; when: string }[];
  realWorldTools: string[];
  kpis: string[];
  sourceCount: number;
}
export interface Catalog {
  agents: AgentCard[];
  teams: { id: "artist" | "label"; name: string; lead: string; description: string }[];
}

export async function fetchCatalog(): Promise<Catalog> {
  const res = await fetch("/studio-api/catalog");
  if (!res.ok) throw new Error(`catalog_${res.status}`);
  return (await res.json()) as Catalog;
}
