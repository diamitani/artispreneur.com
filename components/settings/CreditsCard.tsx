"use client";

import { useEffect, useState } from "react";

interface Pack { id: string; name: string; priceCents: number; credits: number }
interface Wallet { plan: number; free: number; paid: number; total: number; usd: number }
interface LedgerRow { bucket: string; delta: number; reason: string; model: string | null; createdAt: string }
interface CreditsData {
  enabled: boolean;
  byokEnabled: boolean;
  margin: number;
  starterCredits: number;
  packs: Pack[];
  wallet: Wallet | null;
  ledger: LedgerRow[];
  error?: string;
}

const REASON: Record<string, string> = {
  starter_grant: "Welcome credits",
  plan_grant: "Monthly plan credits",
  purchase: "Credit pack",
  usage: "Agent run",
  refund: "Refund",
  adjustment: "Adjustment",
};

const usd = (cents: number) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;

/** Settings → AI credits: balance, packs, and every charge, so nothing about AI spend is hidden. */
export function CreditsCard({ justPurchased = false }: { justPurchased?: boolean }) {
  const [data, setData] = useState<CreditsData | null>(null);
  const [message, setMessage] = useState(justPurchased ? "Payment received. Your credits appear here as soon as Stripe confirms, usually within a minute." : "");
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/credits", { cache: "no-store" })
      .then(async (r) => {
        const d = (await r.json()) as CreditsData;
        setData(d);
        if (!r.ok && d.error) setMessage(d.error);
      })
      .catch(() => setMessage("Could not load your credits."));
  }, []);

  async function buy(packId: string) {
    setBusy(packId);
    setMessage("");
    try {
      const r = await fetch("/api/credits/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId }),
      });
      const d = await r.json();
      if (!r.ok || !d.url) { setMessage(d.error ?? "Could not start checkout."); return; }
      window.location.assign(d.url);
    } catch {
      setMessage("Could not start checkout. Try again.");
    } finally {
      setBusy(null);
    }
  }

  if (!data?.enabled) return (
    <section id="credits" className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
      <h2 className="font-display text-lg">AI credits</h2>
      <p role="status" className="mt-2 text-sm text-ink-soft">{message || (data ? "Credit purchases are not enabled yet. No credit balance is available. You can use the free assistant or add your own AI key." : "Loading credit balance...")}</p>
    </section>
  );
  const w = data.wallet;

  return (
    <section id="credits" className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-lg">AI credits</h2>
        {w && (
          <p className="text-sm">
            <span className="font-display text-2xl text-ink">{w.total.toLocaleString()}</span>{" "}
            <span className="text-ink-soft">credits (worth {usd(Math.round(w.usd * 100))})</span>
          </p>
        )}
      </div>

      {w && (
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
          {[
            ["From your plan", w.plan],
            ["Free", w.free],
            ["Bought", w.paid],
          ].map(([label, n]) => (
            <div key={label as string} className="rounded-ap border border-line bg-muted px-2 py-2">
              <dt className="text-xs text-ink-soft">{label}</dt>
              <dd className="font-semibold text-ink">{(n as number).toLocaleString()}</dd>
            </div>
          ))}
        </dl>
      )}

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-semibold">How credits work</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-soft">
          <li>1 credit = $0.01. Each agent turn is charged the real AI cost at {data.margin.toFixed(4)}x, rounded up to a whole credit. Cost depends on the model, context and tool calls. Every charge is listed below.</li>
          <li>New accounts get {data.starterCredits} free credits. All-Access includes 1,000 credits a month. Extra credits cost model price plus 30%, or use your own key free.</li>
          <li>Free tools (directory, EPK readiness, split sheets, business setup) never use credits.</li>
          {data.byokEnabled && <li>Add your own AI key below and agent chat costs you $0 in credits. Your provider bills you directly.</li>}
          <li>Bought credits don&apos;t expire. Plan credits top up each month and don&apos;t stack.</li>
        </ul>
      </details>

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {data.packs.map((p) => (
          <button
            key={p.id}
            type="button"
            disabled={busy !== null}
            onClick={() => void buy(p.id)}
            className="rounded-ap border border-brand px-3 py-3 text-left transition-colors hover:bg-brand hover:text-white disabled:opacity-50"
          >
            <span className="block font-semibold">{usd(p.priceCents)}</span>
            <span className="block text-sm">{busy === p.id ? "Opening checkout…" : `${p.credits.toLocaleString()} credits`}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-ink-soft">Secure checkout by Stripe. One-time payment, no subscription.</p>

      {data.ledger.length > 0 && (
        <div className="mt-5 border-t border-line pt-4">
          <h3 className="text-sm font-semibold">Recent activity</h3>
          <ul className="mt-2 divide-y divide-line text-sm">
            {data.ledger.slice(0, 10).map((row, i) => (
              <li key={i} className="flex justify-between gap-3 py-1.5">
                <span className="text-ink-soft">
                  {REASON[row.reason] ?? row.reason}
                  {row.model ? ` · ${row.model}` : ""}
                  <span className="ml-2 text-xs">{new Date(row.createdAt).toLocaleDateString()}</span>
                </span>
                <span className={row.delta < 0 ? "text-ink" : "font-semibold text-brand"}>
                  {row.delta > 0 ? "+" : ""}{row.delta.toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p role="status" className="mt-3 text-sm">{message}</p>
    </section>
  );
}
