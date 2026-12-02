"use client";

import { useState } from "react";
import { Sparkle } from "@phosphor-icons/react";
import AnalysisView from "@/components/contracts/AnalysisView";
import { Button } from "@/components/ui/button";
import type { ContractAnalysis } from "@/lib/contracts/analysis";

/** "Analyze with AI" for one of the artist's own contracts. A saved analysis shows right away; re-run any time. */
export default function AnalyzeContract({ contractId, initial, uploaded }: { contractId: string; initial: ContractAnalysis | null; uploaded: boolean }) {
  const [analysis, setAnalysis] = useState<ContractAnalysis | null>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/vault/contracts/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contractId }),
    }).catch(() => null);
    const body = (await res?.json().catch(() => null)) as { analysis?: ContractAnalysis; error?: string } | null;
    setBusy(false);
    if (!res?.ok || !body?.analysis) {
      setError(body?.error ?? "Couldn't analyze it. Check your connection and try again.");
      return;
    }
    setAnalysis(body.analysis);
  }

  return (
    <section className="ap-no-print rounded-ap border border-line bg-card p-5 sm:p-6" aria-labelledby="analysis-heading" aria-busy={busy}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="analysis-heading" className="font-display text-xl font-bold text-ink">AI analysis</h2>
          <p className="mt-0.5 text-sm text-ink-soft">
            {uploaded
              ? "Artie reads the uploaded file and explains the deal, the money and the risks in plain English."
              : "Artie reads this contract and explains the deal, the money and the risks in plain English."}
          </p>
        </div>
        <Button variant="gold" onClick={run} disabled={busy}>
          <Sparkle className="h-4 w-4" weight="fill" /> {busy ? "Reading it…" : analysis ? "Analyze again" : "Analyze with AI"}
        </Button>
      </div>
      {busy && <p className="mt-4 text-sm text-ink-soft" role="status">Reading the whole document and checking every quote. This takes about half a minute.</p>}
      {error && <p role="alert" className="mt-4 rounded-ap border border-[#f3c9cb] bg-[#fdf0f0] px-3 py-2 text-sm text-brand-deep">{error}</p>}
      {analysis && !busy && <div className="mt-5 border-t border-line pt-5"><AnalysisView analysis={analysis} /></div>}
    </section>
  );
}
