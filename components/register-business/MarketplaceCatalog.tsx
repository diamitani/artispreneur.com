"use client";
import { useMemo, useState } from "react";
import { MARKETPLACE_SERVICES, priceLabel } from "@/lib/register-business/marketplace";

export default function MarketplaceCatalog() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const cats = ["All", ...Array.from(new Set(MARKETPLACE_SERVICES.map((s) => s.category)))];
  const items = useMemo(() => MARKETPLACE_SERVICES.filter((s) =>
    (cat === "All" || s.category === cat) &&
    `${s.name} ${s.outcome} ${s.category}`.toLowerCase().includes(q.toLowerCase())), [q, cat]);
  return (
    <div>
      <div className="row" style={{ marginTop: 0 }}>
        <input aria-label="Search services" placeholder="Search services" value={q} onChange={(e) => setQ(e.target.value)}
          style={{ flex: "1 1 240px", minHeight: 48, borderRadius: 12, border: "1.5px solid #E7DFCE", padding: "10px 12px", font: "inherit" }} />
        <select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}
          style={{ minHeight: 48, borderRadius: 12, border: "1.5px solid #E7DFCE", padding: "10px 12px", font: "inherit" }}>
          {cats.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div className="grid" style={{ marginTop: 20 }}>
        {items.map((s) => (
          <article className="card" key={s.slug} style={{ margin: 0 }}>
            <p className="small" style={{ textTransform: "uppercase", letterSpacing: ".12em", fontWeight: 700 }}>{s.category}{s.flagship ? " · Flagship" : ""}</p>
            <h3 style={{ fontSize: 26, margin: "6px 0" }}>{s.name}</h3>
            <p>{s.outcome}</p>
            <p className="small"><strong>Deliverable:</strong> {s.deliverable}</p>
            <p className="small"><strong>Runtime:</strong> {s.runtime} <strong>Inputs:</strong> {s.inputs.join(", ")}.</p>
            <p className="small">{s.freeBoundary}</p>
            <p><strong>{priceLabel(s)}</strong>{s.includedInSubscription && s.priceStatus !== "free" ? <span className="small"> · included for subscribers</span> : null}</p>
            <a className="btn btn-black" href={s.href}>{s.priceStatus === "free" ? "Start free" : "Run this service"}</a>
          </article>
        ))}
      </div>
      {items.length === 0 ? <p>No service matches that search yet.</p> : null}
      <p className="small">Buy one specific service with no subscription, or subscribe and included runs are never charged twice. Proposed prices need Patrick approval before checkout goes live.</p>
    </div>
  );
}
