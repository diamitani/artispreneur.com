"use client";

import { useEffect, useState } from "react";

/** Settings card: make, copy and revoke the personal key for a Custom GPT. */
export function GptConnectionCard() {
  const [active, setActive] = useState<boolean | null>(null);
  const [key, setKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/gpt/key").then((r) => (r.ok ? r.json() : null)).then((d) => setActive(d ? Boolean(d.active) : null)).catch(() => setActive(null));
  }, []);

  async function create() {
    if (active && !window.confirm("This replaces your current key. Anything using the old key will stop working. Continue?")) return;
    setBusy(true); setMsg(null);
    try {
      const r = await fetch("/api/gpt/key", { method: "POST" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Something went wrong.");
      setKey(d.key); setActive(true);
    } catch (e) { setMsg(e instanceof Error ? e.message : "Something went wrong."); }
    setBusy(false);
  }

  async function revoke() {
    setBusy(true); setMsg(null);
    try {
      const r = await fetch("/api/gpt/key", { method: "DELETE" });
      if (!r.ok) throw new Error((await r.json()).error || "Something went wrong.");
      setKey(null); setActive(false); setMsg("Key revoked. It no longer works.");
    } catch (e) { setMsg(e instanceof Error ? e.message : "Something went wrong."); }
    setBusy(false);
  }

  async function copy() {
    if (!key) return;
    try { await navigator.clipboard.writeText(key); setMsg("Copied."); } catch { setMsg("Select the key and copy it by hand."); }
  }

  const btn = "rounded-ap border border-brand px-4 py-2 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white disabled:opacity-50";
  return (
    <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
      <h2 className="font-display text-lg">Connect to ChatGPT</h2>
      <p className="mt-2 text-sm text-ink-soft">
        Let your own ChatGPT read your artist profile and save finished documents into your Library. The key can only add documents and read
        your profile answers and saved-work titles. It cannot delete anything or see billing. Setup steps are in the download above
        (<code>chatgpt/custom-gpt/SETUP.md</code>).
      </p>
      {key && (
        <div className="mt-4 rounded-ap border border-line bg-card p-3">
          <p className="text-xs font-semibold text-ink">Your key (shown once, copy it now)</p>
          <code className="mt-1 block break-all text-xs text-ink" data-testid="gpt-key">{key}</code>
          <button type="button" onClick={copy} className={`${btn} mt-3`}>Copy key</button>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <button type="button" onClick={create} disabled={busy} className={btn}>{active ? "Make a new key" : "Create my key"}</button>
        {active && <button type="button" onClick={revoke} disabled={busy} className={btn}>Revoke</button>}
        <span className="text-sm text-ink-soft" role="status">{msg ?? (active === null ? "" : active ? "A key is active." : "No key yet.")}</span>
      </div>
    </section>
  );
}
