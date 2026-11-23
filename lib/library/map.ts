/**
 * Unified library — one list of everything an artist has saved, whichever
 * table it lives in today (desk documents, EPK packages). Pure mapping, no
 * I/O, so it is testable and client-safe. Reads only what a list needs:
 * never bodies, never raw packages.
 */

export type LibraryKind = "epk" | "document" | "video" | "plan" | "pitch" | "bio" | "other";

export interface LibraryItem {
  id: string;
  kind: LibraryKind;
  /** Human label, e.g. "EPK", "Bio", "Rollout plan". */
  typeLabel: string;
  title: string;
  /** Where it came from, for "open" and for the desk name. */
  source: "desk" | "epk";
  deskName?: string;
  /** Readiness score for EPKs (One Must Act), when known. */
  readiness?: number;
  status?: string;
  updatedAt: string;
  /** In-app link that opens the item. */
  href: string;
}

export interface DeskItemRow {
  id: string;
  desk_id: string;
  type: string | null;
  title: string | null;
  status: string | null;
  updated_at: string | null;
  created_at?: string | null;
}

export interface EpkRow {
  id: string;
  created_at: string | null;
  updated_at: string | null;
  package: unknown;
}

const TYPE_LABELS: Record<string, string> = {
  doc: "Doc", note: "Note", plan: "Plan", bio: "Bio", epk: "EPK", press_release: "Press release",
  pitch: "Pitch", rollout: "Rollout plan", checklist: "Checklist", budget: "Budget", contract: "Contract",
  target_list: "Target list", tour_plan: "Tour plan", captions: "Caption set", video_concept: "Video concept",
  newsletter: "Newsletter", video: "Video",
};

const KIND_BY_TYPE: Record<string, LibraryKind> = {
  epk: "epk", bio: "bio", video: "video", video_concept: "video",
  plan: "plan", rollout: "plan", tour_plan: "plan", checklist: "plan", budget: "plan",
  pitch: "pitch", press_release: "pitch", target_list: "pitch", newsletter: "pitch",
};

function str(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

export function mapDeskItem(row: DeskItemRow, deskNames: Record<string, string> = {}): LibraryItem {
  const type = row.type || "doc";
  return {
    id: `desk:${row.id}`,
    kind: KIND_BY_TYPE[type] ?? "document",
    typeLabel: TYPE_LABELS[type] ?? "Doc",
    title: str(row.title) ?? "Untitled",
    source: "desk",
    deskName: deskNames[row.desk_id],
    status: row.status ?? undefined,
    updatedAt: row.updated_at || row.created_at || new Date(0).toISOString(),
    href: `/app/desks/${row.desk_id}?item=${encodeURIComponent(row.id)}`,
  };
}

export function mapEpk(row: EpkRow): LibraryItem | null {
  const pkg = row.package as Record<string, unknown> | null;
  if (!pkg || typeof pkg !== "object") return null;
  const inputs = pkg.inputs as Record<string, unknown> | undefined;
  const name = str(inputs?.artistName);
  const template = str(pkg.templateType) === "kit" ? "complete kit" : str(pkg.templateType)?.replace("_", " ");
  const qa = pkg.qa as { readiness?: { score?: unknown } } | undefined;
  const score = typeof qa?.readiness?.score === "number" ? qa.readiness.score : undefined;
  // v1/v2 kits may contain invented claims; the dashboard disables them, so
  // the library flags them instead of presenting them as finished work.
  const old = (typeof pkg.generationVersion === "number" ? pkg.generationVersion : 0) < 2;
  return {
    id: `epk:${row.id}`,
    kind: "epk",
    typeLabel: "EPK",
    title: `${name ?? "Artist"} — ${template ? `${template} ` : ""}EPK`,
    source: "epk",
    readiness: score,
    status: old ? "needs regeneration" : score === undefined || score < 50 ? "saved draft" : "saved",
    updatedAt: row.updated_at || row.created_at || new Date(0).toISOString(),
    href: `/app/epk?epk=${encodeURIComponent(row.id)}`,
  };
}

/** Merge both sources, newest first. */
export function buildLibrary(input: {
  deskItems: DeskItemRow[];
  epks: EpkRow[];
  deskNames?: Record<string, string>;
}): LibraryItem[] {
  const items: LibraryItem[] = [];
  for (const r of input.deskItems) items.push(mapDeskItem(r, input.deskNames));
  for (const r of input.epks) { const m = mapEpk(r); if (m) items.push(m); }
  return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
