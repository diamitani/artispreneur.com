"use client";
import { useState } from "react";
import { ROYALTY_STREAMS, projectRoyalties, royaltyProjectionCsv, type RoyaltyAssumption } from "@/lib/royalty-check/projection";
const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
const field = "mt-1 h-11 w-full rounded-lg border border-line bg-card px-3 text-sm text-ink";
export function RoyaltyProjectionCalculator() {
  const [streams, setStreams] = useState<RoyaltyAssumption[]>(() => ROYALTY_STREAMS.map(s => ({ id: s.id, monthlyUses: 0, ratePerUse: 0, ownershipPercent: 100 })));
  const [growth, setGrowth] = useState(0);
  const [months, setMonths] = useState(12);
  const [started, setStarted] = useState(false);
  let result: ReturnType<typeof projectRoyalties> | null = null; let error = "";
  try { result = projectRoyalties({ streams, monthlyGrowthPercent: growth, months }); } catch (e) { error = e instanceof Error ? e.message : "Check your inputs."; }
  const update = (index: number, key: "monthlyUses" | "ratePerUse" | "ownershipPercent", value: string) => {
    setStarted(true); setStreams(s => s.map((row, i) => i === index ? { ...row, [key]: value.trim() === "" ? NaN : Number(value) } : row));
  };
  const exportCsv = () => {
    if (!result) return;
    const url = URL.createObjectURL(new Blob([royaltyProjectionCsv(result)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "modeled-royalty-scenario.csv"; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <div className="space-y-7">
    <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm leading-relaxed text-amber-950">Modeled scenario, not money owed. There are no assumed payout rates. Enter rates from your statements or your own assumptions. Do not use one streaming count for every rights stream. A zero result can mean no assumptions entered, not no royalties owed.</div>
    <div className="space-y-4">{ROYALTY_STREAMS.map((def, i) => <fieldset key={def.id} className="rounded-xl border border-line bg-card p-5">
      <legend className="px-2 font-semibold text-ink">{def.name}</legend><p className="mb-4 text-sm text-ink-soft">{def.note}</p>
      <div className="grid gap-4 sm:grid-cols-3">{([
        ["monthlyUses", "Monthly eligible uses", "1", 1e10], ["ratePerUse", "USD per eligible use", "0.000001", 1000], ["ownershipPercent", "Your share (%)", "0.01", 100],
      ] as const).map(([key, label, step, max]) => <label key={key} className="text-sm font-medium text-ink">{label}<input aria-label={`${def.name}: ${label}`} className={field} type="number" inputMode="decimal" min={0} max={max} step={step} value={Number.isFinite(streams[i][key]) ? streams[i][key] : ""} onChange={e => update(i, key, e.target.value)} /></label>)}</div>
    </fieldset>)}</div>
    <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium text-ink">Monthly change in eligible uses (%)<input aria-label="Monthly growth percent" className={field} type="number" min={-100} max={100} step="0.1" value={Number.isFinite(growth) ? growth : ""} onChange={e => { setStarted(true); setGrowth(e.target.value === "" ? NaN : Number(e.target.value)); }} /><span className="mt-1 block text-xs text-ink-soft">Same scenario for each stream. Negative growth is allowed. Rates and shares stay fixed.</span></label><label className="text-sm font-medium text-ink">Projection length<select aria-label="Projection months" className={field} value={months} onChange={e => setMonths(Number(e.target.value))}>{[1, 3, 6, 12].map(n => <option key={n} value={n}>{n} {n === 1 ? "month" : "months"}</option>)}</select></label></div>
    {error && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-900">{error}</p>}
    {result && <section aria-label="Modeled royalty results" className="space-y-5 rounded-xl border border-line bg-card p-5" aria-live="polite">
      {!started && <p className="text-sm text-ink-soft">Enter your assumptions above to model a scenario. Nothing has been looked up or verified.</p>}
      <div className="grid gap-4 sm:grid-cols-3">{[["Current modeled month", result.baselineMonthly], [`Month ${months}`, result.finalMonth], [`${months}-month modeled total`, result.total]].map(([label, value]) => <div key={String(label)} className="min-w-0"><p className="text-sm text-ink-soft">{label}</p><p className="mt-1 break-words text-2xl font-semibold tabular-nums text-ink [overflow-wrap:anywhere]">{money(Number(value))}</p></div>)}</div>
      <p className="text-sm text-ink-soft">Difference from flat monthly uses over {months} months: {money(result.differenceFromFlat)}. This is a scenario difference, not recovered royalties.</p>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><caption className="sr-only">Monthly modeled totals in US dollars</caption><thead><tr><th className="py-2">Month</th><th className="py-2 text-right">Modeled USD</th></tr></thead><tbody>{result.monthly.map(m => <tr key={m.month} className="border-t border-line"><td className="py-2">{m.month}</td><td className="py-2 text-right">{money(m.amount)}</td></tr>)}</tbody></table></div>
      <button type="button" onClick={exportCsv} className="rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white">Download scenario CSV</button>
      <details className="text-sm text-ink-soft"><summary className="cursor-pointer font-semibold text-ink">Formula and limits</summary><p className="mt-3">{result.formula}</p><p className="mt-3">{result.limitations}</p></details>
    </section>}
  </div>;
}
