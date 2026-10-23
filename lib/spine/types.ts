/**
 * WS9 Label OS spine: shared types. Pure, no server imports.
 * The spine bridges the existing catalog tables (catalog_tracks,
 * catalog_splits, catalog_dsp_sync) and the WS9 tables from migrations
 * 036 to 039. Nothing in this module files anything with any registry.
 */

export const REGISTRIES = [
  "ascap",
  "bmi_songview",
  "mlc",
  "soundexchange",
  "afm_sag_aftra",
  "ppl",
  "prs",
] as const;
export type RegistryId = (typeof REGISTRIES)[number];

export const REGISTRY_NAMES: Record<RegistryId, string> = {
  ascap: "ASCAP",
  bmi_songview: "BMI (via Songview)",
  mlc: "The MLC",
  soundexchange: "SoundExchange",
  afm_sag_aftra: "AFM and SAG-AFTRA Fund",
  ppl: "PPL",
  prs: "PRS for Music",
};

export type RegistrationStatus = "registered" | "missing" | "wrong" | "unknown";
export type LookupSource = "operator" | "mlc_api" | "self_report";

export interface Citation {
  source: string;
  url?: string;
  lookupDate: string;
  note?: string;
}

export interface SpineTrackRow {
  id: string;
  user_id: string;
  title: string;
  isrc: string | null;
  iswc?: string | null;
  upc?: string | null;
  status: string;
  metadata?: Record<string, unknown> | null;
  completeness_score?: number | null;
  release_date?: string | null;
}

export interface SpineSplitRow {
  id?: string;
  track_id: string;
  user_id: string;
  collaborator_name: string;
  collaborator_email?: string | null;
  role: string;
  publishing_percentage: number | string;
  master_percentage: number | string;
  pro_affiliation?: string | null;
  pro_cae_ipi?: string | null;
  signature_status: string;
  signed_at?: string | null;
}

export interface SpineDspRow {
  track_id: string;
  platform: string;
  stream_count: number | string | null;
  estimated_royalties: number | string | null;
  unclaimed_royalties: number | string | null;
  last_synced_at: string | null;
}

export interface Registration {
  workKey: string;
  registry: RegistryId;
  status: RegistrationStatus;
  source: LookupSource;
  lookupDate: string | null;
  citation: Citation | null;
  externalRef: string | null;
}

export interface SpineFinding {
  workKey: string;
  registry: RegistryId | null;
  ruleId: string;
  severity: "low" | "medium" | "high";
  title: string;
  detail: string;
  citation: Citation | null;
  deadline: string | null;
  estimatedLowUsd: number | null;
  estimatedHighUsd: number | null;
  estimateBasis: string | null;
  artistVisible: boolean;
}

export interface SpineContributor {
  name: string;
  normalizedName: string;
  role: string;
  proAffiliation: string | null;
  ipi: string | null;
  publishingPct: number;
  masterPct: number;
  signatureStatus: string;
  signed: boolean;
}

export interface SpineWork {
  workKey: string;
  title: string;
  trackId: string | null;
  isrc: string | null;
  iswc: string | null;
  status: string;
  /** Typed catalogue object: track, set, edit, beat, session, work. Sets and edits are the DJ catalog (design 2.2). */
  workType: string;
  contributors: SpineContributor[];
  publishingTotal: number;
  masterTotal: number;
  splitsSigned: boolean;
  registrations: Registration[];
}

/**
 * Artist type model lives in ONE registry module (type-registry.ts),
 * per ARTIST-TYPE-DESIGN.md Section 3. Re-exported here so spine
 * consumers keep a single import site. Field is artist_kind, NOT
 * artist_type; operator is an overlay role, never a kind.
 */
export {
  ARTIST_KINDS,
  MUSIC_SUBTYPES,
  OPERATOR_ROLES,
  TYPE_SOURCES,
  SUBTYPE_DEFINITIONS,
  asAlsoKinds,
  asArtistKind,
  asMusicSubtypes,
  asOperatorRole,
  asTypeConfidence,
  asTypeSource,
  typeProfileFromRow,
  type ArtistKind,
  type MusicSubtype,
  type OperatorRole,
  type TypeProfile,
  type TypeSource,
} from "./type-registry";

export function normalizeTitle(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, " ");
}

export function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ");
}

export function workKeyFor(title: string): string {
  return normalizeTitle(title);
}

export function hasCitation(c: Citation | null | undefined): boolean {
  return Boolean(c && c.source && c.source.trim() && c.lookupDate && c.lookupDate.trim());
}

/** Citation rule: a finding without a citation can never be artist visible. */
export function canBeArtistVisible(f: Pick<SpineFinding, "citation">): boolean {
  return hasCitation(f.citation);
}

export function withVisibility(f: SpineFinding): SpineFinding {
  return { ...f, artistVisible: f.artistVisible && canBeArtistVisible(f) };
}

export function num(v: number | string | null | undefined): number {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : 0;
}
