"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, Plug, SpinnerGap } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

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
}

/**
 * Connections dashboard (client). Renders the curated toolkit grid; Connect
 * sends the browser to Composio's OAuth URL, Disconnect removes the account,
 * and a `?connected=<slug>` return param triggers a status refresh plus a
 * confirmation banner.
 */
export function ConnectionsClient({
  toolkits: initialToolkits,
  justConnected,
}: {
  toolkits: ToolkitView[];
  justConnected: string | null;
}) {
  const router = useRouter();
  const [toolkits, setToolkits] = useState<ToolkitView[]>(initialToolkits);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/integrations", { cache: "no-store" });
      const data = (await res.json()) as IntegrationsApiResponse;
      if (res.ok && data.configured) setToolkits(data.toolkits);
    } catch {
      // Refresh is best-effort; the page already rendered server state.
    }
  }, []);

  // After returning from Composio's OAuth flow, refresh status and confirm.
  useEffect(() => {
    if (!justConnected) return;
    refresh().then(() => {
      const match = initialToolkits.find((t) => t.slug === justConnected);
      setNotice(
        match
          ? `Connected to ${match.name}. Your agents can now work through it.`
          : "Connection finished — refreshing status.",
      );
      router.replace("/app/connections");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleConnect(slug: string) {
    setBusySlug(slug);
    setError(null);
    try {
      const res = await fetch("/api/integrations/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toolkit_slug: slug }),
      });
      const data = await res.json();
      if (!res.ok || !data.redirect_url) {
        setError(
          typeof data?.error === "string"
            ? data.error
            : "Could not start the connection. Please try again.",
        );
        return;
      }
      // Composio's hosted OAuth page — the browser leaves our app here and
      // comes back to /app/connections?connected=<slug>.
      window.location.href = data.redirect_url as string;
    } catch {
      setError("Could not start the connection. Please try again.");
    } finally {
      setBusySlug(null);
    }
  }

  async function handleDisconnect(slug: string, accountId: string | null) {
    if (!accountId) return;
    if (!window.confirm("Remove this connection? Agents will lose access to it.")) return;
    setBusySlug(slug);
    setError(null);
    try {
      const res = await fetch(
        `/api/integrations/${encodeURIComponent(accountId)}`,
        { method: "DELETE" },
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(
          typeof data?.error === "string"
            ? data.error
            : "Could not remove the connection. Please try again.",
        );
        return;
      }
      setNotice("Connection removed.");
      await refresh();
    } catch {
      setError("Could not remove the connection. Please try again.");
    } finally {
      setBusySlug(null);
    }
  }

  const connectedCount = toolkits.filter((t) => t.connected).length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl">Connections</h1>
        <p className="mt-2 max-w-2xl text-ink-soft">
          Plug in the apps your artist business runs on. Your agents act
          through your connections — credentials stay with the provider, never
          with us.{" "}
          <span className="font-medium text-ink">
            {connectedCount} of {toolkits.length} connected.
          </span>
        </p>
      </header>

      {notice && (
        <div
          role="status"
          className="mb-6 flex items-start gap-3 rounded-ap border border-line bg-elevated p-4 text-sm shadow-ap"
        >
          <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand" weight="fill" />
          <p>{notice}</p>
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="mb-6 rounded-ap border border-line bg-elevated p-4 text-sm text-ink shadow-ap"
        >
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {toolkits.map((t) => {
          const busy = busySlug === t.slug;
          return (
            <section
              key={t.slug}
              className="flex flex-col rounded-ap border border-line bg-elevated p-5 shadow-ap"
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-ap text-lg font-bold text-white"
                  style={{ backgroundColor: t.accent }}
                >
                  {t.initial}
                </span>
                <div>
                  <h2 className="font-display text-lg leading-tight">{t.name}</h2>
                  {t.connected && (
                    <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                      Connected{t.status ? ` · ${t.status.toLowerCase()}` : ""}
                    </p>
                  )}
                </div>
              </div>
              <p className="mt-3 flex-1 text-sm text-ink-soft">{t.blurb}</p>
              <div className="mt-4 border-t border-line pt-4">
                {t.connected ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDisconnect(t.slug, t.accountId)}
                    className="text-sm font-medium text-ink-soft transition hover:text-ink disabled:opacity-50"
                  >
                    {busy ? "Working…" : "Disconnect"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleConnect(t.slug)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep disabled:opacity-60",
                    )}
                  >
                    {busy ? (
                      <SpinnerGap className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plug className="h-4 w-4" />
                    )}
                    {busy ? "Starting…" : "Connect"}
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <p className="mt-8 text-xs text-ink-soft">
        Connections are stored and refreshed by our integration provider. Removing
        a connection revokes the agent&apos;s access immediately.
      </p>
    </div>
  );
}
