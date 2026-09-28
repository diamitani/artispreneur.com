import { CatalogTrack } from "@/components/catalog/types";

function escapeCsvField(val: unknown): string {
  if (val === null || val === undefined) return "";
  const str = String(val);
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
  estimatedAnnualRoyaltiesUsd: number;
  catalogueValuationUsd: number;
  valuationMultiple: number;
} {
  const metadata = (track.metadata as Record<string, any>) || {};
  const streams = Number(metadata.stream_count || metadata.streams || 15000);
  const avgPayoutPerStream = 0.0038; // standard blended DSP payout rate (~$3,800 per 1M streams)
  const annualGross = streams * avgPayoutPerStream;

  // Master & publishing ownership factor (0.0 to 1.0)
  const splits = metadata.splits || [];
  const artistName = metadata.artist || "";
  let masterShare = 1.0;
  let pubShare = 1.0;

  if (splits.length > 0) {
    const artistSplit = splits.find(
      (s: any) =>
        s.name?.toLowerCase().includes(artistName.toLowerCase()) ||
        s.role?.toLowerCase().includes("artist")
    );
    if (artistSplit) {
      masterShare = (artistSplit.master || 100) / 100;
      pubShare = (artistSplit.publishing || 100) / 100;
    }
  }

  const ownedGross = annualGross * ((masterShare + pubShare) / 2);

  // Industry catalogue sales multiples typically range 8x - 14x for high-quality synced masters
  const valuationMultiple = track.sync_ready ? 12 : 9;
  const catalogueValuationUsd = Math.round(ownedGross * valuationMultiple);

  return {
    estimatedAnnualRoyaltiesUsd: Math.round(ownedGross),
    catalogueValuationUsd,
    valuationMultiple,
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
    "Sync Pre-Cleared",
    "Copyright Alert",
    "Est. Stream Count",
    "Est. Annual Earnings ($)",
    "Est. Catalogue Valuation ($)",
    "Vault Audio URL",
    "Catalogue Track ID",
    "Created At",
  ];

  const rows = tracks.map((t) => {
    const meta = (t.metadata as Record<string, any>) || {};
    const splits = meta.splits || [];
    const pubSplits = meta.publishing_splits || [];
    const masterSplits = meta.master_splits || [];
    const agreements = meta.agreements || [];
    const dspLinks = t.dsp_links || meta.dsp_links || {};
    const valuation = estimateTrackValuation(t);

    // Format Duration
    const durSec = t.duration_seconds || 0;
    const durMin = Math.floor(durSec / 60);
    const durRemSec = Math.floor(durSec % 60);
    const formattedLength = durSec > 0 ? `${durMin}:${durRemSec < 10 ? "0" : ""}${durRemSec}` : "--:--";

    // Frequency
    const sampleRateHz = meta.sample_rate || 44100;
    const formattedFreq = `${(sampleRateHz / 1000).toFixed(1)} kHz`;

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
      ? pubSplits.map((p: any) => `${p.contributor_name || p.name} (${p.total_composition_share_percent || p.publishing}%)`).join("; ")
      : splits.map((s: any) => `${s.name} (${s.publishing}%)`).join("; ");

    const masterCollabsStr = masterSplits.length > 0
      ? masterSplits.map((m: any) => `${m.contributor_name || m.name} (${m.ownership_percent || m.master}%)`).join("; ")
      : splits.map((s: any) => `${s.name} (${s.master}%)`).join("; ");

    // Agreements
    const prodAgreements = agreements.filter((a: any) => a.agreement_type === "production").map((a: any) => `${a.title} (${a.status})`).join("; ") || "None";
    const wfhAgreements = agreements.filter((a: any) => a.agreement_type === "work_for_hire").map((a: any) => `${a.title} (${a.status})`).join("; ") || "None";
    const songAgreements = agreements.filter((a: any) => a.agreement_type === "songwriter").map((a: any) => `${a.title} (${a.status})`).join("; ") || "None";
    const labelAgreements = agreements.filter((a: any) => a.agreement_type === "label").map((a: any) => `${a.title} (${a.status})`).join("; ") || "None";

    return [
      escapeCsvField(t.title),
      escapeCsvField(meta.artist || "Independent Artist"),
      escapeCsvField(features),
      escapeCsvField(producers),
      escapeCsvField(writers),
      escapeCsvField(credits),
      escapeCsvField(meta.release_date || ""),
      escapeCsvField(platformsStr),
      escapeCsvField(t.bpm || ""),
      escapeCsvField(t.musical_key || ""),
      escapeCsvField(formattedFreq),
      escapeCsvField(meta.bit_depth ? `${meta.bit_depth}-bit` : "16-bit"),
      escapeCsvField(t.audio_format || "mp3"),
      escapeCsvField(formattedLength),
      escapeCsvField(durSec),
      escapeCsvField(meta.style || "Modern"),
      escapeCsvField(t.primary_genre || "Hip-Hop / Rap"),
      escapeCsvField(t.isrc || ""),
      escapeCsvField(meta.upc || ""),
      escapeCsvField(pubSplits.reduce((acc: number, p: any) => acc + (p.total_composition_share_percent || 0), 0) || 100),
      escapeCsvField(pubCollabsStr || `${meta.artist || "Independent Artist"} (100%)`),
      escapeCsvField(masterSplits.reduce((acc: number, m: any) => acc + (m.ownership_percent || 0), 0) || 100),
      escapeCsvField(masterCollabsStr || `${meta.artist || "Independent Artist"} (100%)`),
      escapeCsvField(prodAgreements),
      escapeCsvField(wfhAgreements),
      escapeCsvField(songAgreements),
      escapeCsvField(labelAgreements),
      escapeCsvField(t.completeness_score ?? 0),
      escapeCsvField(t.sync_ready ? "YES" : "NO"),
      escapeCsvField(t.copyright_alert ? "ALERT" : "CLEAR"),
      escapeCsvField(meta.stream_count || 15000),
      escapeCsvField(`$${valuation.estimatedAnnualRoyaltiesUsd.toLocaleString()}`),
      escapeCsvField(`$${valuation.catalogueValuationUsd.toLocaleString()}`),
      escapeCsvField(t.audio_file_url || ""),
      escapeCsvField(t.id),
      escapeCsvField(t.created_at),
    ].join(",");
  });

  return [headers.join(","), ...rows].join("\r\n");
}
