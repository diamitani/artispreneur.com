"use client";

import { isActiveConnection } from "@/lib/integrations/connection-status";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle, Plug, SpinnerGap } from "@phosphor-icons/react";

/**
 * Start connecting an app: ask the server for the provider's sign-in link and
 * send the browser there. Returns an error message, or null if the browser
 * is on its way.
 */
export async function startConnect(slug: string, returnTo = "/app/connections"): Promise<string | null> {
  try {
    const res = await fetch("/api/integrations/connect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toolkit_slug: slug, return_to: returnTo }),
    });
    const data = await res.json();
    if (!res.ok || typeof data?.redirect_url !== "string") {
      return typeof data?.error === "string" ? data.error : "Could not start the connection. Please try again.";
    }
    window.location.href = data.redirect_url;
    return null;
  } catch {
    return "Could not start the connection. Please try again.";
  }
}

interface ToolkitState {
  slug: string;
  name: string;
  blurb: string;
  initial: string;
  accent: string;
  connected: boolean;
  status: string | null;
}

/** The apps that unlock the most for a new artist, in order. */
export const STARTER_APPS = ["gmail", "googlecalendar", "googledrive", "instagram"] as const;

/**
 * A short "connect your apps" list for onboarding and Home. Reads live
 * status from /api/integrations and hides itself when connections aren't
 * switched on for this site, so it never shows buttons that can't work.
 */
export function QuickConnect({
  slugs = [...STARTER_APPS],
  returnTo = "/app/home",
  title = "Connect your apps",
  subtitle = "Let your team work where you already work. Sign in once per app; you approve anything that gets sent or posted.",
}: {
  slugs?: string[];
  returnTo?: string;
  title?: string;
  subtitle?: string;
}) {
  const [apps, setApps] = useState<ToolkitState[] | null>(null);
  const [hidden, setHidden] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/integrations", { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok || !data?.configured || !Array.isArray(data.toolkits)) {
          setHidden(true);
          return;
        }
        const bySlug = new Map((data.toolkits as ToolkitState[]).map((t) => [t.slug, t]));
        setApps(slugs.map((s) => bySlug.get(s)).filter((t): t is ToolkitState => Boolean(t)).map((t) => ({...t, connected: t.connected && isActiveConnection(t.status)})));
      })
      .catch(() => !cancelled && setHidden(true));
    return () => {
      cancelled = true;
    };
    // slugs is a constant list per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (hidden || (apps && apps.length === 0)) return null;
  const allConnected = apps !== null && apps.every((a) => a.connected);

  return (
    <section className="rounded-ap border border-line bg-card p-5 shadow-ap">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-ink">{allConnected ? "Your apps are connected" : title}</h2>
          <p className="mt-1 max-w-xl text-sm text-ink-soft">{subtitle}</p>
        </div>
        <Link href="/app/connections" className="text-sm font-semibold text-brand hover:underline">
          All apps
        </Link>
      </div>

      {apps === null ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-ink-faint">
          <SpinnerGap className="h-4 w-4 animate-spin" /> Checking your apps…
        </div>
      ) : (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {apps.map((a) => (
            <li key={a.slug} className="flex min-w-0 items-center gap-3 rounded-ap border border-line bg-bg p-3">
              <span
                aria-hidden
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-ap text-sm font-bold text-white"
                style={{ backgroundColor: a.accent }}
              >
                {a.initial}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">{a.name}</span>
                <span className="block truncate text-xs text-ink-faint">{a.blurb}</span>
              </span>
              {a.connected ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle className="h-4 w-4" weight="fill" /> Connected
                </span>
              ) : (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={async () => {
                    setBusy(a.slug);
                    setError(null);
                    const problem = await startConnect(a.slug, returnTo);
                    if (problem) {
                      setError(problem);
                      setBusy(null);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-deep disabled:opacity-60"
                >
                  {busy === a.slug ? <SpinnerGap className="h-3.5 w-3.5 animate-spin" /> : <Plug className="h-3.5 w-3.5" />}
                  Connect
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
