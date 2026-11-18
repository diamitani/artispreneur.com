"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
export function ByokCard() {
  const [legacy, setLegacy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => { void fetch("/api/settings/ai-key", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(d => setLegacy(Boolean(d?.configured))).catch(() => setMessage("Legacy key settings could not be loaded.")); }, []);
  async function remove() {
    try { const r = await fetch("/api/settings/ai-key", { method: "DELETE" }); if (!r.ok) throw new Error(); setLegacy(false); setMessage("Legacy key deleted. Keys on the new setup page are separate; review them there."); }
    catch { setMessage("Could not delete the legacy key. Try again."); }
  }
  return <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap"><h2 className="font-display text-lg">AI with your own key</h2><p className="mt-2 text-sm text-ink-soft">Use one setup page to choose a provider and review privacy, eligibility and quota terms. Gemini starts in restricted non-sensitive mode. Only confirm full artist context if your key uses a paid Google project with the appropriate data terms.</p><Link className="mt-3 inline-block text-sm underline" href="/app/settings/keys">Manage AI keys and Gemini privacy</Link>{legacy && <div className="mt-3 text-sm"><p>A legacy key is saved. Gemini legacy keys use restricted mode. A key on the new setup page takes priority.</p><button className="mt-2 rounded border border-line px-3 py-2" onClick={() => void remove()}>Delete legacy key</button></div>}<p role="status" className="mt-2 text-sm">{message}</p></section>;
}
