"use client";
import { useState } from "react";

/** Settings: redeem a code for a free All-Access trial. */
export function RedeemCodeCard({ initialCode = "", tier }: { initialCode?: string; tier: string }) {
  const [code, setCode] = useState(initialCode);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/redeem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      const j = await r.json().catch(() => ({}));
      if (j.ok) {
        setMsg({ ok: true, text: `Done. You have All-Access free for ${j.days} days, until ${new Date(j.ends_at).toLocaleDateString()}.` });
      } else {
        setMsg({ ok: false, text: j.error || "That code did not work." });
      }
    } catch {
      setMsg({ ok: false, text: "Could not reach the server. Try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="redeem" className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
      <h2 className="font-display text-lg">Redeem a code</h2>
      <p className="mt-2 text-sm text-ink-soft">
        Have a code from Artispreneur? Enter it to unlock All-Access free for a limited time.
        {tier !== "free" ? " Your account already has a paid plan, so you do not need one." : ""}
      </p>
      <form onSubmit={submit} className="mt-4 flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Your code"
          aria-label="Code"
          className="min-w-0 flex-1 rounded-ap border border-line bg-white px-3 py-2 text-sm uppercase"
        />
        <button disabled={busy || code.trim().length < 3} className="rounded-ap border border-brand px-4 py-2 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white disabled:opacity-50">
          {busy ? "Checking..." : "Redeem"}
        </button>
      </form>
      {msg ? <p role="status" className={`mt-3 text-sm ${msg.ok ? "text-green-700" : "text-red-700"}`}>{msg.text}</p> : null}
    </section>
  );
}
