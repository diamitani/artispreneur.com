"use client";

import React, { useEffect, useState } from "react";

/**
 * Operator console panel: Get Official funnel (/official).
 * "How many artists did we actually help become a business?" — started, saved an email,
 * finished each step, fully official, plus outbound clicks per partner (affiliate reporting).
 * Same dark inline-style look as AdminDashboard.
 */

interface Funnel {
  journeys: number;
  emails: number;
  signedIn: number;
  completed: Record<"entity" | "ein" | "bank" | "pro" | "claim", number>;
  fullyOfficial: number;
  clicks: Array<{ partner: string; count: number }>;
  last30: { journeys: number; einCompleted: number };
}

const ROWS: Array<{ key: keyof Funnel["completed"]; label: string }> = [
  { key: "ein", label: "Got their EIN" },
  { key: "entity", label: "Formed an LLC / corp (optional)" },
  { key: "bank", label: "Opened a business bank account" },
  { key: "pro", label: "Joined a PRO" },
  { key: "claim", label: "Registered + claimed their tracks" },
];

export function OfficialFunnelPanel() {
  const [funnel, setFunnel] = useState<Funnel | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    fetch("/api/admin/official")
      .then(async (r) => { if (!r.ok) throw new Error("Source unavailable"); return r.json(); })
      .then((d: { funnel?: Funnel | null; note?: string }) => {
        setFunnel(d.funnel ?? null);
        setNote(d.note ?? (d.funnel ? "" : "Funnel unavailable. Source data could not be read."));
      })
      .catch(() => setNote("Funnel unavailable. Source data could not be read."));
  }, []);

  return (
    <section style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
        <h2 style={s.title}>Get Official funnel</h2>
        <a href="/official" target="_blank" rel="noopener noreferrer" style={s.link}>
          Open /official ↗
        </a>
      </div>
      {!funnel ? (
        <p style={s.muted}>{note || "Loading…"}</p>
      ) : (
        <>
          <div style={s.kpis}>
            <Kpi label="Artists started" value={funnel.journeys} sub={`${funnel.last30.journeys} last 30 days`} />
            <Kpi label="Emails captured" value={funnel.emails} sub={`${funnel.signedIn} signed in`} />
            <Kpi label="EINs (all time)" value={funnel.completed.ein} sub={`${funnel.last30.einCompleted} last 30 days`} />
            <Kpi label="Fully official" value={funnel.fullyOfficial} sub="EIN + bank + PRO + tracks" />
          </div>
          <div style={s.cols}>
            <div>
              <h3 style={s.h3}>Finished each step (distinct artists)</h3>
              {ROWS.map((r) => {
                const n = funnel.completed[r.key];
                const pct = funnel.journeys ? Math.round((n / funnel.journeys) * 100) : 0;
                return (
                  <div key={r.key} style={{ marginBottom: 12 }}>
                    <div style={s.rowLabel}>
                      <span>{r.label}</span>
                      <span style={s.mono}>
                        {n} ({pct}%)
                      </span>
                    </div>
                    <div style={s.barBg}>
                      <div style={{ ...s.barFill, width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div>
              <h3 style={s.h3}>Outbound clicks by partner (90 days)</h3>
              {funnel.clicks.length === 0 ? (
                <p style={s.muted}>No clicks yet.</p>
              ) : (
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <tbody>
                    {funnel.clicks.slice(0, 15).map((c) => (
                      <tr key={c.partner}>
                        <td style={s.td}>{c.partner}</td>
                        <td style={{ ...s.td, ...s.mono, textAlign: "right" }}>{c.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
          <p style={s.muted}>Steps are self-reported by the artist (&quot;I got my EIN&quot;). We never collect EINs or SSNs.</p>
        </>
      )}
    </section>
  );
}

function Kpi({ label, value, sub }: { label: string; value: number; sub: string }) {
  return (
    <div style={s.kpi}>
      <p style={s.kpiLabel}>{label}</p>
      <p style={s.kpiValue}>{value.toLocaleString()}</p>
      <p style={s.kpiSub}>{sub}</p>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  card: { background: "#111", border: "1px solid #1f1f1f", borderRadius: 12, padding: 24, marginBottom: 24 },
  title: { fontSize: 16, fontWeight: 700, color: "#fff", margin: "0 0 20px" },
  h3: { fontSize: 13, fontWeight: 600, color: "#a3a3a3", margin: "0 0 12px" },
  link: { fontSize: 13, color: "#8b5cf6", textDecoration: "none" },
  muted: { fontSize: 12, color: "#737373", margin: "12px 0 0" },
  kpis: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, marginBottom: 20 },
  kpi: { background: "#0a0a0a", border: "1px solid #1f1f1f", borderRadius: 10, padding: 14 },
  kpiLabel: { fontSize: 11, fontWeight: 600, color: "#737373", textTransform: "uppercase", letterSpacing: "0.05em", margin: "0 0 6px" },
  kpiValue: { fontSize: 26, fontWeight: 800, color: "#fff", margin: "0 0 2px" },
  kpiSub: { fontSize: 12, color: "#525252", margin: 0 },
  cols: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 24 },
  rowLabel: { display: "flex", justifyContent: "space-between", fontSize: 13, color: "#a3a3a3", marginBottom: 4 },
  mono: { fontFamily: "monospace", color: "#737373" },
  barBg: { height: 8, borderRadius: 4, background: "#1a1a1a", overflow: "hidden" },
  barFill: { height: 8, borderRadius: 4, background: "#22c55e" },
  td: { fontSize: 13, color: "#d4d4d4", padding: "6px 0", borderBottom: "1px solid #1a1a1a" },
};
