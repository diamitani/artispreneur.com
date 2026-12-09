"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface Grant { clientId: string; name: string; uri: string; scopes: string[]; grantedAt: string }

/** Settings → AI apps connected over MCP (Claude, ChatGPT, Grok…), with disconnect. */
export function ConnectedAppsCard() {
  const [grants, setGrants] = useState<Grant[] | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    void fetch("/api/oauth/grants", { cache: "no-store" }).then(async (r) => {
      const d = await r.json();
      setGrants(d.grants ?? []);
    }).catch(() => setGrants([]));
  }, []);

  async function disconnect(g: Grant) {
    setMessage("");
    const r = await fetch(`/api/oauth/grants?clientId=${encodeURIComponent(g.clientId)}`, { method: "DELETE" });
    if (r.ok) { setGrants((list) => (list ?? []).filter((x) => x.clientId !== g.clientId)); setMessage(`${g.name} disconnected.`); }
    else setMessage("Could not disconnect that app. Try again.");
  }

  return (
    <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
      <h2 className="font-display text-lg">AI apps connected to your account</h2>
      <p className="mt-2 text-sm text-ink-soft">
        Claude, ChatGPT, Grok and other AI apps you&apos;ve connected through the Artispreneur MCP server.{" "}
        <Link href="/developers" className="underline">How to connect one</Link>.
      </p>
      {grants === null ? (
        <p className="mt-3 text-sm text-ink-soft">Loading…</p>
      ) : grants.length === 0 ? (
        <p className="mt-3 text-sm text-ink-soft">No outside apps are connected. When you connect Claude, ChatGPT or another AI app, it shows here and you can remove its access any time.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line text-sm">
          {grants.map((g) => (
            <li key={g.clientId} className="flex items-center justify-between gap-3 py-2">
              <span>
                <span className="font-semibold text-ink">{g.name}</span>
                <span className="ml-2 text-xs text-ink-soft">since {new Date(g.grantedAt).toLocaleDateString()}</span>
              </span>
              <button type="button" onClick={() => void disconnect(g)} className="rounded border border-line px-3 py-1 text-xs font-semibold hover:bg-muted">
                Disconnect
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="mt-2 text-sm">{message}</p>
    </section>
  );
}
