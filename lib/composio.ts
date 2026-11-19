/**
 * Composio integrations client (server-only).
 *
 * Lets artists connect the apps their business runs on (Gmail, Drive,
 * Spotify, …) so agents can act through those connections on their behalf.
 *
 * Docs: https://docs.composio.dev/reference/api-reference/connected-accounts
 * API base (per current Composio docs): https://backend.composio.dev/api/v3.1
 * Auth: project API key in the `x-api-key` header.
 *
 * OAuth flow (Composio-managed, current as of 2026-09-18):
 *   1. Resolve the toolkit slug -> auth config via
 *      GET /api/v3.1/auth_configs?toolkit_slug=<slug> (prefer the
 *      Composio-managed, enabled config).
 *   2. Create an auth link session via
 *      POST /api/v3.1/connected_accounts/link { auth_config_id, user_id, callback_url }
 *      -> { redirect_url }. Send the user's browser there; Composio handles
 *      consent and token storage/refresh. Credentials never touch our app.
 *
 * Fail-safe contract: when COMPOSIO_API_KEY is absent, every function returns
 * `{ configured: false }` — never throws, never fabricates a success.
 */
import "server-only";

/** Current per https://docs.composio.dev/reference (v3.1). */
const COMPOSIO_BASE = "https://backend.composio.dev/api/v3.1";

const FETCH_TIMEOUT_MS = 20_000;

function apiKey(): string | null {
  return process.env.COMPOSIO_API_KEY || null;
}

/**
 * End-user isolation. COMPOSIO_API_KEY must be the key of the dedicated
 * end-user project (scripts/composio/create-project.ts), and every call is
 * keyed by the artist's Supabase auth user id. Anything that is not a UUID
 * (an email, "default", an admin id) is refused so a connection can never
 * land on a shared or guessable identity.
 */
const USER_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isComposioUserId(userId: unknown): userId is string {
  return typeof userId === "string" && USER_ID_RE.test(userId);
}

/** True when the server can talk to Composio. */
export function isConfigured(): boolean {
  return Boolean(apiKey());
}

export interface CuratedToolkit {
  slug: string;
  name: string;
  blurb: string;
  /** Letter tile fallback. */
  initial: string;
  /** Tile background (hex, applied inline so Tailwind safelisting is a non-issue). */
  accent: string;
}

/**
 * Curated, artist-relevant integrations. Slugs are canonical Composio toolkit
 * slugs (lowercase brand names), verified against Composio's catalog.
 */
export const CURATED_TOOLKITS: CuratedToolkit[] = [
  {
    slug: "gmail",
    name: "Gmail",
    blurb: "Booking inquiries and fan mail — agents draft, label, and send from your inbox.",
    initial: "G",
    accent: "#c0392b",
  },
  {
    slug: "googledrive",
    name: "Google Drive",
    blurb: "Stems, artwork, and contracts — agents find and organize your files.",
    initial: "D",
    accent: "#1a73e8",
  },
  {
    slug: "canva",
    name: "Canva",
    blurb: "Flyers, covers, and decks — agents start designs from your team work.",
    initial: "C",
    accent: "#00c4cc",
  },
  {
    slug: "googleslides",
    name: "Google Slides",
    blurb: "Pitch decks and label meetings — send any team output straight to Slides.",
    initial: "S",
    accent: "#f4b400",
  },
  {
    slug: "googledocs",
    name: "Google Docs",
    blurb: "Bios, press releases, and plans — open team outputs as shareable Docs.",
    initial: "D",
    accent: "#4285f4",
  },
  {
    slug: "one_drive",
    name: "OneDrive",
    blurb: "PowerPoint and Office files — keep decks and docs in your Microsoft cloud.",
    initial: "O",
    accent: "#0078d4",
  },
  {
    slug: "googlecalendar",
    name: "Google Calendar",
    blurb: "Gigs, sessions, and deadlines — keep your schedule in sync.",
    initial: "C",
    accent: "#0b8043",
  },
  {
    slug: "googlesheets",
    name: "Google Sheets",
    blurb: "Royalty statements and budgets — agents read and update your sheets.",
    initial: "S",
    accent: "#137333",
  },
  {
    slug: "spotify",
    name: "Spotify",
    blurb: "Your artist profile and playlists — track listeners and pitches.",
    initial: "S",
    accent: "#1db954",
  },
  {
    slug: "youtube",
    name: "YouTube",
    blurb: "Music videos and uploads — manage your channel and metadata.",
    initial: "Y",
    accent: "#ff0000",
  },
  {
    slug: "instagram",
    name: "Instagram",
    blurb: "Promo and content — draft posts and track engagement.",
    initial: "I",
    accent: "#c13584",
  },
  {
    slug: "tiktok",
    name: "TikTok",
    blurb: "Short-form promo — plan clips and track what lands.",
    initial: "T",
    accent: "#111111",
  },
  {
    slug: "slack",
    name: "Slack",
    blurb: "Team comms — agents post updates to your channels.",
    initial: "S",
    accent: "#4a154b",
  },
  {
    slug: "notion",
    name: "Notion",
    blurb: "Release plans and press kits — one workspace for the rollout.",
    initial: "N",
    accent: "#000000",
  },
  {
    slug: "mailchimp",
    name: "Mailchimp",
    blurb: "Fan newsletter — grow your list and email it on release day.",
    initial: "M",
    accent: "#ffe01b",
  },
  {
    slug: "dropbox",
    name: "Dropbox",
    blurb: "Masters and large files — share and organize without the zip dance.",
    initial: "D",
    accent: "#0061ff",
  },
];

export const CURATED_SLUGS: ReadonlySet<string> = new Set(
  CURATED_TOOLKITS.map((t) => t.slug),
);

export interface ConnectedAccount {
  id: string;
  toolkit_slug: string;
  status: string;
  alias: string | null;
}

type FetchOutcome =
  | { configured: false }
  | { configured: true; ok: false; status: number }
  | { configured: true; ok: true; data: any };

async function composioFetch(
  path: string,
  init?: Omit<RequestInit, "headers"> & { headers?: Record<string, string> },
): Promise<FetchOutcome> {
  const key = apiKey();
  if (!key) return { configured: false };
  let res: Response;
  try {
    res = await fetch(`${COMPOSIO_BASE}${path}`, {
      ...init,
      headers: {
        "x-api-key": key,
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch (err) {
    console.error(
      `[composio] ${init?.method ?? "GET"} ${path} network error:`,
      err instanceof Error ? err.message : "unknown",
    );
    return { configured: true, ok: false, status: 0 };
  }
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    // Presence and status only — never log the key or full bodies.
    console.error(
      `[composio] ${init?.method ?? "GET"} ${path} -> ${res.status} ${body.slice(0, 160)}`,
    );
    return { configured: true, ok: false, status: res.status };
  }
  const data = await res.json().catch(() => null);
  return { configured: true, ok: true, data };
}

/**
 * Raw Composio toolkit catalog (name/logo per slug). The dashboard shows the
 * curated list; this is the live passthrough for future use.
 */
export async function listToolkits(
  limit = 50,
): Promise<
  | { configured: false }
  | { configured: true; toolkits: Array<{ slug: string; name: string; logo: string | null }> }
> {
  const res = await composioFetch(`/toolkits?limit=${limit}`);
  if (!res.configured) return { configured: false };
  if (!res.ok) return { configured: true, toolkits: [] };
  const items = (res.data?.items ?? []) as any[];
  return {
    configured: true,
    toolkits: items.map((t) => ({
      slug: String(t.slug ?? ""),
      name: String(t.name ?? t.slug ?? ""),
      logo: typeof t.logo === "string" ? t.logo : null,
    })),
  };
}

interface AuthConfigSummary {
  id: string;
  is_composio_managed: boolean;
  status: string;
  is_disabled: boolean;
}

async function resolveAuthConfigId(
  toolkitSlug: string,
): Promise<{ configured: false } | { configured: true; authConfigId: string | null }> {
  const res = await composioFetch(
    `/auth_configs?toolkit_slug=${encodeURIComponent(toolkitSlug)}`,
  );
  if (!res.configured) return { configured: false };
  if (!res.ok) return { configured: true, authConfigId: null };
  const items = (res.data?.items ?? []) as AuthConfigSummary[];
  const enabled = items.filter(
    (c) => c.status !== "DISABLED" && c.is_disabled !== true,
  );
  if (enabled.length === 0) return { configured: true, authConfigId: null };
  const managed = enabled.find((c) => c.is_composio_managed === true);
  return { configured: true, authConfigId: (managed ?? enabled[0]).id };
}

/**
 * Like resolveAuthConfigId, but when the project has no sign-in setup for the
 * app yet, create one that uses Composio's own login (managed auth). Apps that
 * need the developer's own credentials can't be created this way and stay null.
 */
async function ensureAuthConfigId(
  toolkitSlug: string,
): Promise<{ configured: false } | { configured: true; authConfigId: string | null }> {
  const resolved = await resolveAuthConfigId(toolkitSlug);
  if (!resolved.configured || resolved.authConfigId) return resolved;
  const created = await composioFetch("/auth_configs", {
    method: "POST",
    body: JSON.stringify({
      toolkit: { slug: toolkitSlug },
      auth_config: { type: "use_composio_managed_auth" },
    }),
  });
  if (!created.configured) return { configured: false };
  if (!created.ok) return { configured: true, authConfigId: null };
  const id: unknown = created.data?.auth_config?.id;
  return { configured: true, authConfigId: typeof id === "string" && id ? id : null };
}

export type InitiateResult =
  | { configured: false }
  | { configured: true; redirect_url: string }
  | { configured: true; error: string };

/**
 * Start an OAuth connection for a user. Resolves the toolkit's auth config,
 * creates a Composio Connect Link session, and returns the URL to send the
 * user's browser to. Never throws; failures come back as `{ error }`.
 */
export async function initiateConnection(
  userId: string,
  toolkitSlug: string,
  callbackUrl?: string,
): Promise<InitiateResult> {
  if (!isConfigured()) return { configured: false };
  if (!isComposioUserId(userId)) return { configured: true, error: "Sign in again to connect apps." };
  const resolved = await ensureAuthConfigId(toolkitSlug);
  if (!resolved.configured) return { configured: false };
  if (!resolved.authConfigId) {
    return {
      configured: true,
      error:
        "This app can't be connected automatically yet. It needs its own sign-in setup in the Composio dashboard.",
    };
  }
  const res = await composioFetch("/connected_accounts/link", {
    method: "POST",
    body: JSON.stringify({
      auth_config_id: resolved.authConfigId,
      user_id: userId,
      ...(callbackUrl ? { callback_url: callbackUrl } : {}),
    }),
  });
  if (!res.configured) return { configured: false };
  if (!res.ok) {
    return {
      configured: true,
      error: "Could not start the connection. Please try again.",
    };
  }
  const redirectUrl: unknown =
    res.data?.redirect_url ?? res.data?.redirect_uri ?? null;
  if (typeof redirectUrl !== "string" || !redirectUrl.startsWith("https://")) {
    return {
      configured: true,
      error: "The connection service returned an invalid sign-in link.",
    };
  }
  return { configured: true, redirect_url: redirectUrl };
}

export type ListAccountsResult =
  | { configured: false }
  | { configured: true; accounts: ConnectedAccount[]; error?: string };

/** All connected accounts for one of our users (PRIVATE by default). */
export async function listConnectedAccounts(
  userId: string,
): Promise<ListAccountsResult> {
  if (!isConfigured()) return { configured: false };
  if (!isComposioUserId(userId)) return { configured: true, accounts: [] };
  const res = await composioFetch(
    `/connected_accounts?user_ids=${encodeURIComponent(userId)}&limit=100`,
  );
  if (!res.configured) return { configured: false };
  if (!res.ok) return { configured: true, accounts: [], error: "App connection status could not be checked. Please try again." };
  // Defense in depth: keep only accounts that are explicitly this user's.
  const items = ((res.data?.items ?? []) as any[]).filter(
    (a) => a?.user_id === undefined || a.user_id === userId,
  );
  return {
    configured: true,
    accounts: items.map((a) => ({
      id: String(a.id ?? ""),
      toolkit_slug: String(a.toolkit?.slug ?? ""),
      status: String(a.status ?? ""),
      alias: typeof a.alias === "string" ? a.alias : null,
    })),
  };
}

export type DisconnectResult =
  | { configured: false }
  | { configured: true; ok: boolean };

/** Delete a connected account. Callers must verify ownership first. */
export async function disconnectAccount(
  accountId: string,
): Promise<DisconnectResult> {
  const res = await composioFetch(
    `/connected_accounts/${encodeURIComponent(accountId)}`,
    { method: "DELETE" },
  );
  if (!res.configured) return { configured: false };
  return { configured: true, ok: res.ok };
}

export type ExecuteResult =
  | { configured: false }
  | { configured: true; ok: true; data: unknown }
  | { configured: true; ok: false; error: string };

/**
 * Run one Composio tool as a user (POST /api/v3.1/tools/execute/{slug}).
 * Pass structured `args`, or a natural-language `text` task when the tool's
 * schema isn't pinned down (Composio fills the arguments).
 */
export async function executeTool(
  userId: string,
  toolSlug: string,
  input: { args: Record<string, unknown>; connectedAccountId?: string } | { text: string; connectedAccountId?: string },
): Promise<ExecuteResult> {
  if (!isConfigured()) return { configured: false };
  if (!isComposioUserId(userId)) return { configured: true, ok: false, error: "Sign in again to use your apps." };
  if (input.connectedAccountId) {
    // A connected account id is only usable by the user it belongs to.
    const listed = await listConnectedAccounts(userId);
    if (!listed.configured) return { configured: false };
    if (!listed.accounts.some((a) => a.id === input.connectedAccountId)) {
      return { configured: true, ok: false, error: "That app connection isn't yours." };
    }
  }
  const body: Record<string, unknown> = { user_id: userId };
  if (input.connectedAccountId) body.connected_account_id = input.connectedAccountId;
  if ("args" in input) body.arguments = input.args;
  else body.text = input.text;
  const res = await composioFetch(`/tools/execute/${encodeURIComponent(toolSlug)}`, {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (!res.configured) return { configured: false };
  if (!res.ok) return { configured: true, ok: false, error: `The app returned an error (${res.status}).` };
  const d = res.data as { successful?: boolean; error?: unknown; data?: unknown } | null;
  if (d && d.successful === false) {
    return { configured: true, ok: false, error: typeof d.error === "string" ? d.error : "The app couldn't complete that." };
  }
  return { configured: true, ok: true, data: d?.data ?? d };
}

/* ------------------------------------------------------------------ */
/* Full app catalog and per-app actions                                  */
/* ------------------------------------------------------------------ */

/** Toolkit slugs the artist has a working (ACTIVE) connection for. */
export function activeToolkitSlugs(accounts: ConnectedAccount[]): string[] {
  const slugs = accounts
    .filter((a) => a.status.toUpperCase() === "ACTIVE" && a.toolkit_slug)
    .map((a) => a.toolkit_slug.toLowerCase());
  return Array.from(new Set(slugs));
}

export interface CatalogApp {
  slug: string;
  name: string;
  description: string;
  logo: string | null;
  categories: string[];
  /** Composio provides the login, so artists can connect it with one click. */
  managedAuth: boolean;
  toolsCount: number;
}

export type CatalogResult =
  | { configured: false }
  | { configured: true; apps: CatalogApp[]; nextCursor: string | null; total: number; error?: string };

/**
 * Search every app Composio supports (hundreds), most-used first. The
 * curated list stays the default view; this powers "Browse all apps".
 */
export async function listCatalog(opts: {
  search?: string;
  cursor?: string;
  limit?: number;
} = {}): Promise<CatalogResult> {
  const params = new URLSearchParams();
  params.set("limit", String(Math.min(Math.max(opts.limit ?? 30, 1), 60)));
  params.set("sort_by", "usage");
  if (opts.search) params.set("search", opts.search.slice(0, 80));
  if (opts.cursor) params.set("cursor", opts.cursor.slice(0, 200));
  const res = await composioFetch(`/toolkits?${params.toString()}`);
  if (!res.configured) return { configured: false };
  if (!res.ok) return { configured: true, apps: [], nextCursor: null, total: 0, error: "Apps could not be loaded. Please try again." };
  const items = (res.data?.items ?? []) as any[];
  return {
    configured: true,
    apps: items
      .filter((t) => typeof t?.slug === "string" && t.slug)
      .map((t) => ({
        slug: String(t.slug),
        name: String(t.name ?? t.slug),
        description: typeof t.meta?.description === "string" ? t.meta.description.slice(0, 220) : "",
        logo: typeof t.meta?.logo === "string" && t.meta.logo.startsWith("https://") ? t.meta.logo : null,
        categories: Array.isArray(t.meta?.categories)
          ? t.meta.categories.map((c: any) => String(c?.name ?? c?.id ?? "")).filter(Boolean).slice(0, 3)
          : [],
        managedAuth: Array.isArray(t.composio_managed_auth_schemes) && t.composio_managed_auth_schemes.length > 0,
        toolsCount: Number(t.meta?.tools_count ?? 0) || 0,
      })),
    nextCursor: typeof res.data?.next_cursor === "string" ? res.data.next_cursor : null,
    total: Number(res.data?.total_items ?? items.length) || items.length,
  };
}

export interface AppTool {
  slug: string;
  name: string;
  description: string;
  toolkitSlug: string;
  toolkitName: string;
  tags: string[];
  inputSchema: unknown;
}

function toAppTool(t: any): AppTool | null {
  if (!t || typeof t.slug !== "string") return null;
  return {
    slug: t.slug,
    name: String(t.name ?? t.slug),
    description: String(t.human_description ?? t.description ?? "").slice(0, 400),
    toolkitSlug: String(t.toolkit?.slug ?? "").toLowerCase(),
    toolkitName: String(t.toolkit?.name ?? t.toolkit?.slug ?? ""),
    tags: Array.isArray(t.tags) ? t.tags.map(String) : [],
    inputSchema: t.input_parameters ?? {},
  };
}

/** Search one app's actions (e.g. toolkit "gmail", query "send email"). */
export async function listTools(opts: {
  toolkitSlug: string;
  query?: string;
  limit?: number;
}): Promise<{ configured: false } | { configured: true; tools: AppTool[] }> {
  const params = new URLSearchParams();
  params.set("toolkit_slug", opts.toolkitSlug);
  params.set("limit", String(Math.min(Math.max(opts.limit ?? 8, 1), 25)));
  if (opts.query) params.set("query", opts.query.slice(0, 120));
  const res = await composioFetch(`/tools?${params.toString()}`);
  if (!res.configured) return { configured: false };
  if (!res.ok) return { configured: true, tools: [] };
  const items = (res.data?.items ?? []) as any[];
  return {
    configured: true,
    tools: items
      .filter((t) => t?.is_deprecated !== true)
      .map(toAppTool)
      .filter((t): t is AppTool => t !== null),
  };
}

/** One action's definition, used to check its app and kind before running it. */
export async function getTool(
  toolSlug: string,
): Promise<{ configured: false } | { configured: true; tool: AppTool | null }> {
  const res = await composioFetch(`/tools/${encodeURIComponent(toolSlug)}`);
  if (!res.configured) return { configured: false };
  if (!res.ok) return { configured: true, tool: null };
  return { configured: true, tool: toAppTool(res.data) };
}
