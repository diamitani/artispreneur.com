"use client";

import { useState } from "react";

/** A try-it example: drag two writers, the featured artist takes the remainder. Names are placeholders, not real data. */
export function SplitTry() {
  const [a, setA] = useState(50);
  const [b, setB] = useState(30);
  const max = 100 - a;
  const bb = Math.min(b, max);
  const c = 100 - a - bb;
  const Row = ({ label, value, onChange, limit }: { label: string; value: number; onChange?: (n: number) => void; limit?: number }) => (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 py-2">
      <label className="text-sm font-semibold text-[color:var(--hv-ink)]">{label}</label>
      <span className="text-sm font-bold tabular-nums text-brand">{value}%</span>
      {onChange ? (
        <input data-clarity-mask="true" type="range" min={0} max={limit ?? 100} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-label={label} className="col-span-2 w-full accent-[#c0272d]" />
      ) : (
        <div className="col-span-2 h-1.5 rounded-full bg-[color:var(--hv-line)]"><div className="h-full rounded-full bg-gold" style={{ width: `${value}%` }} /></div>
      )}
    </div>
  );
  return (
    <div className="ap-card p-6" aria-live="polite">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">Try it · example split sheet</p>
      <Row label="Writer A, songwriter" value={a} onChange={(n) => { setA(n); if (n + bb > 100) setB(100 - n); }} />
      <Row label="Writer B, producer" value={bb} onChange={setB} limit={max} />
      <Row label="Featured artist (remainder)" value={c} />
      <p className="mt-3 border-t border-[color:var(--hv-line)] pt-3 text-sm font-semibold text-[color:var(--hv-ink)]">Total 100% · ready to lock</p>
      <p className="mt-1 text-xs text-[color:var(--hv-ink-soft)]">Placeholder names. Your real split sheet is saved with the song in your Vault.</p>
    </div>
  );
}
