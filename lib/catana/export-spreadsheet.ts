import { CatalogTrack } from "@/components/catalog/types";

export function finiteInput(value: unknown): number | null {
  if ((typeof value !== "number" && typeof value !== "string") || (typeof value === "string" && !value.trim())) return null;
  const n = Number(value); return Number.isFinite(n) && n >= 0 ? n : null;
}
function escapeCsvField(val: unknown): string {
  if (val === null || val === undefined) return "";
  const raw = String(val);
  // CSV quoting alone does not stop spreadsheet formula evaluation.
  const str = typeof val === "string" && /^[\s]*[=+@-]/.test(raw) ? `'${raw}` : raw;
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Calculates estimated catalogue valuation for a track based on
 * streaming counts, rights ownership percentage, and sync pre-clearance.
 */
export function estimateTrackValuation(track: CatalogTrack): {
  estimatedAnnualRoyaltiesUsd: number | null;
  catalogueValuationUsd: number | null;
  valuationMultiple: number | null;
} {
  // Missing data is unknown, never an invented stream count or ownership share.
  const metadata = (track.metadata as Record<string, unknown>) || {};
  const annual = finiteInput(metadata.annual_royalties_usd);
  const multiple = finiteInput(metadata.valuation_multiple);
  return {
    estimatedAnnualRoyaltiesUsd: annual,
    catalogueValuationUsd: annual !== null && multiple !== null ? Math.round(annual * multiple) : null,
    valuationMultiple: multiple,
  };
}

/**
 * Generates a full CSV string with all canonical Catana catalogue columns
 */
export function generateCatalogueCsv(tracks: CatalogTrack[]): string {
  const headers = [
    // 1. Song Details
    "Song Name",
    "Primary Artist",
    "Featured Artists",
    "Producers",
    "Writers",
    "Credits",
    "Release Date",
    "Release Platforms",
    // 2. Meta Data
    "BPM",
    "Musical Key",
    "Frequency (Sample Rate)",
    "Bit Depth",
    "Audio Format",
    "Length (mm:ss)",
    "Length (Seconds)",
    "Style / Mood",
    "Genre",
    "ISRC",
    "UPC / EAN",
    // 3. Ownership Splits
    "Publishing Ownership Total %",
    "Publishing Collaborators",
    "Masters Ownership Total %",
    "Masters Collaborators",
    "Production Agreements",
    "Work-for-Hire Agreements",
    "Songwriter Agreements",
    "Label Agreements",
    // 4. Valuation & Rights Status
    "Completeness Score %",
    "Marked Sync-Ready (not verified clearance)",
    "Copyright Alert",
    "Reported Stream Count",
    "Reported Annual Royalties ($)",
    "Illustrative Value ($)",
    "Vault Audio URL",
    "Catalogue Track ID",
    "Created At",
  ];

  const rows = tracks.map((t) => {
    const meta = (t.metadata as Record<string, any>) || {};
    const rows = (value: unknown): Record<string, any>[] => Array.isArray(value) ? value.filter(v => v && typeof v === "object" && !Array.isArray(v)) : [];
    const splits = rows(meta.splits);
    const pubSplits = rows(meta.publishing_splits);
    const masterSplits = rows(meta.master_splits);
    const agreements = rows(meta.agreements);
    const dspLinks = t.dsp_links || meta.dsp_links || {};
    const valuation = estimateTrackValuation(t);

    // Format Duration
    const durSec = t.duration_seconds;
    const durMin = Math.floor((durSec ?? 0) / 60);
    const durRemSec = Math.floor((durSec ?? 0) % 60);
    const formattedLength = (durSec ?? 0) > 0 ? `${durMin}:${durRemSec < 10 ? "0" : ""}${durRemSec}` : "--:--";

    // Frequency
    const sampleRateHz = finiteInput(meta.sample_rate ?? meta.frequency);
    const formattedFreq = sampleRateHz === null ? "" : `${(sampleRateHz / 1000).toFixed(1)} kHz`;

    // Features, Producers, Writers
    const features = meta.features ? (Array.isArray(meta.features) ? meta.features.join(", ") : meta.features) : "";
    const producers = meta.producers ? (Array.isArray(meta.producers) ? meta.producers.join(", ") : meta.producers) : "";
    const writers = meta.writers ? (Array.isArray(meta.writers) ? meta.writers.join(", ") : meta.writers) : "";
    const credits = meta.credits || "";

    // Release Platforms
    const platformsStr = Object.entries(dspLinks)
      .map(([k, v]) => `${k}: ${v}`)
      .join("; ");

    // Splits representation
    const pubCollabsStr = pubSplits.length > 0
      ? pubSplits.map((p: any) => `${p.contributor_name || p.name} (${p.total_composition_share_percent ?? p.publishing ?? "Unknown"}%)`).join("; ")
      : splits.map((s: any) => `${s.name} (${s.publishing}%)`).join("; ");

    const masterCollabsStr = masterSplits.length > 0
      ? masterSplits.map((m: any) => `${m.contributor_name || m.name} (${m.ownership_percent ?? m.master ?? "Unknown"}%)`).join("; ")
      : splits.map((s: any) => `${s.name} (${s.master}%)`).join("; ");

    // Agreements
    const prodAgreements = agreements.filter((a: any) => a.agreement_type === "production").map((a: any) => `${a.title} (${a.status})`).join("; ") || "None";
    const wfhAgreements = agreements.filter((a: any) => a.agreement_type === "work_for_hire").map((a: any) => `${a.title} (${a.status})`).join("; ") || "None";
    const songAgreements = agreements.filter((a: any) => a.agreement_type === "songwriter").map((a: any) => `${a.title} (${a.status})`).join("; ") || "None";
    const labelAgreements = agreements.filter((a: any) => a.agreement_type === "label").map((a: any) => `${a.title} (${a.status})`).join("; ") || "None";

    return [
      escapeCsvField(t.title),
      escapeCsvField(meta.artist ?? ""),
      escapeCsvField(features),
      escapeCsvField(producers),
      escapeCsvField(writers),
      escapeCsvField(credits),
      escapeCsvField(meta.release_date || ""),
      escapeCsvField(platformsStr),
      escapeCsvField(t.bpm || ""),
      escapeCsvField(t.musical_key || ""),
      escapeCsvField(formattedFreq),
      escapeCsvField(meta.bit_depth ? `${meta.bit_depth}-bit` : ""),
      escapeCsvField(t.audio_format ?? ""),
      escapeCsvField(formattedLength),
      escapeCsvField(durSec),
      escapeCsvField(meta.style ?? ""),
      escapeCsvField(t.primary_genre ?? ""),
      escapeCsvField(t.isrc || ""),
      escapeCsvField(meta.upc || ""),
      escapeCsvField(pubSplits.length ? pubSplits.reduce((acc: number, p: any) => acc + (p.total_composition_share_percent ?? 0), 0) : splits.length ? splits.reduce((acc: number, p: any) => acc + (p.publishing ?? 0), 0) : null),
      escapeCsvField(pubCollabsStr),
      escapeCsvField(masterSplits.length ? masterSplits.reduce((acc: number, m: any) => acc + (m.ownership_percent ?? 0), 0) : splits.length ? splits.reduce((acc: number, m: any) => acc + (m.master ?? 0), 0) : null),
      escapeCsvField(masterCollabsStr),
      escapeCsvField(prodAgreements),
      escapeCsvField(wfhAgreements),
      escapeCsvField(songAgreements),
      escapeCsvField(labelAgreements),
      escapeCsvField(t.completeness_score ?? 0),
      escapeCsvField(t.sync_ready === null ? "UNKNOWN" : t.sync_ready ? "YES" : "NO"),
      escapeCsvField(t.copyright_alert === null ? "UNKNOWN" : t.copyright_alert ? "ALERT" : "No alert recorded"),
      escapeCsvField(finiteInput(meta.stream_count ?? meta.streams)),
      escapeCsvField(valuation.estimatedAnnualRoyaltiesUsd === null ? "" : `$${valuation.estimatedAnnualRoyaltiesUsd.toLocaleString()}`),
      escapeCsvField(valuation.catalogueValuationUsd === null ? "" : `$${valuation.catalogueValuationUsd.toLocaleString()}`),
      escapeCsvField(t.audio_file_url || ""),
      escapeCsvField(t.id),
      escapeCsvField(t.created_at),
    ].join(",");
  });

  return [headers.join(","), ...rows].join("\r\n");
}
