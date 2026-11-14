"use client";

/** Review → confirm → run. Confirmation is bound to the plan hash shown here. */
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

interface Run {
  id: string; title: string; status: string; review: { field: string; value: string }[]; plan_hash: string;
  template_verified: boolean; confirmed_at: string | null; pause: { reason: string; note: string; liveViewUrl?: string } | null;
  log: string[]; error: string | null;
}
interface Audit { event: string; created_at: string }

export default function RunReview({ id, runnerReady }: { id: string; runnerReady: boolean }) {
  const [run, setRun] = useState<Run | null>(null);
  const [audit, setAudit] = useState<Audit[]>([]);
  const [agree, setAgree] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [shots, setShots] = useState<{ note: string; png_base64: string }[]>([]);

  const load = useCallback(async () => {
    const r = await fetch(`/api/royalties/runs/${id}`, { cache: "no-store" });
    if (r.ok) { const j = await r.json(); setRun(j.run); setAudit(j.audit ?? []); }
  }, [id]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [busy, load]);

  async function confirm() {
    if (!run) return;
    setMsg(null);
    const r = await fetch(`/api/royalties/runs/${id}/confirm`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan_hash: run.plan_hash, i_confirm: true }) });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? "Confirmed. You can start the run." : j.error ?? "Couldn't confirm.");
    await load();
  }
  async function execute(resume = false) {
    setBusy(true);
    setMsg(null);
    const r = await fetch(`/api/royalties/runs/${id}/execute`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ resume_after_pause: resume }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) setMsg(j.error ?? "The run couldn't start.");
    else setShots(j.screenshots ?? []);
    await load();
  }

  if (!run) return <p className="text-sm text-ink-soft">Loading…</p>;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-gold-soft px-2 py-0.5 font-semibold">{run.status.replace(/_/g, " ")}</span>
        {!run.template_verified && <span className="rounded-full border border-line px-2 py-0.5">Portal template not yet verified</span>}
      </div>
      <table className="w-full text-sm">
        <tbody>
          {run.review.map((r) => (
            <tr key={r.field} className="border-b border-line"><th className="py-1.5 pr-4 text-left font-semibold">{r.field}</th><td className="py-1.5 font-mono">{r.value}</td></tr>
          ))}
        </tbody>
      </table>
      {!run.confirmed_at && (
        <div className="space-y-2">
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1" />
            <span>I checked every field above. Submit exactly this to the portal on my behalf. Fees, logins and ID checks I&apos;ll do myself.</span>
          </label>
          <Button onClick={confirm} disabled={!agree}>Confirm this plan</Button>
        </div>
      )}
      {run.confirmed_at && (
        <div className="space-y-2">
          <Button onClick={() => execute(run.status === "paused")} disabled={busy || !runnerReady}>{run.status === "paused" ? "I've finished — continue" : "Start the run"}</Button>
          {!runnerReady && <p className="text-xs text-ink-soft">The portal runner isn&apos;t switched on yet. Use the checklist from your agent to file it yourself.</p>}
        </div>
      )}
      {run.pause && (
        <div className="rounded-lg border border-gold p-3 text-sm">
          <p className="font-semibold">Your turn: {run.pause.note}</p>
          {run.pause.liveViewUrl && <a className="underline" href={run.pause.liveViewUrl} target="_blank" rel="noreferrer">Open the live browser</a>}
        </div>
      )}
      {msg && <p className="text-sm">{msg}</p>}
      {run.log.length > 0 && <ol className="list-decimal space-y-1 pl-5 text-sm">{run.log.map((l, i) => <li key={i}>{l}</li>)}</ol>}
      {shots.map((s, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <figure key={i}><img src={`data:image/png;base64,${s.png_base64}`} alt={s.note} className="rounded border border-line" /><figcaption className="text-xs text-ink-soft">{s.note} (sensitive fields masked)</figcaption></figure>
      ))}
      {audit.length > 0 && (
        <details className="text-xs text-ink-soft"><summary>Audit log ({audit.length})</summary><ul>{audit.map((a, i) => <li key={i}>{new Date(a.created_at).toLocaleString()} — {a.event}</li>)}</ul></details>
      )}
    </div>
  );
}
