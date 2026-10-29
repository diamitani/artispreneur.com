/**
 * WS9 EPK-from-spine seam (mission focus: EPKs are the revenue anchor,
 * generated FROM the catalogue). The EPK engine (lib/epk) consumes this
 * shape: spine works plus verified metrics, where every metric carries
 * its source and refresh date. A metric without both never appears here,
 * matching the verification rule that unsourced numbers cannot render.
 * Pure, no server imports.
 */
import { num, type SpineDspRow, type SpineWork } from "./types";
import { coveragePct } from "./model";

export interface EpkSpineWork {
  title: string;
  isrc: string | null;
  iswc: string | null;
  contributors: { name: string; role: string; publishingPct: number; masterPct: number }[];
  splitsSigned: boolean;
}

export interface VerifiedMetric {
  label: string;
  value: string;
  source: string;
  refreshDate: string;
}

export interface EpkSpineInput {
  works: EpkSpineWork[];
  verifiedMetrics: VerifiedMetric[];
  coveragePct: number;
}

export function buildEpkSpineInput(input: {
  works: SpineWork[];
  dsp: SpineDspRow[];
}): EpkSpineInput {
  const metrics: VerifiedMetric[] = [];
  const refresh = input.dsp.map((r) => r.last_synced_at).filter(Boolean).sort().pop() ?? null;
  if (input.dsp.length > 0 && refresh) {
    const streams = input.dsp.reduce((a, r) => a + num(r.stream_count), 0);
    if (streams > 0) {
      metrics.push({
        label: "Streams (distributor sync)",
        value: String(Math.round(streams)),
        source: "Distributor DSP sync (catalog_dsp_sync)",
        refreshDate: String(refresh).slice(0, 10),
      });
    }
    const platforms = Array.from(new Set(input.dsp.map((r) => r.platform))).filter(Boolean);
    if (platforms.length > 0) {
      metrics.push({
        label: "Platforms carrying the catalog",
        value: platforms.join(", "),
        source: "Distributor DSP sync (catalog_dsp_sync)",
        refreshDate: String(refresh).slice(0, 10),
      });
    }
  }
  return {
    works: input.works.map((w) => ({
      title: w.title,
      isrc: w.isrc,
      iswc: w.iswc,
      contributors: w.contributors.map((c) => ({
        name: c.name,
        role: c.role,
        publishingPct: c.publishingPct,
        masterPct: c.masterPct,
      })),
      splitsSigned: w.splitsSigned,
    })),
    verifiedMetrics: metrics,
    coveragePct: coveragePct(input.works),
  };
}
