"use client";

/**
 * "Add your tools" → MCP servers: the artist's own remote MCP servers
 * (connect / re-check / disconnect, per user) plus the Artispreneur MCP
 * servers they can plug into other AI apps.
 */
import { useState } from "react";
import type { McpServerView } from "@/lib/mcp-client/servers";

export interface HostedMcpServer {
  name: string;
  url: string;
  description: string;
}

const STATUS: Record<McpServerView["status"], { label: string; tone: string }> = {
  connected: { label: "Connected", tone: "bg-success/10 text-success" },
  pending: { label: "Checking", tone: "bg-gold-soft text-gold-ink" },
  error: { label: "Needs attention", tone: "bg-danger/10 text-danger" },
};

export function McpServersPanel({
  initial,
  hosted,
  available,
  toolsLive,
}: {
  initial: McpServerView[];
  hosted: HostedMcpServer[];
  available: boolean;
  toolsLive: boolean;
}) {
  const [servers, setServers] = useState(initial);
  const [form, setForm] = useState({ name: "", url: "", token: "" });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy("add");
    setError(null);
    const res = await fetch("/api/mcp-servers", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) return setError(data.error ?? "Couldn't add that server.");
    setServers((s) => [...s, data.server]);
    setForm({ name: "", url: "", token: "" });
  }

  async function act(id: string, method: "POST" | "DELETE") {
    setBusy(id);
    setError(null);
    const res = await fetch(`/api/mcp-servers/${id}`, { method });
    const data = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) return setError(data.error ?? "That didn't work.");
    setServers((s) => (method === "DELETE" ? s.filter((x) => x.id !== id) : s.map((x) => (x.id === id ? data.server : x))));
  }

  return (
    <section aria-labelledby="mcp-servers" className="mt-12">
      <h2 id="mcp-servers" className="font-display text-2xl">MCP servers</h2>
      <p className="mt-1 max-w-2xl text-sm text-ink-soft">
        Add any remote MCP server you use (https only). Your team can use its read and write tools. Changes show the exact action for your confirmation, then run through your own connection.
        {!toolsLive && " Tool use in chat switches on once the server setting is enabled for this deployment."}
      </p>

      {available ? (
        <>
          <ul className="mt-4 space-y-3">
            {servers.length === 0 && <li className="text-sm text-ink-soft">No MCP servers yet.</li>}
            {servers.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-ap border border-line bg-elevated p-4">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">
                    {s.name}{" "}
                    <span className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS[s.status].tone}`}>{STATUS[s.status].label}</span>
                  </p>
                  <p className="truncate text-xs text-ink-soft">{s.url}{s.hasToken ? " · token saved (encrypted)" : ""}</p>
                  <p className="text-xs text-ink-soft">
                    {s.status === "connected" ? `${s.toolCount} tools, ${s.readOnlyToolCount} marked read-only; writes supported with confirmation` : s.lastError ?? ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button type="button" disabled={busy === s.id} onClick={() => act(s.id, "POST")} className="rounded-ap border border-line px-3 py-1.5 text-sm hover:border-brand disabled:opacity-50">
                    Re-check
                  </button>
                  <button type="button" disabled={busy === s.id} onClick={() => act(s.id, "DELETE")} className="rounded-ap border border-line px-3 py-1.5 text-sm text-danger hover:border-danger disabled:opacity-50">
                    Disconnect
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <form onSubmit={add} className="mt-4 grid gap-3 rounded-ap border border-line bg-elevated p-4 sm:grid-cols-[1fr_2fr_1.5fr_auto]">
            <label className="text-xs font-semibold text-ink-soft">Name
              <input required maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-ap border border-line bg-canvas px-2 py-1.5 text-sm text-ink" placeholder="My notes" />
            </label>
            <label className="text-xs font-semibold text-ink-soft">Server URL
              <input required type="url" pattern="https://.*" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} className="mt-1 w-full rounded-ap border border-line bg-canvas px-2 py-1.5 text-sm text-ink" placeholder="https://example.com/mcp" />
            </label>
            <label className="text-xs font-semibold text-ink-soft">Bearer token (optional)
              <input type="password" autoComplete="off" value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} className="mt-1 w-full rounded-ap border border-line bg-canvas px-2 py-1.5 text-sm text-ink" />
            </label>
            <button type="submit" disabled={busy === "add"} className="self-end rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-50">
              {busy === "add" ? "Connecting…" : "Connect"}
            </button>
          </form>
          {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
        </>
      ) : (
        <p className="mt-4 text-sm text-ink-soft">Adding your own MCP servers isn&apos;t switched on for this deployment yet.</p>
      )}

      <h3 className="mt-8 font-display text-lg">Use Artispreneur in other AI apps</h3>
      <p className="mt-1 text-sm text-ink-soft">Add these to Claude, ChatGPT, Cursor or any MCP client. You sign in with your Artispreneur account; each server only sees your own data.</p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {hosted.map((h) => (
          <li key={h.url} className="min-w-0 rounded-ap border border-line bg-elevated p-4">
            <p className="font-semibold text-ink">{h.name}</p>
            <p className="text-sm text-ink-soft">{h.description}</p>
            <div className="mt-2 flex items-center gap-2">
              <code className="min-w-0 truncate rounded bg-canvas px-2 py-1 text-xs">{h.url}</code>
              <button type="button" className="text-xs font-semibold text-brand" onClick={() => { void navigator.clipboard?.writeText(h.url); setCopied(h.url); }}>
                {copied === h.url ? "Copied" : "Copy"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
