"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

/**
 * Bring-your-own mailbox manager (/api/settings/smtp + /api/outreach/send).
 * An artist sends radio and press outreach from their own address (for
 * example a custom-domain webmail login, not Gmail). Passwords are
 * write-only: the API never returns them, and a new mailbox is only saved
 * after the app signs in to the artist's mail server successfully.
 */

type Mailbox = {
  id: string;
  label: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  from_address: string;
  from_name: string | null;
  last_verified_at: string | null;
};

type SendRow = {
  id: string;
  to_address: string;
  subject: string;
  status: "sent" | "failed";
  error: string | null;
  sent_at: string | null;
  created_at: string;
};

export function SmtpAccountsManager() {
  const [mailboxes, setMailboxes] = useState<Mailbox[]>([]);
  const [sends, setSends] = useState<SendRow[]>([]);
  const [label, setLabel] = useState("");
  const [host, setHost] = useState("");
  const [port, setPort] = useState("465");
  const [secure, setSecure] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fromAddress, setFromAddress] = useState("");
  const [fromName, setFromName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [loadNote, setLoadNote] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/settings/smtp", { cache: "no-store" });
      const data = await r.json();
      if (r.ok && Array.isArray(data.accounts)) setMailboxes(data.accounts as Mailbox[]);
      else if (!r.ok) setLoadNote(data.error ?? "Mailbox storage is not available yet.");
    } catch {
      setLoadNote("Could not load your mailboxes.");
    }
    try {
      const r = await fetch("/api/outreach/send", { cache: "no-store" });
      const data = await r.json();
      if (r.ok && Array.isArray(data.sends)) setSends(data.sends as SendRow[]);
    } catch {
      /* history stays hidden if unavailable */
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch("/api/settings/smtp", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: label || fromAddress,
          host,
          port,
          secure,
          username,
          password,
          fromAddress,
          fromName: fromName || undefined,
        }),
      });
      const data = await r.json();
      if (!r.ok) {
        setMessage(data.error ?? "Could not save the mailbox.");
        return;
      }
      setPassword("");
      setMessage("Saved. Your login worked, and emails to radio and press will now go from your own address.");
      await load();
    } catch {
      setMessage("Could not save the mailbox. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch(`/api/settings/smtp?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const data = await r.json();
      if (!r.ok) {
        setMessage(data.error ?? "Could not remove the mailbox.");
        return;
      }
      setMessage("Mailbox removed.");
      await load();
    } catch {
      setMessage("Could not remove the mailbox.");
    } finally {
      setBusy(false);
    }
  }

  const inputCls = "mt-1 block w-full rounded border border-line bg-white p-2";

  return (
    <div className="space-y-4">
      <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
        <h2 className="font-display text-lg">Your mailboxes</h2>
        {loadNote && <p className="mt-2 text-sm text-ink-soft">{loadNote}</p>}
        {!loadNote && mailboxes.length === 0 ? (
          <p className="mt-2 text-sm text-ink-soft">
            No mailbox yet. Add the email login your domain provider gave you (for example your webmail
            host, email address and password) and your pitches go out from your own address.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {mailboxes.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-4 rounded-ap border border-line bg-white px-3 py-2">
                <span>
                  <span className="font-semibold">{m.from_name ? `${m.from_name} ` : ""}&lt;{m.from_address}&gt;</span>{" "}
                  <span className="text-ink-soft">via {m.host}:{m.port}</span>
                  {m.last_verified_at && (
                    <span className="text-ink-soft"> · login verified {new Date(m.last_verified_at).toLocaleDateString()}</span>
                  )}
                </span>
                <button type="button" disabled={busy} onClick={() => void remove(m.id)} className="rounded border border-line px-3 py-1 text-xs font-semibold">
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
        <h2 className="font-display text-lg">Add your mailbox</h2>
        <p className="mt-2 text-sm text-ink-soft">
          These are the SMTP settings from your email provider (check your webmail&apos;s help pages for &quot;SMTP&quot; or
          &quot;mail client settings&quot;). We sign in once to check everything works before saving; your password is
          stored encrypted and never shown again.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm sm:col-span-2">
            Your email address
            <input type="email" autoComplete="off" spellCheck={false} className={inputCls} value={fromAddress}
              onChange={(e) => setFromAddress(e.target.value)} disabled={busy} placeholder="you@yourdomain.co.uk" />
          </label>
          <label className="block text-sm">
            Display name (optional)
            <input type="text" autoComplete="off" className={inputCls} value={fromName}
              onChange={(e) => setFromName(e.target.value)} disabled={busy} placeholder="Your artist name" />
          </label>
          <label className="block text-sm">
            Label (optional)
            <input type="text" autoComplete="off" className={inputCls} value={label}
              onChange={(e) => setLabel(e.target.value)} disabled={busy} placeholder="Press email" />
          </label>
          <label className="block text-sm">
            Mail server (SMTP host)
            <input type="text" autoComplete="off" spellCheck={false} className={inputCls} value={host}
              onChange={(e) => setHost(e.target.value)} disabled={busy} placeholder="mail.yourdomain.co.uk" />
          </label>
          <label className="block text-sm">
            Port (465 or 587)
            <input type="text" inputMode="numeric" autoComplete="off" className={inputCls} value={port}
              onChange={(e) => setPort(e.target.value)} disabled={busy} placeholder="465" />
          </label>
          <label className="block text-sm">
            Username
            <input type="text" autoComplete="off" spellCheck={false} className={inputCls} value={username}
              onChange={(e) => setUsername(e.target.value)} disabled={busy} placeholder="Usually your full email address" />
          </label>
          <label className="block text-sm">
            Password
            <input type="password" autoComplete="new-password" spellCheck={false} data-ph-no-capture data-sentry-mask
              className={`ph-no-capture sentry-mask ${inputCls}`} value={password}
              onChange={(e) => setPassword(e.target.value)} disabled={busy} placeholder="Your mailbox password" />
          </label>
        </div>
        <label className="mt-3 flex gap-2 text-sm">
          <input type="checkbox" checked={secure} onChange={(e) => setSecure(e.target.checked)} disabled={busy} />
          Use a secure connection (SSL/TLS - on for port 465, usually off for port 587)
        </label>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" disabled={busy || !fromAddress || !host || !port || !username || !password}
            onClick={() => void save()} className="rounded border border-brand px-4 py-2 text-sm font-semibold disabled:opacity-50">
            {busy ? "Checking your login..." : "Check login and save"}
          </button>
        </div>
        <p role="status" className="mt-3 text-sm">{message}</p>
      </section>

      <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
        <h2 className="font-display text-lg">Recently sent</h2>
        <p className="mt-2 text-sm">
          <Link href="/app/outreach" className="text-brand underline">Write an email from your own address</Link>
        </p>
        {sends.length === 0 ? (
          <p className="mt-2 text-sm text-ink-soft">Nothing sent yet. Emails you send from your mailbox appear here.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {sends.slice(0, 20).map((s) => (
              <li key={s.id} className="rounded-ap border border-line bg-white px-3 py-2">
                <div className="flex items-center justify-between gap-4">
                  <span className="font-semibold">{s.subject}</span>
                  <span className={s.status === "sent" ? "text-xs font-semibold text-green-700" : "text-xs font-semibold text-red-700"}>
                    {s.status === "sent" ? "Sent" : "Failed"}
                  </span>
                </div>
                <p className="mt-1 text-ink-soft">
                  to {s.to_address} · {new Date(s.sent_at ?? s.created_at).toLocaleString()}
                  {s.status === "failed" && s.error ? ` · ${s.error}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
