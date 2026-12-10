"use client";

import { connectionStatusLabel, isActiveConnection } from "@/lib/integrations/connection-status";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle,
  ClockCounterClockwise,
  MagnifyingGlass,
  Plug,
  SpinnerGap,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { startConnect } from "@/components/integrations/QuickConnect";

interface ToolkitView {
  slug: string;
  name: string;
  blurb: string;
  initial: string;
  accent: string;
  connected: boolean;
  accountId: string | null;
  status: string | null;
}

interface IntegrationsApiResponse {
  configured: boolean;
  toolkits: ToolkitView[];
  error?: string;
  connected_accounts?: {id: string; toolkit_slug: string; status: string}[];
}

interface CatalogApp {
  slug: string;
  name: string;
  description: string;
  logo: string | null;
  categories: string[];
  managedAuth: boolean;
  connected: boolean;
}

export interface OtherAppView {
  slug: string;
  accountId: string;
  status: string;
}

export interface ActivityView {
  id: string;
  summary: string;
  app: string;
  status: "pending" | "running" | "done" | "failed" | "cancelled" | "expired";
  error: string | null;
  createdAt: string;
  arguments?: {key: string; value: string}[];
}

const STATUS_LABEL: Record<ActivityView["status"], string> = {
  pending: "Waiting for your OK",
  running: "Running",
  done: "Done",
  failed: "Didn't go through",
  cancelled: "Cancelled",
  expired: "Expired",
};

function prettySlug(slug: string): string {
  return slug.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Connections (client): the featured apps grid, search across every app our
 * provider supports, other apps the artist connected, and the approval inbox
 * plus history of what the team did through these apps.
 */
export function ConnectionsClient({
  toolkits: initialToolkits,
  otherApps: initialOther = [],
  activity: initialActivity = [],
  justConnected,
  initialStatusError = null,
  children,
}: {
  toolkits: ToolkitView[];
  otherApps?: OtherAppView[];
  activity?: ActivityView[];
  justConnected: string | null;
  initialStatusError?: string | null;
  /** Extra sections (the MCP servers panel) rendered under the apps. */
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const [toolkits, setToolkits] = useState<ToolkitView[]>(initialToolkits);
  const [otherApps, setOtherApps] = useState<OtherAppView[]>(initialOther);
  const [activity, setActivity] = useState<ActivityView[]>(initialActivity);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(initialStatusError);
  const [pendingDisconnect, setPendingDisconnect] = useState<{ slug: string; accountId: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/integrations", { cache: "no-store" });
      const data = (await res.json()) as IntegrationsApiResponse;
      if (!res.ok || !data.configured) {
        setError("App connection status could not be checked. Your last shown connections have been kept.");
        return null;
      }
      setToolkits(data.toolkits);
      const featured = new Set(data.toolkits.map(toolkit => toolkit.slug.toLowerCase()));
      setOtherApps((data.connected_accounts ?? []).filter(account => !featured.has(account.toolkit_slug.toLowerCase())).map(account => ({slug:account.toolkit_slug, accountId:account.id, status:account.status})));
      return data;
    } catch {
      setError("App connection status could not be checked. Check your connection and try again.");
      return null;
    }
  }, []);

  // After returning from the provider's sign-in, refresh status and confirm.
  useEffect(() => {
    if (!justConnected) return;
    refresh().then((data) => {
      const active = data?.connected_accounts?.some(account => account.toolkit_slug.toLowerCase() === justConnected.toLowerCase() && isActiveConnection(account.status));
      const match = initialToolkits.find((t) => t.slug === justConnected);
      if (active) setNotice(`Connected to ${match ? match.name : prettySlug(justConnected)}. Review the available actions before using it.`);
      else if (data) setError("Sign-in returned, but an active connection has not been confirmed. Check the app status before trying again.");
      router.replace("/app/connections");
      router.refresh();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleConnect(slug: string) {
    setBusySlug(slug);
    setError(null);
    const problem = await startConnect(slug, "/app/connections");
    if (problem) {
      setError(problem);
      setBusySlug(null);
    }
    // On success the browser is leaving for the provider's sign-in page.
  }

  async function handleDisconnect(slug: string, accountId: string | null, confirmed = false) {
    if (!accountId) return;
    if (!confirmed) { setPendingDisconnect({ slug, accountId }); return; }
    setPendingDisconnect(null);
    setBusySlug(slug);
    setError(null);
    try {
      const res = await fetch(`/api/integrations/${encodeURIComponent(accountId)}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(typeof data?.error === "string" ? data.error : "Could not remove the connection. Please try again.");
        return;
      }
      setNotice("Connection removed.");
      setOtherApps((apps) => apps.filter((a) => a.accountId !== accountId));
      await refresh();
    } catch {
      setError("Could not remove the connection. Please try again.");
    } finally {
      setBusySlug(null);
    }
  }

  async function decide(id: string, decision: "approve" | "cancel") {
    setBusySlug(`action:${id}`);
    setError(null);
    try {
      const res = await fetch(`/api/agent/actions/${encodeURIComponent(id)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const data = await res.json();
      if (res.ok && data?.action) {
        setActivity((rows) =>
          rows.map((r) => (r.id === id ? { ...r, status: data.action.status, error: data.action.error ?? null } : r)),
        );
      } else {
        setError(typeof data?.error === "string" ? data.error : "That didn't go through. Try again.");
      }
    } catch {
      setError("Couldn't reach the server. Try again.");
    } finally {
      setBusySlug(null);
    }
  }

  const connectedCount = toolkits.filter((t) => t.connected && isActiveConnection(t.status)).length + otherApps.filter((a) => isActiveConnection(a.status)).length;
  const pending = activity.filter((a) => a.status === "pending");
  const history = activity.filter((a) => a.status !== "pending");

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl">Add your tools</h1>
        <p className="mt-2 max-w-2xl text-ink-soft">
          Connect the apps you already use so your team can work in them: check your inbox for replies, put shows on
          your calendar, file your contracts. You sign in with the app itself, we never see your password, and nothing
          gets sent or posted without your OK.{" "}
          <span className="font-medium text-ink">{initialStatusError ? "Connection status unavailable." : `${connectedCount} connected.`}</span>
        </p>
      </header>

      {pendingDisconnect && <section role="alertdialog" aria-label="Confirm disconnect" className="rounded-ap border border-amber-300 bg-amber-50 p-4 text-sm text-ink">
        <p>Remove the {prettySlug(pendingDisconnect.slug)} connection? Your team will lose access to it.</p>
        <div className="mt-3 flex gap-3"><button className="rounded-ap bg-ink px-4 py-2 text-white" onClick={() => void handleDisconnect(pendingDisconnect.slug, pendingDisconnect.accountId, true)}>Confirm disconnect</button><button className="rounded-ap border border-line px-4 py-2" onClick={() => setPendingDisconnect(null)}>Keep connected</button></div>
      </section>}
      {notice && (
        <div role="status" className="mb-6 flex items-start gap-3 rounded-ap border border-line bg-elevated p-4 text-sm shadow-ap">
          <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand" weight="fill" />
          <p>{notice}</p>
        </div>
      )}
      {error && (
        <div role="alert" className="mb-6 rounded-ap border border-line bg-elevated p-4 text-sm text-ink shadow-ap">
          {error}
        </div>
      )}

      {pending.length > 0 && (
        <section className="mb-8 rounded-ap border border-brand/40 bg-brand/5 p-5">
          <h2 className="font-display text-lg font-bold text-ink">Waiting for your OK</h2>
          <p className="mt-1 text-sm text-ink-soft">Your team prepared these. Nothing goes out until you approve.</p>
          <ul className="mt-4 space-y-2">
            {pending.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 rounded-ap border border-line bg-card p-3">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-ink">{a.summary}</span>
                  <span className="block text-xs text-ink-faint">
                    {prettySlug(a.app)} · {new Date(a.createdAt).toLocaleString()}
                  </span>
                </span>
                <details className="w-full rounded-ap border border-line p-3 text-xs">
                  <summary className="cursor-pointer font-semibold">Review selected account and every input</summary>
                  <dl className="mt-3 max-h-80 space-y-3 overflow-y-auto">{(a.arguments ?? []).map(arg => <div key={arg.key}><dt className="font-semibold">{arg.key}</dt><dd className="whitespace-pre-wrap break-words">{arg.value}</dd></div>)}</dl>
                  {!a.arguments?.length && <p>Details unavailable. Cancel and ask for a new request.</p>}
                </details>
                <button
                  type="button"
                  disabled={busySlug !== null || !a.arguments?.length}
                  onClick={() => decide(a.id, "approve")}
                  className="rounded-ap bg-brand px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-deep disabled:opacity-60"
                >
                  {busySlug === `action:${a.id}` ? "Working…" : "Approve"}
                </button>
                <button
                  type="button"
                  disabled={busySlug !== null}
                  onClick={() => decide(a.id, "cancel")}
                  className="text-xs font-semibold text-ink-soft transition hover:text-ink disabled:opacity-60"
                >
                  Cancel
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <h2 className="mb-3 font-display text-xl font-bold text-ink">Popular with artists</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {toolkits.map((t) => {
          const busy = busySlug === t.slug;
          return (
            <section key={t.slug} className="flex flex-col rounded-ap border border-line bg-elevated p-5 shadow-ap">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-ap text-lg font-bold text-white"
                  style={{ backgroundColor: t.accent }}
                >
                  {t.initial}
                </span>
                <div>
                  <h3 className="font-display text-lg leading-tight">{t.name}</h3>
                  {t.connected && (
                    <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                      {connectionStatusLabel(t.status)}
                    </p>
                  )}
                </div>
              </div>
              <p className="mt-3 flex-1 text-sm text-ink-soft">{t.blurb}</p>
              <div className="mt-4 border-t border-line pt-4">
                {t.connected ? (
                  <div className="flex flex-wrap items-center gap-4">
                    {!isActiveConnection(t.status) && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleConnect(t.slug)}
                        className="inline-flex items-center gap-2 rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep disabled:opacity-60"
                      >
                        {busy ? <SpinnerGap className="h-4 w-4 animate-spin" /> : <Plug className="h-4 w-4" />}
                        {busy ? "Starting…" : "Reconnect"}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDisconnect(t.slug, t.accountId)}
                      className="text-sm font-medium text-ink-soft transition hover:text-ink disabled:opacity-50"
                    >
                      {busy ? "Working…" : "Disconnect"}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleConnect(t.slug)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep disabled:opacity-60",
                    )}
                  >
                    {busy ? <SpinnerGap className="h-4 w-4 animate-spin" /> : <Plug className="h-4 w-4" />}
                    {busy ? "Starting…" : "Connect"}
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {otherApps.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 font-display text-xl font-bold text-ink">Your other apps</h2>
          <ul className="divide-y divide-line rounded-ap border border-line bg-card">
            {otherApps.map((a) => (
              <li key={a.accountId} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className="min-w-0 flex-1 font-semibold text-ink">{prettySlug(a.slug)}</span>
                <span className="text-xs uppercase tracking-wider text-brand">{connectionStatusLabel(a.status)}</span>
                <button
                  type="button"
                  disabled={busySlug === a.slug}
                  onClick={() => handleDisconnect(a.slug, a.accountId)}
                  className="text-sm font-medium text-ink-soft transition hover:text-ink disabled:opacity-50"
                >
                  Disconnect
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <AllApps busySlug={busySlug} onConnect={handleConnect} />

      {history.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-bold text-ink">
            <ClockCounterClockwise className="h-5 w-5 text-brand" /> What your team did
          </h2>
          <ul className="divide-y divide-line rounded-ap border border-line bg-card">
            {history.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-ink">{a.summary}</span>
                  {a.error && <span className="block text-xs text-danger">{a.error}</span>}
                </span>
                <span className="text-xs text-ink-faint">{prettySlug(a.app)}</span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                    a.status === "done" ? "bg-emerald-50 text-emerald-700" : "bg-muted text-ink-soft",
                  )}
                >
                  {STATUS_LABEL[a.status]}
                </span>
                <time className="text-xs text-ink-faint" dateTime={a.createdAt}>
                  {new Date(a.createdAt).toLocaleDateString()}
                </time>
              </li>
            ))}
          </ul>
        </section>
      )}

      {children}

      <p className="mt-8 text-xs text-ink-soft">
        Connections are stored and refreshed by our integration provider. Removing a connection revokes your team&apos;s
        access immediately.
      </p>
    </div>
  );
}

/** Search across every app the provider supports. */
function AllApps({ busySlug, onConnect }: { busySlug: string | null; onConnect: (slug: string) => void }) {
  const [query, setQuery] = useState("");
  const [apps, setApps] = useState<CatalogApp[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async (q: string, next: string | null) => {
    const id = ++requestId.current;
    setLoading(true);
    setProblem(null);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (next) params.set("cursor", next);
      const res = await fetch(`/api/integrations/catalog?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (id !== requestId.current) return; // a newer search replaced this one
      if (!res.ok) {
        setProblem(typeof data?.error === "string" ? data.error : "Couldn't load apps.");
        return;
      }
      setApps((prev) => (next && prev ? [...prev, ...data.apps] : data.apps));
      setCursor(typeof data.next_cursor === "string" ? data.next_cursor : null);
    } catch {
      if (id === requestId.current) setProblem("Couldn't load apps.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  // Debounced search; the first load shows the most-used apps.
  useEffect(() => {
    const t = setTimeout(() => load(query.trim(), null), query ? 300 : 0);
    return () => clearTimeout(t);
  }, [query, load]);

  return (
    <section className="mt-10">
      <h2 className="font-display text-xl font-bold text-ink">Browse all apps</h2>
      <p className="mt-1 text-sm text-ink-soft">Hundreds more, like Shopify, Airtable and Calendly. Search for the app you already use.</p>
      <label className="mt-4 flex items-center gap-2 rounded-ap border border-line bg-card px-3 py-2 shadow-ap focus-within:border-brand">
        <MagnifyingGlass className="h-4 w-4 text-ink-faint" aria-hidden />
        <span className="sr-only">Search apps</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search apps, e.g. Shopify, Airtable, Calendly"
          className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint"
        />
      </label>

      {problem && <p className="mt-3 text-sm text-brand">{problem}</p>}

      {apps && apps.length === 0 && !loading && (
        <p className="mt-4 text-sm text-ink-soft">No apps match “{query}”.</p>
      )}

      {apps && apps.length > 0 && (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {apps.map((a) => (
            <li key={a.slug} className="flex min-w-0 items-center gap-3 rounded-ap border border-line bg-card p-3">
              {a.logo ? (
                // External logo from the provider's CDN; small and lazy.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.logo} alt="" loading="lazy" className="h-9 w-9 shrink-0 rounded-ap bg-white object-contain p-1" />
              ) : (
                <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-ap bg-ink text-sm font-bold text-white">
                  {a.name.charAt(0).toUpperCase()}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">{a.name}</span>
                <span className="block truncate text-xs text-ink-faint">{a.description || a.categories.join(" · ")}</span>
              </span>
              {a.connected ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle className="h-4 w-4" weight="fill" /> Connected
                </span>
              ) : (
                <button
                  type="button"
                  disabled={busySlug !== null}
                  onClick={() => onConnect(a.slug)}
                  className="inline-flex items-center gap-1.5 rounded-ap border border-brand px-3 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand hover:text-white disabled:opacity-60"
                >
                  {busySlug === a.slug ? <SpinnerGap className="h-3.5 w-3.5 animate-spin" /> : <Plug className="h-3.5 w-3.5" />}
                  Connect
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex items-center gap-3">
        {loading && (
          <span className="inline-flex items-center gap-2 text-sm text-ink-faint">
            <SpinnerGap className="h-4 w-4 animate-spin" /> Loading apps…
          </span>
        )}
        {!loading && cursor && (
          <button type="button" onClick={() => load(query.trim(), cursor)} className="text-sm font-semibold text-brand hover:underline">
            Show more
          </button>
        )}
      </div>
    </section>
  );
}
