"use client";

import React, { useEffect, useState } from "react";
import type { Adoption, EinEntry } from "@/lib/royalties/adoption";

/** Operator console: how many artists have an EPK, a PRO and recorded song registrations. */
export function AdoptionPanel() {
  const [data, setData] = useState<Adoption | null>(null);
  const [ein, setEin] = useState<EinEntry[]>([]);
  const [note, setNote] = useState("Loading…");

  useEffect(() => {
    fetch("/api/admin/adoption")
      .then(async (r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then((d: { adoption: Adoption; ein: EinEntry[] }) => { setData(d.adoption); setEin(d.ein); setNote(""); })
      .catch(() => setNote("Unavailable. Source data could not be read."));
  }, []);

  const rows: [string, number][] = data
    ? [
        ["Live accounts with a profile", data.accounts],
        ["Started their EIN", ein.length],
        ["Say they have their EIN", ein.filter((e) => e.status === "done").length],
        ["Artists with an EPK", data.epkArtists],
        ["Artists who say they are in a PRO", data.proArtists],
        ["Artists with a recorded song registration", data.songArtists],
        ["Songs recorded as registered", data.songs],
      ]
    : [];

  return (
    <section style={{ border: "1px solid #2a2a33", borderRadius: 12, padding: 20, marginBottom: 24 }}>
      <h2 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 12px" }}>EPK, PRO and song registration</h2>
      {note ? <p style={{ fontSize: 13, opacity: 0.7 }}>{note}</p> : null}
      {rows.map(([label, n]) => (
        <p key={label} style={{ display: "flex", justifyContent: "space-between", fontSize: 14, margin: "6px 0" }}>
          <span>{label}</span><strong>{n}</strong>
        </p>
      ))}
      {ein.length ? (
        <table style={{ width: "100%", fontSize: 13, marginTop: 12, borderCollapse: "collapse" }}>
          <thead><tr style={{ textAlign: "left", opacity: 0.6 }}><th>Artist</th><th>EIN</th><th>Started</th><th>Done</th></tr></thead>
          <tbody>
            {ein.map((e) => (
              <tr key={e.email}><td style={{ wordBreak: "break-all", padding: "4px 8px 4px 0" }}>{e.email}</td><td>{e.status}</td><td>{e.startedAt?.slice(0, 10) ?? ""}</td><td>{e.completedAt?.slice(0, 10) ?? ""}</td></tr>
            ))}
          </tbody>
        </table>
      ) : null}
      <p style={{ fontSize: 12, opacity: 0.6, marginBottom: 0 }}>EIN, PRO and song figures are self-reported by artists. Test accounts are included.</p>
    </section>
  );
}
