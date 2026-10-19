/**
 * Free Royalty Health Check (/royalty-check): the pure logic, shared by the page, the API and
 * the operator console. No server imports, so it is unit-tested directly
 * (tests/royalty-check.test.ts).
 *
 * One song earns from four separate places, and each needs its own setup:
 *   PRO            songwriting performance royalties (writer joins, then registers every work)
 *   The MLC        US streaming mechanicals on the composition
 *   SoundExchange  digital performance of the recording on non-interactive services
 *                  (satellite, internet and cable radio). Not Spotify or Apple Music streams.
 *   Distributor    master royalties from streams and downloads
 *
 * v0 is run by hand: the artist gets an instant self-check from their answers, then the operator
 * looks each song up in the free public databases and sends the report. We never file anything
 * on the artist's behalf (docs/29-label-os-review.md, section 6).
 */
import { isValidEmail } from "@/lib/official/journey";

export const PRO_OPTIONS = [
  { id: "none", label: "Not registered with a PRO" },
  { id: "ascap", label: "ASCAP" },
  { id: "bmi", label: "BMI" },
  { id: "sesac", label: "SESAC" },
  { id: "gmr", label: "GMR" },
  { id: "other", label: "Another PRO (PRS, SOCAN, GEMA…)" },
  { id: "unsure", label: "Not sure" },
] as const;

export const YES_NO_UNSURE = [
  { id: "yes", label: "Yes" },
  { id: "no", label: "No" },
  { id: "unsure", label: "Not sure" },
] as const;

export const SPLITS_OPTIONS = [
  { id: "all", label: "Yes, for every co-written song" },
  { id: "some", label: "For some songs" },
  { id: "none", label: "No written split sheets" },
  { id: "solo", label: "I write everything alone" },
] as const;

export const LISTENER_OPTIONS = [
  { id: "under-1k", label: "Under 1,000" },
  { id: "1k-5k", label: "1,000 – 5,000" },
  { id: "5k-50k", label: "5,000 – 50,000" },
  { id: "50k-250k", label: "50,000 – 250,000" },
  { id: "over-250k", label: "Over 250,000" },
  { id: "unsure", label: "Not sure" },
] as const;

export type ProId = (typeof PRO_OPTIONS)[number]["id"];
export type YesNoUnsure = (typeof YES_NO_UNSURE)[number]["id"];
export type SplitsId = (typeof SPLITS_OPTIONS)[number]["id"];
export type ListenersId = (typeof LISTENER_OPTIONS)[number]["id"];

export const MAX_SONGS = 50;

export interface Song {
  title: string;
  cowriters: string;
  isrc: string;
}

export interface CheckRequest {
  email: string;
  artistName: string;
  legalName: string;
  country: string;
  pro: ProId;
  publisher: string;
  distributor: string;
  mlc: YesNoUnsure;
  soundexchange: YesNoUnsure;
  splits: SplitsId;
  listeners: ListenersId;
  songs: Song[];
  source: string;
}

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function pick<T extends string>(v: unknown, options: ReadonlyArray<{ id: T }>): T | null {
  return options.find((o) => o.id === v)?.id ?? null;
}

const ISRC_RE = /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/;

/** "CC-XXX-YY-NNNNN" or with spaces → "CCXXXYYNNNNN". Returns "" when it isn't a valid ISRC. */
export function normalizeIsrc(raw: string): string {
  const compact = raw.toUpperCase().replace(/[\s-]/g, "");
  return ISRC_RE.test(compact) ? compact : "";
}

/**
 * One song per line: `Title`, `Title | co-writers`, or `Title | co-writers | ISRC`.
 * Dashes and commas stay inside titles; only `|` or a tab splits columns. Blank lines and
 * duplicates are dropped, and the list is capped at MAX_SONGS.
 */
export function parseSongs(text: string): Song[] {
  const seen = new Set<string>();
  const songs: Song[] = [];
  for (const line of text.split(/\r?\n/)) {
    const [rawTitle = "", rawCowriters = "", rawIsrc = ""] = line.split(/\s*[|\t]\s*/);
    const title = rawTitle.replace(/^\s*(?:\d+[.)]|[-*•])\s+/, "").trim().slice(0, 160);
    if (!title) continue;
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    songs.push({ title, cowriters: rawCowriters.trim().slice(0, 200), isrc: normalizeIsrc(rawIsrc) });
    if (songs.length >= MAX_SONGS) break;
  }
  return songs;
}

export type Validation = { ok: true; value: CheckRequest } | { ok: false; error: string };

/** Validate a POST body from the page. Songs arrive as the raw textarea text. */
export function validateCheckRequest(body: Record<string, unknown>): Validation {
  const email = str(body.email, 200).toLowerCase();
  if (!isValidEmail(email)) return { ok: false, error: "Enter a valid email so we can send your report." };
  const artistName = str(body.artistName, 120);
  if (!artistName) return { ok: false, error: "Enter your artist name." };

  const pro = pick(body.pro, PRO_OPTIONS);
  const mlc = pick(body.mlc, YES_NO_UNSURE);
  const soundexchange = pick(body.soundexchange, YES_NO_UNSURE);
  const splits = pick(body.splits, SPLITS_OPTIONS);
  const listeners = pick(body.listeners, LISTENER_OPTIONS);
  if (!pro || !mlc || !soundexchange || !splits || !listeners) {
    return { ok: false, error: "Answer every question (pick “Not sure” if you don’t know)." };
  }

  const songs = parseSongs(str(body.songs, 20000));
  if (songs.length === 0) return { ok: false, error: "Add at least one song title." };

  return {
    ok: true,
    value: {
      email,
      artistName,
      legalName: str(body.legalName, 120),
      country: str(body.country, 60),
      pro,
      publisher: str(body.publisher, 80),
      distributor: str(body.distributor, 80),
      mlc,
      soundexchange,
      splits,
      listeners,
      songs,
      source: str(body.source, 40),
    },
  };
}

// ---------------------------------------------------------------------------
// Instant self-check (from the artist's answers alone)
// ---------------------------------------------------------------------------

export type StreamId = "pro" | "mlc" | "soundexchange" | "distributor" | "splits";
export type StreamStatus = "ok" | "at_risk" | "unknown";

export interface StreamResult {
  id: StreamId;
  title: string;
  /** What this place pays for, in one line. */
  pays: string;
  status: StreamStatus;
  /** What we think, given their answers. */
  finding: string;
  /** What to do next. Empty when nothing is needed. */
  fix: string;
  url: string;
}

const NO_PUBLISHER = new Set(["", "none", "no", "n/a", "self", "myself", "not sure"]);

export function hasAdminPublisher(publisher: string): boolean {
  return !NO_PUBLISHER.has(publisher.trim().toLowerCase());
}

export function selfCheck(req: Pick<CheckRequest, "pro" | "mlc" | "soundexchange" | "distributor" | "splits" | "publisher">): StreamResult[] {
  const results: StreamResult[] = [];
  const admin = hasAdminPublisher(req.publisher);

  const proName = PRO_OPTIONS.find((o) => o.id === req.pro)?.label ?? "your PRO";
  results.push({
    id: "pro",
    title: "Songwriting performance royalties",
    pays: "Radio, TV, live shows, venues and streaming plays of your songwriting.",
    url: "https://www.bmi.com/join",
    ...(req.pro === "none"
      ? { status: "at_risk", finding: "You're not registered with a PRO, so nobody collects these for you.", fix: "Join a PRO as a writer (ASCAP or BMI in the US), then register every song as a work." }
      : req.pro === "unsure"
        ? { status: "unknown", finding: "You're not sure if you're registered with a PRO.", fix: "We'll search the public PRO databases for your name and songs." }
        : { status: "ok", finding: `You're with ${proName}. The common gap is songs that were never registered as works.`, fix: "We'll check each song in the public PRO database." }),
  });

  results.push({
    id: "mlc",
    title: "US streaming mechanicals",
    pays: "The composition side of every US stream on Spotify, Apple Music, Amazon and more.",
    url: "https://www.themlc.com",
    ...(req.mlc === "yes"
      ? { status: "ok", finding: "You're registered with The MLC.", fix: "We'll check each song is matched in The MLC's public search." }
      : admin
        ? { status: "unknown", finding: `Your publisher or admin (${req.publisher.trim()}) usually registers songs with The MLC for you.`, fix: "We'll check your songs show up in The MLC's public search." }
        : req.mlc === "no"
          ? { status: "at_risk", finding: "Not registered with The MLC and no publishing admin, so US streaming mechanicals likely aren't reaching you.", fix: "Register as a self-administered songwriter at themlc.com (free) and add your songs, or sign with a publishing admin." }
          : { status: "unknown", finding: "You're not sure about The MLC.", fix: "We'll search The MLC's public database for your songs." }),
  });

  results.push({
    id: "soundexchange",
    title: "Digital radio royalties for your recordings",
    pays: "SiriusXM, Pandora radio and other internet and cable radio. Not Spotify or Apple Music streams.",
    url: "https://www.soundexchange.com",
    ...(req.soundexchange === "yes"
      ? { status: "ok", finding: "You're registered with SoundExchange.", fix: "We'll check your recordings are listed in SoundExchange's ISRC search." }
      : req.soundexchange === "no"
        ? { status: "at_risk", finding: "Not registered with SoundExchange. Your distributor does not collect this for you.", fix: "Register free at soundexchange.com as a featured artist (and as the recording owner if you own your masters)." }
        : { status: "unknown", finding: "You're not sure about SoundExchange.", fix: "We'll look your recordings up in SoundExchange's ISRC search." }),
  });

  const distributor = req.distributor.trim();
  results.push({
    id: "distributor",
    title: "Master royalties from streams and downloads",
    pays: "The recording side of every stream and download, paid through your distributor.",
    url: "",
    ...(distributor && !NO_PUBLISHER.has(distributor.toLowerCase())
      ? { status: "ok", finding: `You release through ${distributor}.`, fix: "" }
      : { status: "unknown", finding: "You didn't name a distributor.", fix: "If your music is on streaming services, tell us who delivered it so we can check your release details." }),
  });

  results.push({
    id: "splits",
    title: "Signed split sheets",
    pays: "Not money on their own, but registrations and claims get stuck without them.",
    url: "",
    ...(req.splits === "all" || req.splits === "solo"
      ? { status: "ok", finding: req.splits === "solo" ? "You write alone, so there are no splits to sign." : "Every co-written song has a signed split sheet.", fix: "" }
      : { status: "at_risk", finding: req.splits === "some" ? "Some co-written songs have no signed split sheet." : "No written split sheets for co-written songs.", fix: "Sign a split sheet for every co-write before registering it. Artispreneur's contract library has a free one." }),
  });

  return results;
}

export function atRiskCount(results: StreamResult[]): number {
  return results.filter((r) => r.status === "at_risk").length;
}

/** The target artist from the research: 5K+ monthly listeners, where gaps tend to be worth money. */
export function fitsTargetArtist(listeners: ListenersId): boolean {
  return listeners === "5k-50k" || listeners === "50k-250k" || listeners === "over-250k";
}

// ---------------------------------------------------------------------------
// Operator lookups and findings
// ---------------------------------------------------------------------------

export type LookupStatus = "unchecked" | "found" | "missing" | "wrong";
export const LOOKUP_STATUSES: LookupStatus[] = ["unchecked", "found", "missing", "wrong"];
export const LOOKUP_PLACES = ["pro", "mlc", "soundexchange"] as const;
export type LookupPlace = (typeof LOOKUP_PLACES)[number];

export interface SongFinding {
  title: string;
  pro: LookupStatus;
  mlc: LookupStatus;
  soundexchange: LookupStatus;
  note: string;
}

/** Where the operator checks each song by hand. Plain search pages: the title is copied in. */
export function lookupLinks(pro: ProId): Array<{ place: LookupPlace; label: string; url: string }> {
  const proLink =
    pro === "ascap"
      ? { label: "ASCAP repertory (Songview)", url: "https://www.ascap.com/repertory" }
      : { label: "BMI repertoire (Songview)", url: "https://repertoire.bmi.com/" };
  return [
    { place: "pro", ...proLink },
    { place: "mlc", label: "The MLC public search", url: "https://portal.themlc.com/search" },
    { place: "soundexchange", label: "SoundExchange ISRC search", url: "https://isrc.soundexchange.com/" },
  ];
}

/** Blank findings for each song, keeping anything already recorded for the same title. */
export function initFindings(songs: Song[], existing: SongFinding[] = []): SongFinding[] {
  const byTitle = new Map(existing.map((f) => [f.title.toLowerCase(), f]));
  return songs.map(
    (s) => byTitle.get(s.title.toLowerCase()) ?? { title: s.title, pro: "unchecked", mlc: "unchecked", soundexchange: "unchecked", note: "" },
  );
}

/** Coerce stored or posted findings into the shape above, dropping anything malformed. */
export function sanitizeFindings(raw: unknown): SongFinding[] {
  if (!Array.isArray(raw)) return [];
  const status = (v: unknown): LookupStatus => (LOOKUP_STATUSES.includes(v as LookupStatus) ? (v as LookupStatus) : "unchecked");
  return raw
    .slice(0, MAX_SONGS)
    .filter((f): f is Record<string, unknown> => !!f && typeof f === "object")
    .map((f) => ({
      title: str(f.title, 160),
      pro: status(f.pro),
      mlc: status(f.mlc),
      soundexchange: status(f.soundexchange),
      note: str(f.note, 300),
    }))
    .filter((f) => f.title);
}

export function songHasGap(f: SongFinding): boolean {
  return LOOKUP_PLACES.some((p) => f[p] === "missing" || f[p] === "wrong");
}

export function findingsHaveGap(findings: SongFinding[]): boolean {
  return findings.some(songHasGap);
}

// ---------------------------------------------------------------------------
// Report (the operator reviews it, then sends it)
// ---------------------------------------------------------------------------

const PLACE_NAMES: Record<LookupPlace, string> = { pro: "your PRO", mlc: "The MLC", soundexchange: "SoundExchange" };

const FIX_STEPS: Record<LookupPlace, string> = {
  pro: "Sign in to your PRO account and register each missing song as a work, with every co-writer and their share. Fix wrong entries the same way.",
  mlc: "Sign in at portal.themlc.com (free for self-administered songwriters) and add each missing song with its co-writers and the recording's ISRC. If you have a publishing admin, send them this list instead.",
  soundexchange: "Sign in at soundexchange.com and add each missing recording with its ISRC. Register as the featured artist, and as the recording owner too if you own your masters.",
};

export interface ReportInput {
  artistName: string;
  selfCheck: StreamResult[];
  findings: SongFinding[];
  estimatedGapUsd: number | null;
}

export function formatUsd(n: number): string {
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

/** Plain-text report the operator copies into an email. Says only what was checked. */
export function buildReport(input: ReportInput): string {
  const lines: string[] = [];
  const checked = input.findings.filter((f) => LOOKUP_PLACES.some((p) => f[p] !== "unchecked"));
  const gaps = input.findings.filter(songHasGap);

  lines.push(`Hi ${input.artistName},`, "");
  lines.push("Here's your free Royalty Health Check. We looked up your songs in the public databases for the PROs, The MLC and SoundExchange.", "");

  lines.push("THE SHORT VERSION");
  if (checked.length === 0) {
    lines.push("We haven't finished the song-by-song lookups yet.");
  } else if (gaps.length === 0) {
    lines.push(`We checked ${checked.length} song${checked.length === 1 ? "" : "s"} and didn't find any missing registrations. Nice work.`);
  } else {
    lines.push(`We checked ${checked.length} song${checked.length === 1 ? "" : "s"}. ${gaps.length} ${gaps.length === 1 ? "has" : "have"} at least one registration missing or wrong.`);
  }
  if (input.estimatedGapUsd && input.estimatedGapUsd > 0) {
    lines.push(`Rough estimate of money at stake: about ${formatUsd(input.estimatedGapUsd)}. This is an estimate, not a promise; what you actually receive depends on your plays and each organization's rules.`);
  }
  lines.push("");

  if (gaps.length > 0) {
    lines.push("SONG BY SONG");
    for (const f of gaps) {
      const problems = LOOKUP_PLACES.filter((p) => f[p] === "missing" || f[p] === "wrong").map(
        (p) => `${f[p] === "missing" ? "missing from" : "listed wrong at"} ${PLACE_NAMES[p]}`,
      );
      lines.push(`- ${f.title}: ${problems.join("; ")}${f.note ? ` (${f.note})` : ""}`);
    }
    lines.push("");

    lines.push("HOW TO FIX IT");
    for (const p of LOOKUP_PLACES) {
      if (gaps.some((f) => f[p] === "missing" || f[p] === "wrong")) lines.push(`- ${PLACE_NAMES[p][0].toUpperCase()}${PLACE_NAMES[p].slice(1)}: ${FIX_STEPS[p]}`);
    }
    lines.push("");
  }

  const otherRisks = input.selfCheck.filter((r) => r.status === "at_risk" && (r.id === "splits" || r.id === "distributor"));
  if (otherRisks.length > 0) {
    lines.push("ALSO WORTH FIXING");
    for (const r of otherRisks) lines.push(`- ${r.title}: ${r.finding} ${r.fix}`.trim());
    lines.push("");
  }

  lines.push("You stay in control: we never sign in to your accounts or file anything for you. Most PROs only pay back a few years, so it's worth fixing these soon.", "");
  lines.push("Want this checked automatically every time you release? Artispreneur All-Access walks every new release through registration, splits and your EPK: https://www.artispreneur.com/pricing", "");
  lines.push("This is general information, not legal or financial advice.", "");
  lines.push("— The Artispreneur team");
  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Go / no-go gate (docs/29-label-os-review.md, 4.1)
// ---------------------------------------------------------------------------

export interface GateRow {
  listeners: ListenersId;
  status: "new" | "in_review" | "report_sent" | "closed";
  findings: SongFinding[];
  estimatedGapUsd: number | null;
  paid: boolean;
}

export interface GateMetrics {
  total: number;
  reviewed: number;
  /** Reviewed artists with 5K+ monthly listeners: the cohort the gate is measured on. */
  targetReviewed: number;
  targetWithGap: number;
  /** Share of the target cohort with a fixable gap, 0–100, or null with no data. */
  targetGapPct: number | null;
  /** Median estimated gap across the target cohort, or null with no estimates. */
  targetMedianGapUsd: number | null;
  paid: number;
  /** Gate: at least 40% show a gap AND the median gap is at least $250, on 15+ reviewed. */
  gatePassed: boolean | null;
}

export const GATE = { minReviewed: 15, minGapPct: 40, minMedianUsd: 250 } as const;

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function gateMetrics(rows: GateRow[]): GateMetrics {
  const reviewed = rows.filter((r) => r.status === "report_sent" || r.status === "closed");
  const target = reviewed.filter((r) => fitsTargetArtist(r.listeners));
  const withGap = target.filter((r) => findingsHaveGap(r.findings));
  const targetGapPct = target.length ? Math.round((withGap.length / target.length) * 100) : null;
  const targetMedianGapUsd = median(target.map((r) => r.estimatedGapUsd).filter((n): n is number => typeof n === "number"));
  const gatePassed =
    target.length < GATE.minReviewed
      ? null
      : (targetGapPct ?? 0) >= GATE.minGapPct && (targetMedianGapUsd ?? 0) >= GATE.minMedianUsd;
  return {
    total: rows.length,
    reviewed: reviewed.length,
    targetReviewed: target.length,
    targetWithGap: withGap.length,
    targetGapPct,
    targetMedianGapUsd,
    paid: rows.filter((r) => r.paid).length,
    gatePassed,
  };
}
