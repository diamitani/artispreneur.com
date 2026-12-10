"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

/**
 * Outreach composer (/app/outreach). Sends one email through the artist's
 * own saved mailbox (POST /api/outreach/send) and shows the tracked send
 * log underneath, so "did that go out?" is answered on the same screen.
 * Deep-linkable: ?to= and ?subject= prefill (used by the contact pages).
 */

type Mailbox = { id: string; from_address: string; from_name: string | null; host: string };

type SendRow = {
  id: string;
  to_address: string;
  subject: string;
  status: "sent" | "failed";
  error: string | null;
  sent_at: string | null;
  created_at: string;
};

export function ComposeEmail({ initialTo = "", initialSubject = "" }: { initialTo?: string; initialSubject?: string }) {
  const [mailboxes, setMailboxes] = useState<Mailbox[]>([]);
  const [mailboxId, setMailboxId] = useState("");
  const [to, setTo] = useState(initialTo);
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState("");
  const [sends, setSends] = useState<SendRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [loaded, setLoaded] = useState(false);

  const loadSends = useCallback(async () => {
    try {
      const r = await fetch("/api/outreach/send", { cache: "no-store" });
      const data = await r.json();
      if (r.ok && Array.isArray(data.sends)) setSends(data.sends as SendRow[]);
    } catch {
      /* log stays as-is */
    }
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const r = await fetch("/api/settings/smtp", { cache: "no-store" });
        const data = await r.json();
        if (r.ok && Array.isArray(data.accounts)) {
          setMailboxes(data.accounts as Mailbox[]);
          if (data.accounts.length > 0) setMailboxId((data.accounts[0] as Mailbox).id);
        }
      } catch {
        /* mailbox list stays empty; the page explains */
      }
      setLoaded(true);
    })();
    void loadSends();
  }, [loadSends]);

  async function send() {
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch("/api/outreach/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ smtpAccountId: mailboxId, to, subject, text: body }),
      });
      const data = await r.json();
      if (!r.ok || !data.sent) {
        setMessage(data.error ?? "Send failed. It is recorded in the log below with the reason.");
        await loadSends();
        return;
      }
      setMessage(`Sent to ${to} from your own address. It is in the log below.`);
      setTo("");
      setSubject("");
      setBody("");
      await loadSends();
    } catch {
      setMessage("Send failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const inputCls = "mt-1 block w-full rounded border border-line bg-white p-2";

  return (
    <div className="space-y-4">
      <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
        <h2 className="font-display text-lg">Write an email</h2>
        {loaded && mailboxes.length === 0 ? (
          <p className="mt-2 text-sm text-ink-soft">
            Add your own mailbox first - it takes a minute, and the site checks the login works before saving it:{" "}
            <Link href="/app/settings/email" className="underline">Settings, Your email address</Link>.
          </p>
        ) : (
          <>
            <label className="mt-4 block text-sm">
              From
              <select className={inputCls} value={mailboxId} onChange={(e) => setMailboxId(e.target.value)} disabled={busy}>
                {mailboxes.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.from_name ? `${m.from_name} ` : ""}&lt;{m.from_address}&gt;
                  </option>
                ))}
              </select>
            </label>
            <label className="mt-3 block text-sm">
              To
              <input type="email" autoComplete="off" spellCheck={false} className={inputCls} value={to}
                onChange={(e) => setTo(e.target.value)} disabled={busy} placeholder="radio@station.co.uk" />
            </label>
            <label className="mt-3 block text-sm">
              Subject
              <input type="text" autoComplete="off" className={inputCls} value={subject}
                onChange={(e) => setSubject(e.target.value)} disabled={busy} placeholder="New music for your show" />
            </label>
            <label className="mt-3 block text-sm">
              Message
              <textarea rows={9} className={inputCls} value={body} onChange={(e) => setBody(e.target.value)}
                disabled={busy} placeholder="Hi - new track attached, think it fits your show..." />
            </label>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button type="button" disabled={busy || !mailboxId || !to || !subject || !body}
                onClick={() => void send()}
                className="rounded-ap bg-brand px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
                {busy ? "Sending..." : "Send from my address"}
              </button>
              <p className="text-xs text-ink-soft">Goes straight from your own mailbox. The recipient sees only you.</p>
            </div>
            <p role="status" className="mt-3 text-sm">{message}</p>
          </>
        )}
      </section>

      <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
        <h2 className="font-display text-lg">Sent and attempted</h2>
        {sends.length === 0 ? (
          <p className="mt-2 text-sm text-ink-soft">No emails sent yet. Once you send one, it shows here with its status.</p>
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
