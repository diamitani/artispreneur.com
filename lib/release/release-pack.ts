/**
 * Distributor Delivery Readiness: a deterministic validator for a release pack.
 *
 * Checks what distributors (DistroKid, TuneCore, CD Baby, Ditto, ...) reject
 * or delay a release for: malformed or duplicate ISRCs, a bad UPC, missing
 * required metadata, split sheets that do not total 100%, artwork below store
 * spec, and a release date inside the delivery lead time. No network, no AI:
 * the same input always gives the same checklist and CSV.
 *
 * It validates only what the artist supplies. It does not verify ownership,
 * contact a distributor, or deliver anything.
 */
import { z } from "zod";
import { normalizeIsrc } from "@/lib/royalty-check/check";

export const RELEASE_PACK_VERSION = "release_pack_v1";
const SPLIT_TOLERANCE = 0.01;
const MIN_ARTWORK_PX = 3000;
const RECOMMENDED_LEAD_DAYS = 28;
const MIN_LEAD_DAYS = 14;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const share = z.object({
  name: z.string().trim().min(1).max(120),
  role: z.string().trim().max(60).optional(),
  share: z.number().finite().min(0).max(100),
  pro: z.string().trim().max(40).optional(),
  ipi: z.string().trim().max(20).optional(),
}).strict();

export const ReleasePackSchema = z.object({
  release: z.object({
    title: z.string().trim().max(200).optional(),
    primary_artist: z.string().trim().max(200).optional(),
    type: z.enum(["single", "ep", "album", "mixtape"]).optional(),
    release_date: isoDate.optional(),
    upc: z.string().trim().max(20).optional(),
    label: z.string().trim().max(200).optional(),
    primary_genre: z.string().trim().max(60).optional(),
    language: z.string().trim().max(40).optional(),
    copyright_line: z.string().trim().max(200).optional(),
    phonographic_line: z.string().trim().max(200).optional(),
    artwork: z.object({ width: z.number().int().min(1).max(20000), height: z.number().int().min(1).max(20000) }).strict().optional(),
  }).strict(),
  tracks: z.array(z.object({
    title: z.string().trim().max(200).optional(),
    isrc: z.string().trim().max(20).optional(),
    duration_seconds: z.number().int().min(1).max(14400).optional(),
    explicit: z.boolean().optional(),
    featured_artists: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
    writers: z.array(z.string().trim().min(1).max(120)).max(30).optional(),
    publishing_splits: z.array(share).max(30).optional(),
    master_splits: z.array(share).max(30).optional(),
  }).strict()).min(1).max(50),
  as_of: isoDate.optional(),
}).strict();

export type ReleasePack = z.infer<typeof ReleasePackSchema>;

export interface PackCheck {
  id: string;
  scope: string;
  severity: "error" | "warning";
  ok: boolean;
  message: string;
  fix: string | null;
}

export interface ReleasePackResult {
  rubric_version: string;
  status: "ready_for_distributor" | "needs_fixes" | "ready_with_warnings";
  errors: number;
  warnings: number;
  checks: PackCheck[];
  checklist: string[];
  csv: string;
  csv_columns: string[];
  limitations: string;
}

function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86_400_000);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function csvCell(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  // Neutralise spreadsheet formulas (CSV injection) and quote when needed.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export const RELEASE_CSV_COLUMNS = [
  "release_title", "primary_artist", "release_type", "release_date", "upc", "label", "primary_genre", "language", "c_line", "p_line",
  "track_number", "track_title", "isrc", "duration_seconds", "explicit", "featured_artists", "writers", "publishing_splits", "master_splits",
];

/** Validate a release pack. Pure and deterministic. */
export function validateReleasePack(pack: ReleasePack, today: string = new Date().toISOString().slice(0, 10)): ReleasePackResult {
  const checks: PackCheck[] = [];
  const add = (id: string, scope: string, severity: "error" | "warning", ok: boolean, message: string, fix: string | null = null) =>
    checks.push({ id, scope, severity, ok, message, fix: ok ? null : fix });
  const r = pack.release;
  const asOf = pack.as_of ?? today;

  // Release-level metadata.
  add("release_title", "release", "error", Boolean(r.title), r.title ? "Release title is set." : "Release title is missing.", "Add the release title exactly as it should appear in stores.");
  add("primary_artist", "release", "error", Boolean(r.primary_artist), r.primary_artist ? "Primary artist is set." : "Primary artist is missing.", "Add the primary artist name exactly as it appears on your artist profiles.");
  add("primary_genre", "release", "error", Boolean(r.primary_genre), r.primary_genre ? "Primary genre is set." : "Primary genre is missing.", "Pick the primary genre your distributor offers.");
  add("release_date", "release", "error", Boolean(r.release_date), r.release_date ? `Release date is ${r.release_date}.` : "Release date is missing.", "Set a release date (YYYY-MM-DD).");
  if (r.release_date) {
    const lead = daysBetween(asOf, r.release_date);
    if (lead < MIN_LEAD_DAYS) {
      add("lead_time", "release", "error", false, `Release is ${lead} day(s) out (as of ${asOf}). Most distributors need 2–4 weeks, and editorial playlist pitches need at least 7 days of lead time once the release is delivered.`, `Move the date to ${RECOMMENDED_LEAD_DAYS}+ days out, or accept no editorial pitch and possible store delays.`);
    } else {
      add("lead_time", "release", "warning", lead >= RECOMMENDED_LEAD_DAYS, lead >= RECOMMENDED_LEAD_DAYS ? `Release is ${lead} days out: enough lead time for delivery and an editorial pitch.` : `Release is ${lead} days out. Deliverable, but tight for an editorial pitch.`, `Deliver today and pitch as soon as the release appears in your Spotify for Artists dashboard.`);
    }
  }
  if (r.upc !== undefined && r.upc !== "") {
    const ok = /^\d{12,13}$/.test(r.upc);
    add("upc_format", "release", "error", ok, ok ? "UPC/EAN format is valid." : "UPC must be 12 digits (or a 13-digit EAN).", "Use the UPC your distributor assigned, or leave it blank so they assign one.");
  }
  add("copyright_lines", "release", "warning", Boolean(r.copyright_line && r.phonographic_line), r.copyright_line && r.phonographic_line ? "© and ℗ lines are set." : "© and/or ℗ line is missing.", "Add both, e.g. \"© 2027 Artist Name\" and \"℗ 2027 Artist Name\".");
  if (r.artwork) {
    const square = r.artwork.width === r.artwork.height;
    const big = r.artwork.width >= MIN_ARTWORK_PX && r.artwork.height >= MIN_ARTWORK_PX;
    add("artwork_spec", "release", "error", square && big, square && big ? `Artwork is ${r.artwork.width}×${r.artwork.height}.` : `Artwork is ${r.artwork.width}×${r.artwork.height}; stores need a square image at least ${MIN_ARTWORK_PX}×${MIN_ARTWORK_PX}.`, `Export square artwork at ${MIN_ARTWORK_PX}×${MIN_ARTWORK_PX} px (RGB JPG or PNG), with no URLs, prices or social handles.`);
  } else {
    add("artwork_spec", "release", "warning", false, "Artwork size not supplied, so it was not checked.", `Confirm the cover is square and at least ${MIN_ARTWORK_PX}×${MIN_ARTWORK_PX} px.`);
  }
  if (r.type) {
    const n = pack.tracks.length;
    const fits = r.type === "single" ? n <= 3 : r.type === "ep" ? n >= 2 && n <= 6 : n >= 4 || r.type === "mixtape";
    add("release_type", "release", "warning", fits, fits ? `${n} track(s) fits a ${r.type}.` : `${n} track(s) is unusual for a ${r.type}; stores may relabel it.`, "Check the release type against your track count and durations.");
  }

  // Track-level checks.
  const seenIsrc = new Map<string, number>();
  pack.tracks.forEach((t, i) => {
    const scope = `track ${i + 1}${t.title ? ` (${t.title})` : ""}`;
    add(`track_${i + 1}_title`, scope, "error", Boolean(t.title), t.title ? "Title is set." : "Track title is missing.", "Add the track title.");
    if (!t.isrc) {
      add(`track_${i + 1}_isrc`, scope, "warning", false, "No ISRC supplied.", "Use your existing ISRC if this recording was released before; otherwise let the distributor assign one and record it in your catalog.");
    } else {
      const norm = normalizeIsrc(t.isrc);
      add(`track_${i + 1}_isrc`, scope, "error", Boolean(norm), norm ? `ISRC ${norm} is well-formed.` : `"${t.isrc}" is not a valid ISRC.`, "ISRCs are 12 characters: CC-XXX-YY-NNNNN.");
      if (norm) {
        const prev = seenIsrc.get(norm);
        if (prev !== undefined) add(`track_${i + 1}_isrc_unique`, scope, "error", false, `ISRC ${norm} is also used on track ${prev + 1}.`, "Every recording needs its own ISRC.");
        else seenIsrc.set(norm, i);
      }
    }
    add(`track_${i + 1}_explicit`, scope, "warning", typeof t.explicit === "boolean", typeof t.explicit === "boolean" ? `Explicit flag: ${t.explicit ? "explicit" : "clean"}.` : "Explicit/clean flag not set.", "Mark the track explicit or clean; a wrong flag can get it pulled.");
    add(`track_${i + 1}_writers`, scope, "error", Boolean(t.writers?.length || t.publishing_splits?.length), t.writers?.length || t.publishing_splits?.length ? "Songwriters are listed." : "No songwriters listed.", "List every songwriter by legal name; stores and collection societies require composer credits.");

    for (const [kind, label] of [["publishing_splits", "Publishing"], ["master_splits", "Master"]] as const) {
      const rows = t[kind];
      if (!rows?.length) {
        if (kind === "publishing_splits") add(`track_${i + 1}_${kind}`, scope, "warning", false, `${label} split sheet not supplied.`, "Agree and sign a split sheet before release: it decides who gets paid.");
        continue;
      }
      const total = round2(rows.reduce((s, x) => s + x.share, 0));
      const ok = Math.abs(total - 100) <= SPLIT_TOLERANCE;
      add(`track_${i + 1}_${kind}`, scope, "error", ok, ok ? `${label} splits total 100%.` : `${label} splits total ${total}%, not 100%.`, `Adjust the ${label.toLowerCase()} shares so they add up to exactly 100%.`);
      const names = rows.map((x) => x.name.toLowerCase());
      const dup = names.find((n, k) => names.indexOf(n) !== k);
      if (dup) add(`track_${i + 1}_${kind}_dupes`, scope, "error", false, `${label} split lists "${rows[names.indexOf(dup)].name}" more than once.`, "Combine duplicate rows into one share per person.");
    }
  });

  const failing = checks.filter((c) => !c.ok);
  const errors = failing.filter((c) => c.severity === "error").length;
  const warnings = failing.filter((c) => c.severity === "warning").length;

  const splitText = (rows?: { name: string; share: number; role?: string }[]) => (rows ?? []).map((x) => `${x.name}${x.role ? ` (${x.role})` : ""} ${x.share}%`).join("; ");
  const lines = [RELEASE_CSV_COLUMNS.join(",")];
  pack.tracks.forEach((t, i) => {
    lines.push([
      r.title, r.primary_artist, r.type, r.release_date, r.upc, r.label, r.primary_genre, r.language, r.copyright_line, r.phonographic_line,
      i + 1, t.title, t.isrc ? normalizeIsrc(t.isrc) || t.isrc : "", t.duration_seconds, typeof t.explicit === "boolean" ? (t.explicit ? "explicit" : "clean") : "",
      (t.featured_artists ?? []).join("; "), (t.writers ?? []).join("; "), splitText(t.publishing_splits), splitText(t.master_splits),
    ].map(csvCell).join(","));
  });

  return {
    rubric_version: RELEASE_PACK_VERSION,
    status: errors > 0 ? "needs_fixes" : warnings > 0 ? "ready_with_warnings" : "ready_for_distributor",
    errors,
    warnings,
    checks,
    checklist: failing.map((c) => `[${c.severity === "error" ? "FIX" : "CHECK"}] ${c.scope}: ${c.message}${c.fix ? ` ${c.fix}` : ""}`),
    csv: lines.join("\n"),
    csv_columns: RELEASE_CSV_COLUMNS,
    limitations: "Checks only the facts supplied, against common distributor and store rules. It does not verify ownership, audio, or artwork content, and nothing is delivered. Each distributor has its own extra rules.",
  };
}
