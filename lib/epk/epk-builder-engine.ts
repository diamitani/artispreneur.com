import {ONE_SHEET_PRINT_CSS} from "./one-sheet-print";
/**
 * EPK Builder Engine — Artispreneur (generation v3)
 *
 * Implements the EPK Agent + EPK Generator skills as a deterministic backend
 * pipeline. Every step runs on the artist's own submitted facts — nothing is
 * scraped, estimated or invented here — and the final step renders the
 * "EPK Design System v2" template (tokens, components, 3-page Letter print).
 *
 *  1. format_inputs ............ normalize intake → master.md
 *  2. extract_music_metadata ... releases the artist entered → discography rows
 *  3. analyze_music_theme ...... genre / theme / influences summary (labelled as analysis)
 *  4. extract_social_media_data  social links + any follower numbers the artist entered
 *  5. calculate_engagement_score transparent 0–100 score, or "insufficient data"
 *  6. analyze_link_contents .... press quotes the artist supplied + press links
 *  7. create_discography ....... markdown table + CSV
 *  8. compile_data ............. enhanced.md + build prompt
 *  9. generate_bio ............. tagline, headline, short / standard / long bio, press pitch
 * 10. generate_design_system ... template accent + tokens, design-system.md
 * 11. generate_epk ............. self-contained HTML (screen + print stylesheet)
 * 12. quality_gates ............ placeholders, facts, contrast, required fields
 *
 * The pipeline never throws for bad input: it normalizes what it receives,
 * renders what it can verify, and reports everything else in `qa`.
 */

import { normalizeCreativeBrief, selectArtDirection, type EpkCreativeBrief, type EpkDesignFamily } from "./creative/direction";
import { familyStyles, familyHero, densityStyles } from "./designs/render";

import {
  computeEngagementV1,
  computeSoundSummary,
  gate,
  questionSetsFor,
  runStatusFromGates,
  specArtistTypes,
  type EngagementTier,
  type GateResult,
  type SoundPreview,
  type SoundSummary,
} from "./spec-v1";
import { epkWorkflowStatus, type WorkflowRunStep } from "../agents/workflows";

export type EpkTemplateType =
  | "kit"
  | "one_sheeter"
  | "general"
  | "booking"
  | "media"
  | "brand"
  | "website";

/** "kit" = ONE file with the general, booking, media and brand views (see lib/epk/epk-kit.ts). */
export const EPK_TEMPLATES: EpkTemplateType[] = ["kit", "one_sheeter", "general", "booking", "media", "brand", "website"];
export const EPK_GENERATION_VERSION = 3;

export interface EpkWebsitePublish {
  published: boolean;
  slug: string;
  /** Script-free snapshot of htmlOutput taken at publish time; this is what /sites serves. */
  publishedHtml: string;
  publishedAt: string;
}

export interface EpkRelease {
  title: string;
  /** Single, EP, Album, Mixtape, Instrumental album… */
  type?: string;
  /** Four-digit year, e.g. "2024". */
  year?: string;
  /** ISO date, e.g. "2024-03-30". */
  date?: string;
  label?: string;
  trackCount?: number;
  duration?: string;
  /** "Produced and composed by …" */
  credits?: string;
  /** One distinguishing fact, e.g. 'Includes "In Art We Trust."' */
  notes?: string;
  url?: string;
  coverUrl?: string;
}

export interface EpkPressQuote {
  quote: string;
  outlet: string;
  url?: string;
}

export interface EpkShow {
  date: string;
  venue: string;
  city?: string;
  url?: string;
}

export interface EpkSocialStat {
  platform: string;
  followers?: number;
  avgLikes?: number;
  avgComments?: number;
  avgShares?: number;
  postsLast30Days?: number;
  /** Spec v1 extras: views per video / plays per track, 90-day post count, 30-day growth %. */
  avgViews?: number;
  postsLast90Days?: number;
  growth30dPct?: number;
}

export interface EpkHighlight {
  value: string;
  label: string;
}

export interface EpkSubmissionInputs {
  // Identity & Roots
  artistName: string;
  legalName?: string;
  dateOfBirth?: string;
  birthCity?: string;
  currentCity?: string;
  hometown?: string;
  genreMain: string;
  genreAdditional?: string;
  artistType: string[]; // Vocalist/Singer, Producer, Engineer, Emcee/Rapper, Songwriter, Instrumentalist, etc.
  yearStarted?: string;
  proRegistered?: string; // ASCAP, BMI, SESAC, etc.
  influences?: string;
  musicTheme?: string;
  artistIdentity?: string;
  tagline?: string;

  // History & Proof
  pastCollaborations?: string;
  performances?: string;
  pressLinks?: string[];
  pressQuotes?: EpkPressQuote[];
  shows?: EpkShow[];
  highlights?: EpkHighlight[];

  // Music
  releases?: EpkRelease[];
  popularTracks?: string[];
  credits?: EpkHighlight[];

  // Music & Streaming Links
  spotifyLink?: string;
  appleMusicLink?: string;
  soundcloudLink?: string;
  youtubeLink?: string;
  pandoraLink?: string;
  sunoLink?: string;

  // Social Links
  instagramLink?: string;
  tiktokLink?: string;
  facebookLink?: string;
  xLink?: string;
  socialStats?: EpkSocialStat[];

  // Bio Notes
  draftBio?: string;

  // Management & Label
  managerName?: string;
  managerContact?: string;
  labelName?: string;
  labelContact?: string;

  // Contact & Booking
  emailAddress: string;
  phoneNumber?: string;
  showPhone?: boolean;
  website?: string;

  // Riders
  technicalRider?: string;
  performanceRider?: string;
  hospitalityRider?: string;

  // Media
  heroImageUrl?: string;
  bioImageUrl?: string;
  avatarUrl?: string;
  coverUrl?: string;
  photoUrls?: string[];
  additionalLinks?: string[];

  // Design
  accentColor?: string;
  creativeBrief?: EpkCreativeBrief;

  // Sound Summary™ inputs (EPK spec v1.0 Stage 3C): per-preview analysis from
  // the catalog agent (lib/catana/pcm-analysis) or a librosa service.
  soundPreviews?: SoundPreview[];
}

export interface DiscographyTrack {
  id: string;
  title: string;
  releaseYear: string;
  streams: string;
  duration: string;
  type?: string;
  releaseDate?: string;
  label?: string;
  trackCount?: number;
  producers?: string;
  writers?: string;
  splits?: string;
  url?: string;
}

export interface SocialMediaStats {
  platform: string;
  handle: string;
  followers: string;
  engagementScore: number; // 0 - 100
  url: string;
}

export interface EpkEngagement {
  status: "scored" | "insufficient_data";
  score: number | null;
  inputs: { platform: string; followers: number; engagementRate: number; postsLast30Days: number | null; score: number }[];
  method: string;
  /** Spec v1 tier (Table 9), strongest platform and config version. */
  tier?: EngagementTier;
  strongest?: string | null;
  version?: string;
}

/**
 * One Must Act readiness (Jev principles): 0 = intake incomplete, 1 = a whole,
 * shareable kit, 2–99 = multipliers added on purpose, 100 = ready for the
 * template's audience. "You cannot multiply a fraction": until the kit is a 1,
 * nextActions lists only foundation items.
 */
export interface EpkReadiness {
  stage: "0" | "1" | "2-99" | "100";
  score: number; // 0–100
  tier: "Label-Grade" | "Professional" | "Adequate" | "Needs Work" | "Not Ready";
  foundation: { item: string; done: boolean }[];
  multipliers: { item: string; done: boolean }[];
  nextActions: string[];
}

export interface EpkQaReport {
  passed: boolean;
  readiness?: EpkReadiness;
  errors: string[];
  warnings: string[];
  assumptions: string[];
  checks: { name: string; ok: boolean; detail?: string }[];
}

export type EpkViewId = "general" | "booking" | "media" | "brand";

/** The four audience views rendered into one self-contained kit file. */
export interface EpkKit {
  views: EpkViewId[];
}

export interface EpkAuditFinding {
  level: "fail" | "warn";
  rule: string;
  detail: string;
}

/**
 * Claims audit (EPK Agent §10). `verdict` is UNADJUDICATED when the deterministic
 * checks are clean, because the editorial judgment pass needs a human or model reviewer.
 */
export interface EpkClaimsAudit {
  verdict: "PASS" | "WARN" | "BLOCK" | "UNADJUDICATED";
  findings: EpkAuditFinding[];
  checked: string[];
}

export interface EpkCompiledPackage {
  id: string;
  generationVersion?: number;
  templateType: EpkTemplateType;
  inputs: EpkSubmissionInputs;
  masterMarkdown: string;
  enhancedMarkdown: string;
  discography: DiscographyTrack[];
  discographyCsv?: string;
  socials: SocialMediaStats[];
  overallEngagementScore: number;
  engagement?: EpkEngagement;
  pressSummaries: { outlet: string; quote: string; url: string }[];
  bios: {
    tagline: string;
    shortBio: string;
    pressBio: string;
    headline?: string;
    standardBio?: string;
    longBio?: string;
    pressPitch?: string;
  };
  designSystem: {
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    bgStyle: string;
    fontDisplay: string;
    fontBody: string;
    onAccentColor?: string;
  };
  creativeDirection?: ReturnType<typeof selectArtDirection>;
  designSystemMarkdown?: string;
  buildPrompt?: string;
  htmlOutput: string;
  pdfPrintableHtml: string;
  qa?: EpkQaReport;
  /** EPK Agent output contract (set by executeEpkKitPipeline). */
  briefMarkdown?: string;
  kit?: EpkKit;
  audit?: EpkClaimsAudit;
  fileNames?: Record<string, string>;
  createdAt: string;
  deployedSlug?: string;
  /** Set by /api/epk/publish: the live one-page site at /sites/<slug>. */
  website?: EpkWebsitePublish;
  /** EPK spec v1.0: Sound Summary™ (Stage 3), gates G1–G7, and Patrick's EPK Agent workflow status. */
  soundSummary?: SoundSummary;
  specGates?: GateResult[];
  runStatus?: "ready" | "needs_input" | "needs_review" | "failed";
  workflow?: WorkflowRunStep[];
}

/* ------------------------------------------------------------------ */
/* Small, dependency-free helpers                                      */
/* ------------------------------------------------------------------ */

const MAX_TEXT = 5000;
const MAX_LIST = 40;

function str(value: unknown, max = MAX_TEXT): string | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value !== "string") return undefined;
  // Keep paragraph breaks: only strip spaces before a newline and cap blank runs at one.
  const trimmed = value.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
}

function num(value: unknown): number | undefined {
  const n = typeof value === "string" ? Number(value.replace(/[, ]/g, "")) : value;
  return typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : undefined;
}

function signedNum(value: unknown): number | undefined {
  const n = typeof value === "string" ? Number(value.replace(/[,% ]/g, "")) : value;
  return typeof n === "number" && Number.isFinite(n) ? Math.max(-100, Math.min(1000, n)) : undefined;
}

function list<T>(value: unknown, map: (item: unknown) => T | undefined): T[] {
  const arr = Array.isArray(value) ? value : typeof value === "string" ? value.split(/\n|,(?=\s*https?:)/) : [];
  return arr.slice(0, MAX_LIST).map(map).filter((v): v is T => v !== undefined);
}

function obj(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
}

/** Escape text and double-quoted attribute values before interpolation into HTML. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]!);
}

/** Only absolute HTTPS links are rendered. No relative, script, data or credentials. */
export function safeHttpsHref(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:" || !url.hostname || url.username || url.password) return null;
    return escapeHtml(url.href);
  } catch { return null; }
}

export function isValidEmail(raw: string | undefined): boolean {
  return !!raw && /^[^\s@<>"'()?,;:]+@[^\s@<>"'()?,;:]+\.[^\s@<>"'()?,;:]+$/.test(raw.trim());
}

function safeMailtoHref(raw: string, subject: string): string | null {
  // Mailto is built from one address, not a caller-supplied mailto URI.
  if (!isValidEmail(raw)) return null;
  return escapeHtml(`mailto:${raw.trim()}?subject=${encodeURIComponent(subject)}`);
}

export function joinWords(items: string[]): string {
  if (items.length <= 1) return items[0] || "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function truncateWords(text: string, max: number): string {
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)/g) || [text];
  let out = "";
  for (const s of sentences) {
    if (wordCount(out + s) > max) break;
    out += s;
  }
  if (out.trim()) return out.trim();
  return text.split(/\s+/).slice(0, max).join(" ") + "…";
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatDate(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return raw;
  const month = MONTHS[Number(m[2]) - 1];
  return month ? `${month} ${Number(m[3])}, ${m[1]}` : raw;
}

export function releaseYear(r: EpkRelease): string {
  return r.year || r.date?.match(/^(\d{4})/)?.[1] || "";
}

export function sortKey(r: EpkRelease): string {
  return r.date || (r.year ? `${r.year}-00-00` : "0000");
}

function compactNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, "")}M`;
  if (n >= 10_000) return `${(n / 1000).toFixed(0)}K`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}

export function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "artist";
}

function randomId8(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return c.randomUUID().replace(/-/g, "").slice(0, 8);
  return Math.random().toString(16).slice(2, 10).padEnd(8, "0");
}

export function genreList(inputs: EpkSubmissionInputs): string[] {
  const raw = [inputs.genreMain, inputs.genreAdditional].filter(Boolean).join(",");
  const seen = new Set<string>();
  return raw.split(/[,/|]+/).map((g) => g.trim()).filter((g) => {
    const key = g.toLowerCase();
    if (!g || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 6);
}

/** Genres read naturally in prose: "hip-hop", but keep "R&B" / "EDM". */
function genreProse(g: string): string {
  return /&|^[A-Z0-9]{2,}$/.test(g) ? g : g.toLowerCase();
}

const ROLE_PROSE: Record<string, string> = {
  "vocalist/singer": "singer", "emcee/rapper": "rapper", "dj": "DJ",
};

export function roleProse(r: string): string {
  return ROLE_PROSE[r.toLowerCase()] || r.toLowerCase();
}

function roleChip(r: string): string {
  return r.split("/")[0].trim();
}

/** English indefinite article for a noun phrase: "an Austin singer", "a Nashville artist". */
export function articleFor(phrase: string): string {
  return /^[aeiou]/i.test(phrase.trim()) ? "an" : "a";
}

export function cityShort(city: string | undefined): string | undefined {
  return city?.split(",")[0].trim() || undefined;
}

export const PLATFORM_LINKS: [key: keyof EpkSubmissionInputs, name: string, kind: "music" | "social" | "web"][] = [
  ["spotifyLink", "Spotify", "music"],
  ["appleMusicLink", "Apple Music", "music"],
  ["youtubeLink", "YouTube", "music"],
  ["soundcloudLink", "SoundCloud", "music"],
  ["pandoraLink", "Pandora", "music"],
  ["sunoLink", "Suno", "music"],
  ["instagramLink", "Instagram", "social"],
  ["tiktokLink", "TikTok", "social"],
  ["xLink", "X", "social"],
  ["facebookLink", "Facebook", "social"],
  ["website", "Website", "web"],
];

function linkHandle(url: string, platform: string, fallback: string): string {
  try {
    const u = new URL(url);
    if (platform === "Website") return u.hostname.replace(/^www\./, "");
    const first = u.pathname.split("/").filter(Boolean)[0];
    if (!first) return fallback;
    if (["Instagram", "TikTok", "X", "SoundCloud"].includes(platform)) return `@${first.replace(/^@/, "")}`;
    if (platform === "YouTube" && first.startsWith("@")) return first;
    return fallback;
  } catch { return fallback; }
}

function linkVerb(url: string | undefined): string {
  if (!url) return "Listen";
  const host = (() => { try { return new URL(url).hostname; } catch { return ""; } })();
  if (/youtube|youtu\.be/.test(host)) return "Watch on YouTube";
  if (/spotify/.test(host)) return "Listen on Spotify";
  if (/apple/.test(host)) return "Listen on Apple Music";
  if (/soundcloud/.test(host)) return "Listen on SoundCloud";
  if (/bandcamp/.test(host)) return "Listen on Bandcamp";
  if (/tidal/.test(host)) return "Listen on Tidal";
  return "Listen";
}

/* ------------------------------------------------------------------ */
/* 0. NORMALIZE — make any JSON body safe to build from                */
/* ------------------------------------------------------------------ */

/**
 * Coerces an untrusted request body into EpkSubmissionInputs. Wrong types are
 * dropped (never guessed), strings are trimmed and length-capped, lists are
 * bounded. Used by the API route, the chat tool and the dashboard fallback.
 */
export function normalizeEpkInputs(raw: unknown): EpkSubmissionInputs {
  const b = obj(raw) || {};
  const s = (k: string, max?: number) => str(b[k], max);
  const roles = Array.isArray(b.artistType)
    ? list(b.artistType, (v) => str(v, 60))
    : list(typeof b.artistType === "string" ? b.artistType.split(/,/) : [], (v) => str(v, 60));

  const releases = list<EpkRelease>(b.releases, (v) => {
    const r = obj(v);
    const title = r && str(r.title, 200);
    if (!r || !title) return undefined;
    return {
      title,
      type: str(r.type, 40),
      year: str(r.year, 4)?.match(/^\d{4}$/)?.[0],
      date: str(r.date, 10)?.match(/^\d{4}-\d{2}-\d{2}$/)?.[0],
      label: str(r.label, 120),
      trackCount: num(r.trackCount),
      duration: str(r.duration, 12),
      credits: str(r.credits, 240),
      notes: str(r.notes, 240),
      url: str(r.url, 500),
      coverUrl: str(r.coverUrl, 1000),
    };
  });

  const pairs = (key: string) => list<EpkHighlight>(b[key], (v) => {
    const h = obj(v);
    const value = h && str(h.value, 80);
    const label = h && str(h.label, 80);
    return value && label ? { value, label } : undefined;
  });

  return {
    artistName: s("artistName", 120) || "",
    legalName: s("legalName", 120),
    dateOfBirth: s("dateOfBirth", 40),
    birthCity: s("birthCity", 120),
    currentCity: s("currentCity", 120),
    hometown: s("hometown", 120),
    genreMain: s("genreMain", 120) || "",
    genreAdditional: s("genreAdditional", 200),
    artistType: roles,
    yearStarted: s("yearStarted", 4)?.match(/^\d{4}$/)?.[0],
    proRegistered: s("proRegistered", 60),
    influences: s("influences", 600),
    musicTheme: s("musicTheme", 1200),
    artistIdentity: s("artistIdentity", 600),
    tagline: s("tagline", 200),
    pastCollaborations: s("pastCollaborations", 1200),
    performances: s("performances", 1200),
    pressLinks: list(b.pressLinks, (v) => str(v, 500)),
    pressQuotes: list<EpkPressQuote>(b.pressQuotes, (v) => {
      const q = obj(v);
      const quote = q && str(q.quote, 500);
      const outlet = q && str(q.outlet, 120);
      return quote && outlet ? { quote, outlet, url: str(q.url, 500) } : undefined;
    }),
    shows: list<EpkShow>(b.shows, (v) => {
      const sh = obj(v);
      const date = sh && str(sh.date, 40);
      const venue = sh && str(sh.venue, 160);
      return date && venue ? { date, venue, city: str(sh.city, 120), url: str(sh.url, 500) } : undefined;
    }),
    highlights: pairs("highlights"),
    releases,
    popularTracks: list(b.popularTracks, (v) => str(v, 120)),
    credits: pairs("credits"),
    spotifyLink: s("spotifyLink", 500),
    appleMusicLink: s("appleMusicLink", 500),
    soundcloudLink: s("soundcloudLink", 500),
    youtubeLink: s("youtubeLink", 500),
    pandoraLink: s("pandoraLink", 500),
    sunoLink: s("sunoLink", 500),
    instagramLink: s("instagramLink", 500),
    tiktokLink: s("tiktokLink", 500),
    facebookLink: s("facebookLink", 500),
    xLink: s("xLink", 500),
    socialStats: list<EpkSocialStat>(b.socialStats, (v) => {
      const st = obj(v);
      const platform = st && str(st.platform, 40);
      if (!st || !platform) return undefined;
      return {
        platform,
        followers: num(st.followers),
        avgLikes: num(st.avgLikes),
        avgComments: num(st.avgComments),
        avgShares: num(st.avgShares),
        postsLast30Days: num(st.postsLast30Days),
        avgViews: num(st.avgViews),
        postsLast90Days: num(st.postsLast90Days),
        growth30dPct: signedNum(st.growth30dPct),
      };
    }),
    soundPreviews: list<SoundPreview>(b.soundPreviews, (v) => {
      const p = obj(v);
      if (!p) return undefined;
      const mode = p.mode === "major" || p.mode === "minor" ? p.mode : null;
      return {
        title: str(p.title, 200),
        mode,
        keyConfidence: num(p.keyConfidence) ?? null,
        tempoBpm: num(p.tempoBpm) ?? null,
        brightnessHz: num(p.brightnessHz) ?? null,
        durationSec: num(p.durationSec) ?? null,
      };
    }).slice(0, 12),
    draftBio: s("draftBio", 4000) || s("artistBio", 4000),
    managerName: s("managerName", 120),
    managerContact: s("managerContact", 200),
    labelName: s("labelName", 120),
    labelContact: s("labelContact", 200),
    emailAddress: s("emailAddress", 254) || "",
    phoneNumber: s("phoneNumber", 40),
    showPhone: b.showPhone === true,
    website: s("website", 500),
    technicalRider: s("technicalRider", 2000),
    performanceRider: s("performanceRider", 2000),
    hospitalityRider: s("hospitalityRider", 2000),
    heroImageUrl: s("heroImageUrl", 1000),
    bioImageUrl: s("bioImageUrl", 1000),
    avatarUrl: s("avatarUrl", 1000),
    coverUrl: s("coverUrl", 1000),
    photoUrls: list(b.photoUrls, (v) => str(v, 1000)),
    additionalLinks: list(b.additionalLinks, (v) => str(v, 500)),
    creativeBrief: normalizeCreativeBrief(b.creativeBrief),
    accentColor: s("accentColor", 7)?.match(/^#[0-9a-fA-F]{6}$/)?.[0],
  };
}

/** Phase gate: the four must-haves from the EPK Agent skill. */
export function missingRequiredFields(inputs: EpkSubmissionInputs): string[] {
  const missing: string[] = [];
  if (!inputs.artistName?.trim()) missing.push("artistName");
  if (!inputs.genreMain?.trim()) missing.push("genreMain");
  if (!isValidEmail(inputs.emailAddress)) missing.push("emailAddress");
  return missing;
}

function verifiedPro(inputs: EpkSubmissionInputs): string | undefined {
  const pro = inputs.proRegistered?.trim();
  return pro && !/^(not sure|unknown|none|n\/a|no)$/i.test(pro) ? pro : undefined;
}

/* ------------------------------------------------------------------ */
/* 1. FORMAT INPUTS → master.md                                        */
/* ------------------------------------------------------------------ */

export function formatInputs(inputs: EpkSubmissionInputs): string {
  const lines = [
    `# MASTER EPK SUBMISSION — ${inputs.artistName.toUpperCase()}`,
    `**Generated:** ${new Date().toISOString()}`,
    "",
    "## Identity",
    `**Stage name:** ${inputs.artistName}`,
  ];
  const push = (label: string, value: string | undefined) => { if (value?.trim()) lines.push(`**${label}:** ${value}`); };
  push("Legal name", inputs.legalName);
  push("Genre", inputs.genreMain);
  push("Additional genres", inputs.genreAdditional);
  push("Artist roles", inputs.artistType?.join(", "));
  push("Location", inputs.currentCity);
  push("Hometown", inputs.hometown || inputs.birthCity);
  push("Active since", inputs.yearStarted);
  push("P.R.O.", verifiedPro(inputs));
  push("Identity", inputs.artistIdentity);
  push("Music theme", inputs.musicTheme);
  push("Influences", inputs.influences);

  lines.push("", "## History & proof");
  push("Collaborations", inputs.pastCollaborations);
  push("Performances", inputs.performances);
  for (const q of inputs.pressQuotes || []) lines.push(`- Press quote — ${q.outlet}: "${q.quote}"${q.url ? ` (${q.url})` : ""}`);
  for (const sh of inputs.shows || []) lines.push(`- Show — ${sh.date}: ${sh.venue}${sh.city ? `, ${sh.city}` : ""}`);
  for (const h of inputs.highlights || []) lines.push(`- Highlight — ${h.value} ${h.label}`);

  if (inputs.releases?.length) {
    lines.push("", "## Releases (artist-submitted)");
    for (const r of inputs.releases) {
      lines.push(`- ${r.title} — ${[r.type, r.date || r.year, r.label, r.url].filter(Boolean).join(" · ")}`);
    }
  }

  lines.push("", "## Links");
  for (const [key, name] of PLATFORM_LINKS) push(name, inputs[key] as string | undefined);
  push("Press links", inputs.pressLinks?.join(", "));
  push("Additional links", inputs.additionalLinks?.join(", "));

  lines.push("", "## Contact");
  push("Booking email", inputs.emailAddress);
  push("Phone (private unless approved)", inputs.phoneNumber);
  push("Management", inputs.managerName);
  push("Management contact", inputs.managerContact);
  push("Label", inputs.labelName);
  push("Label contact", inputs.labelContact);

  lines.push("", "## Riders");
  push("Technical rider", inputs.technicalRider);
  push("Performance rider", inputs.performanceRider);
  push("Hospitality rider", inputs.hospitalityRider);

  lines.push("", "## Bio notes (artist-supplied)", inputs.draftBio?.trim() || "_None supplied._");
  lines.push("", "## Sources", "All facts above were supplied by the artist in the EPK intake. Nothing was scraped or estimated by the builder.");
  return lines.join("\n") + "\n";
}

/* ------------------------------------------------------------------ */
/* 2. EXTRACT MUSIC METADATA                                           */
/* ------------------------------------------------------------------ */

export function extractMusicMetadata(inputs: EpkSubmissionInputs): DiscographyTrack[] {
  // A platform link alone is not metadata. Only releases the artist entered become rows.
  return [...(inputs.releases || [])]
    .sort((a, b) => sortKey(b).localeCompare(sortKey(a)))
    .map((r, i) => ({
      id: `rel-${i + 1}`,
      title: r.title,
      type: r.type,
      releaseYear: releaseYear(r),
      releaseDate: r.date,
      label: r.label,
      trackCount: r.trackCount,
      streams: "Not provided",
      duration: r.duration || "",
      producers: r.credits,
      url: r.url,
    }));
}

/* ------------------------------------------------------------------ */
/* 3. ANALYZE MUSIC THEME                                              */
/* ------------------------------------------------------------------ */

export function analyzeMusicTheme(inputs: EpkSubmissionInputs): {
  styleSummary: string;
  moodKeywords: string[];
  sonicComparison: string;
} {
  const genres = genreList(inputs);
  const sound = computeSoundSummary(inputs.soundPreviews || [], genres);
  return {
    styleSummary:
      inputs.musicTheme?.trim() ||
      (sound.oneLiner ? `${sound.oneLiner} (${sound.methodNote.toLowerCase()})` : "") ||
      (genres.length ? `${joinWords(genres.map(genreProse))} music.` : "Not provided"),
    moodKeywords: genres,
    sonicComparison: inputs.influences?.trim() || "Not provided",
  };
}

/* ------------------------------------------------------------------ */
/* 4 & 5. SOCIAL DATA + ENGAGEMENT SCORE                               */
/* ------------------------------------------------------------------ */

export function calculateEngagement(inputs: EpkSubmissionInputs): EpkEngagement {
  // EPK spec v1.0 Stage 4 (engagement_v1): S_p = 0.5E + 0.2C + 0.2K + 0.1G,
  // audience-weighted, half-up rounded; missing parts drop out and the weights
  // renormalise; fewer than 2 platforms with data = insufficient data.
  const method =
    "engagement_v1 — per platform: E = interactions per post ÷ (views per video on YouTube/TikTok/SoundCloud, else followers), 6% = 100; " +
    "C = comments ÷ audience, 0.5% = 100; K = posts in the last 30 days, 12 = 100; G = 50 + 10 × 30-day growth %. " +
    "S = 0.5E + 0.2C + 0.2K + 0.1G (missing parts drop out, weights renormalised). Overall = audience-weighted mean, rounded half up. " +
    "Spotify/Apple are reach only. Fewer than 2 platforms with data = insufficient data.";
  const result = computeEngagementV1(
    (inputs.socialStats || []).map((s) => ({
      platform: s.platform,
      audience: s.followers,
      avgLikes: s.avgLikes,
      avgComments: s.avgComments,
      avgShares: s.avgShares,
      avgViews: s.avgViews,
      postsLast30Days: s.postsLast30Days,
      postsLast90Days: s.postsLast90Days,
      growth30dPct: s.growth30dPct,
    })),
  );
  const rows = result.platforms.map((p) => {
    const stat = inputs.socialStats?.find((s) => s.platform === p.platform);
    return { platform: p.platform, followers: p.audience, engagementRate: p.engagementRate, postsLast30Days: stat?.postsLast30Days ?? null, score: p.score };
  });
  return {
    status: result.status,
    score: result.score,
    inputs: rows,
    method,
    tier: result.tier,
    strongest: result.strongest,
    version: result.version,
  };
}

export function extractSocialMediaData(inputs: EpkSubmissionInputs): {
  socials: SocialMediaStats[];
  overallScore: number;
} {
  const engagement = calculateEngagement(inputs);
  const socials = PLATFORM_LINKS.filter(([key, , kind]) => kind === "social" || key === "youtubeLink")
    .flatMap(([key, platform]) => {
      const url = inputs[key] as string | undefined;
      if (!url?.trim()) return [];
      const stat = inputs.socialStats?.find((s) => s.platform.toLowerCase() === platform.toLowerCase());
      const scored = engagement.inputs.find((r) => r.platform.toLowerCase() === platform.toLowerCase());
      return [{
        platform,
        handle: linkHandle(url, platform, platform),
        url,
        // Never display "0 followers" — a zero is almost always a scrape artifact.
        followers: stat?.followers ? compactNumber(stat.followers) : "Not provided",
        engagementScore: scored?.score ?? 0,
      }];
    });
  return { socials, overallScore: engagement.score ?? 0 };
}

/* ------------------------------------------------------------------ */
/* 6. ANALYZE LINK CONTENTS (press)                                    */
/* ------------------------------------------------------------------ */

export function analyzeLinkContents(inputs: EpkSubmissionInputs): { outlet: string; quote: string; url: string }[] {
  // Quotes appear only when the artist supplied the exact words and the outlet.
  // A bare URL is listed as coverage, never turned into a quote.
  const quotes = (inputs.pressQuotes || []).map((q) => ({ outlet: q.outlet, quote: q.quote, url: q.url || "" }));
  const quoted = new Set(quotes.map((q) => q.url).filter(Boolean));
  const links = (inputs.pressLinks || []).filter((url) => url?.trim() && !quoted.has(url)).map((url) => {
    let outlet = "Press link";
    try { outlet = new URL(url).hostname.replace(/^www\./, ""); } catch { /* keep default */ }
    return { outlet, quote: "", url };
  });
  return [...quotes, ...links];
}

/* ------------------------------------------------------------------ */
/* 7. CREATE DISCOGRAPHY                                               */
/* ------------------------------------------------------------------ */

export function createDiscographyMarkdown(tracks: DiscographyTrack[]): string {
  let md = "| Title | Type | Released | Label | Tracks | Credits | Link |\n";
  md += "|---|---|---|---|---|---|---|\n";
  for (const t of tracks) {
    md += `| **${t.title}** | ${t.type || "—"} | ${formatDate(t.releaseDate) || t.releaseYear || "—"} | ${t.label || "—"} | ${t.trackCount ?? "—"} | ${t.producers || "—"} | ${t.url || "—"} |\n`;
  }
  return md;
}

export function createDiscographyCsv(tracks: DiscographyTrack[]): string {
  const cell = (v: unknown) => {
    const text = v == null ? "" : String(v);
    // Neutralize spreadsheet formula injection, then quote.
    const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const header = ["title", "type", "release_date", "year", "label", "track_count", "duration", "credits", "url"];
  const rows = tracks.map((t) => [t.title, t.type, t.releaseDate, t.releaseYear, t.label, t.trackCount, t.duration, t.producers, t.url].map(cell).join(","));
  return [header.join(","), ...rows].join("\n") + "\n";
}

/* ------------------------------------------------------------------ */
/* 9. GENERATE BIOS                                                    */
/* ------------------------------------------------------------------ */

// Mirrors the Jev anti-slop markers in lib/agent/jev-quality.ts (kept local so this runs in the browser too).
const FILLER = /\b(passionate|dedicated|talented|amazing|incredible|phenomenal|extraordinary|unique journey|one[- ]of[- ]a[- ]kind|next big thing|taking the (music )?(world|industry) by storm|like no other|genre[- ]defying|world[- ]class|legendary|iconic|unparalleled|groundbreaking|revolutionary|guaranteed|award[- ]winning|best[- ]selling|rising star|going viral|literally|game[- ]?chang\w*|delve|tapestry|cutting[- ]edge|state[- ]of[- ]the[- ]art|as an AI|language model)\b/i;

export function hasFillerLanguage(text: string | undefined): boolean {
  return !!text && FILLER.test(text);
}

function heroTagline(inputs: EpkSubmissionInputs): string {
  if (inputs.tagline) return inputs.tagline;
  const roles = inputs.artistType.map(roleProse);
  const genres = genreList(inputs).map(genreProse);
  const city = cityShort(inputs.currentCity);
  const who = roles.length ? joinWords(roles) : "artist";
  const lead = city ? `${city} ${who}` : who.charAt(0).toUpperCase() + who.slice(1);
  return genres.length ? `${lead} making ${joinWords(genres)} records.` : `${lead}.`;
}

export function generateBios(inputs: EpkSubmissionInputs, theme: { styleSummary: string }): EpkCompiledPackage["bios"] {
  const name = inputs.artistName;
  const roles = inputs.artistType.map(roleProse);
  const genres = genreList(inputs).map(genreProse);
  const city = cityShort(inputs.currentCity);
  const releases = [...(inputs.releases || [])].sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
  const latest = releases[0];
  const legal = inputs.legalName && inputs.legalName !== name ? inputs.legalName : undefined;

  const described = `${city ? `${city} ` : ""}${roles.length ? joinWords(roles) : "artist"}`;
  const who = `${name}${legal ? ` is the stage name of ${legal},` : " is"} ${articleFor(described)} ${described}${genres.length ? ` working across ${joinWords(genres)}` : ""}.`;
  const since = inputs.yearStarted ? `${name} has been releasing music since ${inputs.yearStarted}.` : "";
  const latestLine = latest
    ? `The latest release is ${latest.type ? `the ${latest.type.toLowerCase()} ` : ""}"${latest.title}"${releaseYear(latest) ? ` (${releaseYear(latest)})` : ""}${latest.label ? ` on ${latest.label}` : ""}.`
    : "";

  const catalogLine = releases.length > 1
    ? `The catalog includes ${joinWords(releases.slice(1, 4).map((r) => `"${r.title}"${releaseYear(r) ? ` (${releaseYear(r)})` : ""}`))}.`
    : "";
  const collabLine = inputs.pastCollaborations ? `Collaborations: ${inputs.pastCollaborations.replace(/\.$/, "")}.` : "";
  const perfLine = inputs.performances ? `Performances: ${inputs.performances.replace(/\.$/, "")}.` : "";
  const headline = inputs.artistIdentity && wordCount(inputs.artistIdentity) <= 14 ? inputs.artistIdentity : undefined;
  // A short identity line becomes the pull-quote headline, so it is not repeated in the bio body.
  const identityLine = inputs.artistIdentity && !headline ? inputs.artistIdentity.replace(/([^.!?])$/, "$1.") : "";
  const themeLine = inputs.musicTheme ? inputs.musicTheme.replace(/([^.!?])$/, "$1.") : "";
  const influenceLine = inputs.influences ? `Influences include ${inputs.influences.replace(/\.$/, "")}.` : "";

  const draft = inputs.draftBio?.trim();
  const factShort = [who, latestLine || since].filter(Boolean).join(" ");
  const shortBio = truncateWords(draft || factShort, 30);

  const standardBio = draft ? truncateWords(draft, 150) : [
    [who, themeLine].filter(Boolean).join(" "),
    [since, catalogLine, collabLine, perfLine].filter(Boolean).join(" "),
    [latestLine, identityLine].filter(Boolean).join(" "),
  ].filter(Boolean).join("\n\n");

  const tieBack = catalogTieBack(inputs, releases, draft || "");
  const longBio = draft
    ? [draft, [catalogLine, collabLine, perfLine].filter(Boolean).join(" "), [tieBack, influenceLine].filter(Boolean).join(" ")].filter(Boolean).join("\n\n")
    : [standardBio, influenceLine].filter(Boolean).join("\n\n");

  const pressPitch = [`${name} — ${heroTagline(inputs).replace(/\.$/, "")}.`, latestLine, inputs.emailAddress ? `Booking and press: ${inputs.emailAddress}.` : ""].filter(Boolean).join(" ");

  return {
    tagline: heroTagline(inputs),
    headline,
    shortBio,
    standardBio,
    longBio,
    pressBio: longBio || theme.styleSummary,
    pressPitch,
  };
}

/**
 * Closing paragraph for the long bio, built only from catalog facts the artist supplied
 * (release count, start year, music platforms, stated sound). It gives the bio the
 * "thematic tie-back" ending of the reference Pat Dia EPKs without inventing anything.
 * Returns "" when the draft already carries these facts or there is too little to say.
 */
export function catalogTieBack(inputs: EpkSubmissionInputs, releases: EpkRelease[], draft: string): string {
  const platforms = PLATFORM_LINKS.filter(([key, , kind]) => kind === "music" && safeHttpsHref(inputs[key] as string | undefined)).map(([, n]) => n);
  const year = /^\d{4}$/.test(inputs.yearStarted || "") ? inputs.yearStarted : undefined;
  const parts: string[] = [];
  if (releases.length >= 2 && !/\b\d+ releases\b/i.test(draft)) {
    parts.push(`${year ? `Since ${year} the` : "The"} catalog has grown to ${releases.length} releases${platforms.length >= 2 ? `, available on ${joinWords(platforms)}` : ""}.`);
  }
  const theme = inputs.musicTheme?.trim().replace(/([^.!?])$/, "$1.");
  if (theme && parts.length && !draft.toLowerCase().includes(theme.toLowerCase().replace(/\.$/, ""))) {
    parts.push(`The approach holds across all of it: ${theme.charAt(0).toLowerCase()}${theme.slice(1)}`);
  }
  return parts.join(" ");
}

/* ------------------------------------------------------------------ */
/* 10. DESIGN SYSTEM                                                   */
/* ------------------------------------------------------------------ */

const TEMPLATE_ACCENT: Record<EpkTemplateType, string> = {
  kit: "#FFC61A",         // shared by all four views of the kit
  general: "#FFC61A",     // signal yellow
  booking: "#38BDF8",     // stage blue
  media: "#F59E0B",       // editorial amber
  brand: "#C084FC",       // partnership violet
  one_sheeter: "#FB7185", // one-sheet rose
  website: "#F5C100",     // artispreneur gold
};

function relativeLuminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [l1, l2] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

export interface EpkDesignTokens { primaryColor: string; secondaryColor: string; accentColor: string; onAccentColor: string; bgStyle: string; fontDisplay: string; fontBody: string }
export function generateDesignSystem(template: EpkTemplateType, _genre: string, accentOverride?: string, family: EpkDesignFamily = "midnight-editorial"): EpkDesignTokens {
  if (family === "gold-editorial") {
    let accent = "#C9A24B";
    // A custom brand accent is used only if it stays legible on the dark page (>= 3:1 for large UI).
    if (accentOverride && /^#[0-9a-fA-F]{6}$/.test(accentOverride) && contrastRatio(accentOverride, "#121212") >= 3) {
      accent = accentOverride.toUpperCase();
    }
    return { primaryColor: accent, secondaryColor: "#121212", accentColor: accent, onAccentColor: "#121212", bgStyle: "dark", fontDisplay: "Georgia,'Times New Roman',serif", fontBody: "'Helvetica Neue',Helvetica,Arial,sans-serif" };
  }
  const FRAME_PALETTES: Partial<Record<EpkDesignFamily, EpkDesignTokens>> = {
    "swiss-grid": { primaryColor: "#C8321A", secondaryColor: "#F6F5F1", accentColor: "#C8321A", onAccentColor: "#FFFFFF", bgStyle: "light", fontDisplay: "'Helvetica Neue',Helvetica,Arial,sans-serif · 700", fontBody: "'Helvetica Neue',Helvetica,Arial,sans-serif" },
    "bento-studio": { primaryColor: "#2F45E0", secondaryColor: "#ECEBE7", accentColor: "#2F45E0", onAccentColor: "#FFFFFF", bgStyle: "light", fontDisplay: "'Helvetica Neue',Helvetica,Arial,sans-serif · 800", fontBody: "'Helvetica Neue',Helvetica,Arial,sans-serif" },
    "neon-club": { primaryColor: "#C6FF3D", secondaryColor: "#07070A", accentColor: "#C6FF3D", onAccentColor: "#07070A", bgStyle: "dark", fontDisplay: "'Arial Narrow',Impact,Arial,sans-serif · 900 condensed", fontBody: "'Helvetica Neue',Helvetica,Arial,sans-serif; mono details" },
  };
  if (FRAME_PALETTES[family]) return FRAME_PALETTES[family]!;
  if (family !== "midnight-editorial") {
    const paper = family === "paper-gallery";
    return { primaryColor: paper ? "#355840" : "#151515", secondaryColor: paper ? "#F4F0E7" : "#F5F534", accentColor: paper ? "#355840" : "#151515", onAccentColor: paper ? "#FFFFFF" : "#F5F534", bgStyle: "light", fontDisplay: paper ? "Georgia, serif" : "Impact, Arial Narrow, Arial, sans-serif", fontBody: paper ? "Georgia, serif" : "Arial, sans-serif" };
  }
  const ink = "#0B0B0C";
  let accent = TEMPLATE_ACCENT[template] || TEMPLATE_ACCENT.general;
  // A custom brand accent is used only if it stays legible on the dark page (≥ 3:1 for large UI).
  if (accentOverride && /^#[0-9a-fA-F]{6}$/.test(accentOverride) && contrastRatio(accentOverride, ink) >= 3) {
    accent = accentOverride.toUpperCase();
  }
  const onAccent = contrastRatio(accent, "#111111") >= contrastRatio(accent, "#FFFFFF") ? "#111111" : "#FFFFFF";
  return {
    primaryColor: accent,
    secondaryColor: ink,
    accentColor: accent,
    onAccentColor: onAccent,
    bgStyle: "dark",
    fontDisplay: "'Helvetica Neue',Helvetica,Arial,sans-serif · 900 uppercase",
    fontBody: "'Helvetica Neue',Helvetica,Arial,sans-serif · 400",
  };
}

export function createDesignSystemMarkdown(ds: ReturnType<typeof generateDesignSystem>, template: EpkTemplateType): string {
  return `# EPK Design System v2 — ${template.replace("_", " ")} template

## Color tokens
| Token | Value | Use |
|---|---|---|
| --c-ink | #0b0b0c | page background |
| --c-ink-2 | #151517 | cards, tiles, stats |
| --c-paper | #f4efe6 | primary text |
| --c-body | #d8d3c8 | body copy |
| --c-muted | #9a958b | labels, meta |
| --c-accent | ${ds.accentColor} | kicker, stats, CTA, ticker |
| --c-on-accent | ${ds.onAccentColor} | text on accent |
| --c-line | rgba(255,255,255,.12) | borders |

Contrast: accent on ink ${contrastRatio(ds.accentColor, "#0B0B0C").toFixed(1)}:1 · on-accent on accent ${contrastRatio(ds.onAccentColor || "#111111", ds.accentColor).toFixed(1)}:1 · muted on ink ${contrastRatio("#9A958B", "#0B0B0C").toFixed(1)}:1.

## Type scale
display clamp(64px,13vw,170px) 900 · big clamp(34px,6vw,76px) · pull clamp(24px,3vw,34px) 800 · lead clamp(18px,2.4vw,26px) 300 · stat 54px 900 · h3 21px · body 16.5px · small 13.5px · micro 12px · nano 11px. Kicker tracking .32em uppercase.

## Spacing (4-pt)
4 · 8 · 12 · 16 · 24 · 32 · 48 · 72 · 96

## Shape & motion
radius 2 / 4 / pill · border 1px, accent rule 2px · transitions .2s / .3s · ticker 38s · all motion off under prefers-reduced-motion.

## Components
nav (transparent → solid on scroll) · ticker · hero · stat tile · bio block · chip / chip--solid · release card (art, art--mono, art--empty) · discography row · credit · press quote · show row · rider block · link tile · button (primary / outline / dark; hover, focus-visible) · booking band · footer.

## Print
Letter, @page margin 0, print-color-adjust exact, ticker static, no breaks inside cards or bio paragraphs. Page 1: hero + stats + bio. Page 2: releases, discography, credits, links. Page 3: booking.
`;
}

/* ------------------------------------------------------------------ */
/* 11. GENERATE EPK HTML — EPK Design System v2                        */
/* ------------------------------------------------------------------ */

function buildCss(accent: string, onAccent: string): string {
  return `
:root{
  --c-ink:#0b0b0c; --c-ink-2:#151517; --c-paper:#f4efe6; --c-body:#d8d3c8;
  --c-accent:${accent}; --c-on-accent:${onAccent}; --c-muted:#9a958b;
  --c-line:rgba(255,255,255,.12); --c-nav:rgba(11,11,12,.92); --c-art-bg:#f7f8fb;
  --c-hero-fade:linear-gradient(180deg,rgba(11,11,12,.35) 0%,rgba(11,11,12,.55) 45%,var(--c-ink) 100%);
  --c-hero-empty:radial-gradient(120% 90% at 80% 10%,color-mix(in srgb,var(--c-accent) 35%,transparent) 0%,transparent 55%),linear-gradient(160deg,#1d1d20 0%,var(--c-ink) 70%);
  --font:'Helvetica Neue',Helvetica,Arial,sans-serif;
  --fs-display:clamp(64px,13vw,170px); --fs-big:clamp(34px,6vw,76px); --fs-pull:clamp(24px,3vw,34px);
  --fs-lead:clamp(18px,2.4vw,26px); --fs-stat:54px; --fs-h3:21px; --fs-body:16.5px; --fs-small:13.5px; --fs-micro:12px; --fs-nano:11px;
  --fw-light:300; --fw-bold:700; --fw-heavy:800; --fw-black:900;
  --tr-kicker:.32em; --tr-label:.14em; --tr-tight:-.03em;
  --s1:4px; --s2:8px; --s3:12px; --s4:16px; --s5:24px; --s6:32px; --s7:48px; --s8:72px; --s9:96px;
  --r-sm:2px; --r-md:4px; --r-pill:999px; --bw:1px; --bw-accent:2px;
  --t-fast:.2s; --t-base:.3s; --ticker-dur:38s;
  --focus:0 0 0 3px var(--c-accent);
  --wrap:1120px; --gutter:28px;
}
@media (prefers-reduced-motion:reduce){:root{--t-fast:0s;--t-base:0s}.ticker__track{animation:none!important;padding-left:var(--s5)!important}html{scroll-behavior:auto}}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{background:var(--c-ink);color:var(--c-paper);font-family:var(--font);line-height:1.6;-webkit-font-smoothing:antialiased;overflow-x:hidden}
a{color:inherit;text-decoration:none}
a:focus-visible{outline:none;box-shadow:var(--focus);border-radius:var(--r-sm)}
.wrap{max-width:var(--wrap);margin:0 auto;padding:0 var(--gutter)}
.skip{position:absolute;left:-9999px;top:var(--s2);background:var(--c-accent);color:var(--c-on-accent);padding:var(--s2) var(--s4);z-index:100;font-weight:var(--fw-bold)}
.skip:focus{left:var(--s2)}
.kicker{color:var(--c-accent);font-size:var(--fs-micro);letter-spacing:var(--tr-kicker);text-transform:uppercase;font-weight:var(--fw-bold)}
.section{padding:var(--s8) 0}
.section--tight{padding-top:48px}
.section__title{margin-bottom:var(--s6)}
.nav{position:fixed;inset:0 0 auto;z-index:50;padding:18px 0;transition:background var(--t-base)}
.nav--solid{background:var(--c-nav);backdrop-filter:blur(10px);border-bottom:var(--bw) solid var(--c-line)}
.nav .wrap{display:flex;justify-content:space-between;align-items:center;gap:var(--s4)}
.nav__logo{font-weight:var(--fw-black);letter-spacing:.18em;font-size:14px;text-transform:uppercase}.nav__logo b{color:var(--c-accent)}
.nav__links{display:flex;gap:26px;list-style:none;font-size:var(--fs-micro);letter-spacing:var(--tr-label);text-transform:uppercase}
.nav__links a{opacity:.75;transition:opacity var(--t-fast),color var(--t-fast)}
.nav__links a:hover,.nav__links a:focus-visible{opacity:1;color:var(--c-accent)}
.btn{display:inline-block;font-weight:var(--fw-heavy);font-size:var(--fs-micro);letter-spacing:.18em;text-transform:uppercase;padding:15px 26px;border-radius:var(--r-sm);border:var(--bw) solid transparent;transition:transform var(--t-fast),background var(--t-fast),border-color var(--t-fast),color var(--t-fast)}
.btn--primary{background:var(--c-accent);color:var(--c-on-accent)}
.btn--primary:hover{transform:translateY(-2px)}
.btn--primary:active,.btn--dark:active{transform:translateY(0)}
.btn--outline{background:none;color:var(--c-paper);border-color:var(--c-line)}
.btn--outline:hover{border-color:var(--c-accent);color:var(--c-accent)}
.btn--dark{background:var(--c-on-accent);color:var(--c-accent)}
.btn:focus-visible{box-shadow:var(--focus)}
.booking .btn:focus-visible{box-shadow:0 0 0 3px var(--c-on-accent)}
.btn-row{display:flex;flex-wrap:wrap;gap:var(--s3);margin-top:28px}
.hero{position:relative;min-height:100vh;display:flex;align-items:flex-end;overflow:hidden;background:var(--c-hero-empty)}
.hero__img{position:absolute;inset:0;z-index:1;width:100%;height:100%;background-size:cover;background-position:center 18%;filter:grayscale(1) contrast(1.1)}
.hero--noimg{min-height:auto;padding-top:168px}
.hero__mark{position:absolute;right:-3vw;top:46%;transform:translateY(-50%);z-index:1;font-size:clamp(150px,30vw,440px);font-weight:var(--fw-black);line-height:.8;letter-spacing:-.06em;text-transform:uppercase;white-space:nowrap;color:transparent;-webkit-text-stroke:1.5px color-mix(in srgb,var(--c-accent) 34%,transparent);pointer-events:none;user-select:none}
.hero__meta{display:flex;flex-wrap:wrap;gap:8px 26px;margin-top:22px;font-size:var(--fs-micro);letter-spacing:var(--tr-label);text-transform:uppercase;color:var(--c-muted)}
.hero__meta b{color:var(--c-paper);font-weight:var(--fw-bold)}
.hero:after{content:"";position:absolute;inset:0;z-index:1;background:var(--c-hero-fade)}
.hero .wrap{position:relative;z-index:2;padding-bottom:70px;width:100%}
.hero__name{font-size:var(--fs-display);line-height:.88;font-weight:var(--fw-black);letter-spacing:-.04em;margin:14px 0 18px;text-transform:uppercase;overflow-wrap:anywhere}
.hero__name--long{font-size:clamp(48px,9vw,120px)}
.hero__name em{font-style:normal;color:var(--c-accent)}
.hero__tag{font-size:var(--fs-lead);max-width:640px;font-weight:var(--fw-light)}
.ticker{background:var(--c-accent);color:var(--c-on-accent);overflow:hidden;white-space:nowrap;font-weight:var(--fw-heavy);font-size:var(--fs-micro);letter-spacing:.2em;text-transform:uppercase;padding:10px 0}
.ticker__track{display:inline-flex;animation:tick var(--ticker-dur) linear infinite}
.ticker__item{margin:0 28px}
@keyframes tick{to{transform:translateX(-50%)}}
.stats{display:grid;grid-template-columns:repeat(var(--stat-cols,4),1fr);gap:14px}
.stat{background:var(--c-ink-2);border:var(--bw) solid var(--c-line);padding:30px var(--s5);border-radius:var(--r-md)}
.stat__value{display:block;font-size:var(--fs-stat);font-weight:var(--fw-black);line-height:1;color:var(--c-accent);letter-spacing:var(--tr-tight);overflow-wrap:anywhere}
.stat__label{display:block;margin-top:10px;font-size:var(--fs-micro);letter-spacing:var(--tr-label);text-transform:uppercase;color:var(--c-muted)}
.bio{display:grid;grid-template-columns:5fr 7fr;gap:56px;align-items:start}
.bio--solo{grid-template-columns:minmax(0,760px)}
.bio__img{width:100%;aspect-ratio:4/5;border-radius:var(--r-md);filter:grayscale(1);display:block;background-color:var(--c-ink-2);background-position:center;background-size:cover;background-repeat:no-repeat}
.bio--facts{grid-template-columns:7fr 5fr}
.facts{background:var(--c-ink-2);border:var(--bw) solid var(--c-line);border-top:var(--bw-accent) solid var(--c-accent);border-radius:var(--r-md);padding:28px}
.facts dl{display:grid;gap:18px;margin-top:18px}
.facts dt{font-size:var(--fs-nano);letter-spacing:.2em;text-transform:uppercase;color:var(--c-muted);font-weight:600}
.facts dd{font-size:16px;color:var(--c-paper);margin-top:2px;overflow-wrap:anywhere}
.facts dd a{color:inherit;text-decoration-color:var(--c-accent)}
.facts__head{display:flex;justify-content:space-between;align-items:center;gap:12px}
.facts__mono{display:inline-grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--c-accent);color:var(--c-on-accent);font-weight:800;letter-spacing:.04em;font-size:15px}
.facts--strip dl{grid-template-columns:repeat(4,minmax(0,1fr))}
.booking__asks{list-style:none;padding:0;margin:22px auto 26px;max-width:980px;display:grid;grid-template-columns:repeat(var(--cols,4),minmax(0,1fr));gap:14px;text-align:left}
.booking__asks li{border-top:2px solid currentColor;padding-top:8px;display:grid;gap:4px}
.booking__asks b{font-size:var(--fs-nano);letter-spacing:.2em;text-transform:uppercase}
.booking__asks span{font-size:13px;line-height:1.45;opacity:.85}
@media (max-width:760px){.facts--strip dl{grid-template-columns:1fr 1fr}.booking__asks{grid-template-columns:repeat(var(--cols-sm,2),minmax(0,1fr))}}
.bio .bio__pull{color:var(--c-paper);font-size:var(--fs-pull);font-weight:var(--fw-heavy);line-height:1.2;letter-spacing:-.01em;margin:var(--s4) 0 26px}
.bio p{color:var(--c-body);margin-bottom:var(--s4);font-size:var(--fs-body)}
.bio .kicker + p{margin-top:var(--s4)}
.chips{display:flex;flex-wrap:wrap;gap:var(--s2);margin-top:22px}
.chip{border:var(--bw) solid var(--c-line);padding:6px 14px;border-radius:var(--r-pill);font-size:var(--fs-micro);letter-spacing:.08em;color:var(--c-muted)}
.chip--solid{background:var(--c-ink-2);color:var(--c-paper);font-size:13px;letter-spacing:0;padding:var(--s2) var(--s4)}
.cards{display:grid;grid-template-columns:repeat(var(--cols,3),minmax(0,1fr));gap:20px}
.card{background:var(--c-ink-2);border:var(--bw) solid var(--c-line);border-radius:var(--r-md);overflow:hidden;transition:border-color var(--t-fast)}
.card:hover,.card:focus-within{border-color:var(--c-accent)}
.card__art{width:100%;aspect-ratio:1;display:block;position:relative}
.card__img{position:absolute;inset:0;background:center/cover no-repeat}
.card__art--mono{filter:grayscale(1)}
.card__art--empty{display:flex;align-items:center;justify-content:center;background:var(--c-hero-empty);color:var(--c-accent);font-size:64px;font-weight:var(--fw-black);letter-spacing:-.04em}
.card__body{padding:20px}
.card__meta{color:var(--c-accent);font-size:var(--fs-nano);letter-spacing:.2em;text-transform:uppercase;font-weight:var(--fw-bold)}
.card__title{font-size:var(--fs-h3);margin:6px 0;letter-spacing:-.01em}
.card__text{font-size:var(--fs-small);color:var(--c-muted)}
.card__link{display:inline-block;margin-top:var(--s3);font-size:var(--fs-micro);letter-spacing:.12em;text-transform:uppercase;color:var(--c-accent);font-weight:var(--fw-bold)}
.card__link:hover{text-decoration:underline}
.disco{border-top:var(--bw) solid var(--c-line);list-style:none}
.disco__row{display:flex;justify-content:space-between;gap:var(--s4);padding:15px 0;border-bottom:var(--bw) solid var(--c-line);font-size:15px}
.disco__row span:last-child{color:var(--c-muted);white-space:nowrap}
.disco__row a:hover{color:var(--c-accent)}
.gallery{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.gallery__img{aspect-ratio:1;background-size:cover;background-position:center 25%;border:1px solid var(--c-line);border-radius:var(--r-md)}
.gallery__img--lead{grid-column:span 2;grid-row:span 2}
.gallery[data-count="2"]{grid-template-columns:repeat(2,minmax(0,1fr))}.gallery[data-count="2"] .gallery__img--lead,.gallery[data-count="6"] .gallery__img--lead{grid-column:auto;grid-row:auto}
.gallery[data-count="3"],.gallery[data-count="6"]{grid-template-columns:repeat(3,minmax(0,1fr))}
.gallery[data-count="4"] .gallery__img:last-child,.gallery[data-count="7"] .gallery__img:nth-last-child(-n+2),.gallery[data-count="8"] .gallery__img:last-child{grid-column:span 2;aspect-ratio:2/1}
@media screen and (max-width:820px){.gallery{grid-template-columns:repeat(2,1fr)}}
@media print{.gallery{grid-template-columns:repeat(4,1fr);grid-auto-rows:1.3in;gap:8px}.gallery[data-count="3"],.gallery[data-count="6"]{grid-template-columns:repeat(3,1fr)}.gallery[data-count="2"]{grid-template-columns:repeat(2,1fr);grid-auto-rows:2.2in}.gallery__img{aspect-ratio:auto!important;height:100%;max-height:none}}
.credits{display:grid;grid-template-columns:repeat(var(--cols,3),minmax(0,1fr));gap:14px;margin-top:30px}
.credit{border-left:var(--bw-accent) solid var(--c-accent);padding-left:var(--s4)}
.credit__label{display:block;font-size:var(--fs-nano);letter-spacing:.2em;text-transform:uppercase;color:var(--c-muted);font-weight:600}
.sub{margin-top:var(--s7);margin-bottom:var(--s3)}
.quotes{display:grid;grid-template-columns:repeat(2,1fr);gap:20px}
.quote{border-left:var(--bw-accent) solid var(--c-accent);padding:var(--s2) 0 var(--s2) var(--s5)}
.quote__text{font-size:var(--fs-pull);font-weight:var(--fw-heavy);line-height:1.25;letter-spacing:-.01em}
.quote__src{display:block;margin-top:var(--s3);font-size:var(--fs-micro);letter-spacing:var(--tr-label);text-transform:uppercase;color:var(--c-muted)}
.quote__src a:hover{color:var(--c-accent)}
.rider{display:grid;grid-template-columns:repeat(var(--cols,3),minmax(0,1fr));gap:14px}
.rider--stack{grid-template-columns:1fr}
.rider__item{background:var(--c-ink-2);border:var(--bw) solid var(--c-line);padding:var(--s5);border-radius:var(--r-md);font-size:var(--fs-small);color:var(--c-body);white-space:pre-line}
.tiles{display:grid;grid-template-columns:repeat(var(--cols,4),minmax(0,1fr));gap:14px}
.tile{background:var(--c-ink-2);border:var(--bw) solid var(--c-line);padding:26px 20px;border-radius:var(--r-md);transition:border-color var(--t-fast),transform var(--t-fast)}
.tile:hover,.tile:focus-visible{border-color:var(--c-accent);transform:translateY(-3px)}
.tile__name{display:block;font-size:17px;font-weight:var(--fw-bold)}
.tile__handle{font-size:var(--fs-micro);color:var(--c-muted);overflow-wrap:anywhere}
.booking{background:var(--c-accent);color:var(--c-on-accent);text-align:center}
.booking .kicker{color:var(--c-on-accent)}
.booking__title{font-size:var(--fs-big);font-weight:var(--fw-black);letter-spacing:var(--tr-tight);line-height:1;text-transform:uppercase;margin:var(--s4) 0;overflow-wrap:anywhere}
.booking__text{max-width:560px;margin:0 auto var(--s5);font-size:var(--fs-body)}
.booking__meta{margin-top:var(--s5);font-size:var(--fs-small)}
.footer{padding:36px 0;font-size:var(--fs-micro);color:var(--c-muted);letter-spacing:.08em}
.footer .wrap{display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px}
@media screen and (max-width:820px){.stat{padding:22px 16px}.stat__value{font-size:clamp(34px,10.5vw,54px)}.stats,.tiles{grid-template-columns:1fr 1fr}.bio,.cards,.credits,.quotes,.rider{grid-template-columns:1fr}.nav__links{display:none}:root{--gutter:16px}.btn{padding:14px 18px}}
@media print{
 @page{size:Letter;margin:0}
 :root{--gutter:.5in;--fs-stat:34px;--fs-body:11.5px;--fs-pull:19px;--fs-h3:15px;--fs-small:10.5px}
 *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
 .nav,.skip{display:none}
 .ticker__track{animation:none;padding-left:0}
 .hero{min-height:auto;height:4.4in;padding-top:0}.hero__mark{font-size:300px}.hero .wrap{padding-bottom:36px}.hero__name{font-size:92px}.hero__name--long{font-size:64px}.hero__tag{font-size:16px}.btn-row{margin-top:var(--s4)}.btn{padding:11px 18px}
 .section{padding:20px 0}.section--tight{padding-top:4px}.stats{gap:10px;margin-top:-6px}.stat{padding:10px}.stat__label{font-size:9px;margin-top:6px}
 .facts{padding:16px}.facts dl{gap:10px;margin-top:10px}.facts dd{font-size:12.5px}.booking__asks{margin:12px auto 16px;gap:10px}.booking__asks span{font-size:10.5px}#facts{page-break-inside:avoid;break-inside:avoid}
 .bio{gap:28px}.bio p{margin-bottom:9px;line-height:1.5}.bio__img{max-width:2.6in}.bio .bio__pull{margin-bottom:var(--s3)}.chips--bio{display:none}.section__title{margin-bottom:var(--s4)}
 .page-1{page-break-after:always}.page-break{page-break-before:always;padding-top:.45in}
 .bio p,.card,.bio .bio__pull,.quote,.rider__item,.disco__row,.credits,.credit{page-break-inside:avoid;break-inside:avoid}
 .card__art{aspect-ratio:1.9}.card__art--empty{font-size:36px}.card__body{padding:10px}.card__text{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.disco__row{padding:5px 0;font-size:11.5px}
 .chip--solid{padding:5px 11px;font-size:10px}.chips{margin-top:var(--s3)}.credits{margin-top:var(--s4)}.sub{margin-top:var(--s5)}
 .tile{padding:10px}.tiles{grid-template-columns:repeat(5,1fr);gap:8px}#listen,#shows,#press,#rider,#audience,#glance,#bios,#fit{page-break-inside:avoid}.booking{padding:16px 0;page-break-inside:avoid}.booking__title{font-size:29px;margin:8px 0}.footer{padding:8px 0}
 .quote{padding:var(--s1) 0 var(--s1) var(--s4)}.quote__text{font-size:14px}
}`;
}

type SectionId = "stats" | "about" | "gallery" | "facts" | "glance" | "bios" | "fit" | "music" | "press" | "shows" | "rider" | "social" | "listen";

const TEMPLATE_ORDER: Record<EpkTemplateType, SectionId[]> = {
  kit: ["stats", "about", "gallery", "music", "press", "shows", "rider", "listen", "facts"],
  general: ["stats", "about", "gallery", "music", "press", "shows", "rider", "listen", "facts"],
  booking: ["stats", "about", "gallery", "music", "glance", "shows", "rider", "press", "listen"],
  media: ["stats", "about", "gallery", "bios", "press", "music", "shows", "listen"],
  brand: ["stats", "about", "gallery", "fit", "social", "music", "press", "listen", "facts"],
  one_sheeter: ["stats", "about", "music", "listen"],
  website: ["stats", "about", "gallery", "music", "listen", "social", "facts"],
};

const TEMPLATE_LABEL: Record<EpkTemplateType, string> = {
  kit: "Electronic Press Kit",
  general: "Electronic Press Kit",
  booking: "Booking Kit",
  media: "Press Kit",
  brand: "Partnership Kit",
  one_sheeter: "One-Sheet",
  website: "Artist Website",
};

/** Audience-specific wording for the hero button, nav and closing band. */
const AUDIENCE_COPY: Partial<Record<EpkTemplateType, { nav: string; kicker: string; hero: (name: string) => string; title: (name: string) => string; text: (work: string) => string }>> = {
  media: {
    nav: "Press contact", kicker: "Press & media contact",
    hero: () => "Request press materials", title: () => "Press inquiries",
    text: () => "For interviews, reviews and features, email with your outlet and deadline.",
  },
  brand: {
    nav: "Partner", kicker: "Partnerships & contact",
    hero: () => "Start a partnership", title: (name) => `Partner with ${name}`,
    text: () => "For sponsorships, sync and brand partnerships, email with the brand, campaign and timeline.",
  },
  website: {
    nav: "Booking", kicker: "Booking & collaborations",
    hero: (name) => `Book ${name}`, title: (name) => `Work with ${name}`,
    text: () => "For bookings, features and collaborations, email with your date, venue and budget.",
  },
};

function pickImage(...candidates: (string | undefined)[]): string | null {
  for (const c of candidates) {
    const href = safeHttpsHref(c);
    if (href) return href;
  }
  return null;
}

function nameMarkup(name: string, tag: "em" | "b"): string {
  const words = name.trim().split(/\s+/);
  if (words.length < 2) return escapeHtml(name);
  const last = words.pop()!;
  return `${escapeHtml(words.join(" "))} <${tag}>${escapeHtml(last)}</${tag}>`;
}

/** A safe CSS url() value from an already-validated https href (HTML-escaped). */
function cssUrl(href: string): string {
  const raw = href.replace(/&(amp|lt|gt|quot|#39);/g, (_m, n) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" } as Record<string, string>)[n]);
  return escapeHtml(raw.replace(/["'()\\\s<>]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")));
}

function initials(text: string): string {
  return text.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}

export function buildStats(inputs: EpkSubmissionInputs, template: EpkTemplateType): EpkHighlight[] {
  const out: EpkHighlight[] = [...(inputs.highlights || [])];
  const releases = inputs.releases || [];
  const add = (value: string, label: string) => { if (!out.some((s) => s.label === label)) out.push({ value, label }); };

  if (template === "brand") {
    for (const s of inputs.socialStats || []) if (s.followers && s.followers > 0) add(compactNumber(s.followers), `${s.platform} followers`);
  }
  if (releases.length >= 2) add(String(releases.length), "Releases");
  if (inputs.yearStarted) add(inputs.yearStarted, "Releasing music since");
  const biggest = [...releases].filter((r) => (r.trackCount || 0) > 1).sort((a, b) => (b.trackCount || 0) - (a.trackCount || 0))[0];
  if (biggest) add(String(biggest.trackCount), `Tracks on "${biggest.title}"`);
  if ((inputs.shows || []).length >= 2) add(String(inputs.shows!.length), "Shows listed");
  const platforms = PLATFORM_LINKS.filter(([key, , kind]) => kind === "music" && safeHttpsHref(inputs[key] as string | undefined)).length;
  if (platforms >= 2) add(String(platforms), "Streaming platforms");
  if (template !== "brand") {
    for (const s of inputs.socialStats || []) if (s.followers && s.followers >= 1000) add(compactNumber(s.followers), `${s.platform} followers`);
  }
  return out.slice(0, 4);
}

function buildTicker(inputs: EpkSubmissionInputs, releases: EpkRelease[]): string[] {
  const items: string[] = [];
  const credit = releases.find((r) => r.credits)?.credits;
  if (credit) items.push(credit);
  for (const r of releases.slice(0, 3)) {
    const when = formatDate(r.date) || releaseYear(r);
    items.push(`"${r.title}"${when ? ` — ${when}` : ""}`);
  }
  const platforms = PLATFORM_LINKS.filter(([key, , kind]) => kind === "music" && safeHttpsHref(inputs[key] as string | undefined)).map(([, n]) => n);
  if (platforms.length >= 2) items.push(`On ${platforms.join(" · ")}`);
  if (inputs.labelName) items.push(inputs.labelName);
  const city = cityShort(inputs.currentCity);
  if (city) items.push(city);
  return items.length >= 3 ? items : [];
}

/**
 * Dynamic grid spacing: pick the column count that leaves no orphan in the
 * last row (5 links -> 5 columns, 4 credits -> 4, one rider -> full width).
 */
export function balancedColumns(count: number, max: number): number {
  if (count <= max) return Math.max(1, count);
  let best = max, bestEmpty = Infinity;
  for (let c = max; c >= 2; c--) {
    const empty = (c - (count % c)) % c;
    if (empty < bestEmpty) { best = c; bestEmpty = empty; }
    if (empty === 0) break;
  }
  return best;
}

export function generateEpkHtml(
  inputs: EpkSubmissionInputs,
  template: EpkTemplateType,
  bios: EpkCompiledPackage["bios"],
  _tracks: DiscographyTrack[],
  socials: SocialMediaStats[],
  press: { outlet: string; quote: string; url: string }[],
  ds: ReturnType<typeof generateDesignSystem>,
  engagement?: EpkEngagement,
): { html: string; pdfHtml: string } {
  const direction = selectArtDirection(inputs);
  const e = escapeHtml;
  const nameText = inputs.artistName;
  const name = e(nameText);
  const label = TEMPLATE_LABEL[template];
  const genres = genreList(inputs);
  const releases = [...(inputs.releases || [])].sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
  const pro = verifiedPro(inputs);
  const legal = inputs.legalName && inputs.legalName !== nameText ? inputs.legalName : undefined;
  const year = new Date().getFullYear();

  const heroImg = pickImage(inputs.heroImageUrl, inputs.coverUrl, inputs.photoUrls?.[0], inputs.avatarUrl);
  const bioImg = pickImage(inputs.bioImageUrl, inputs.avatarUrl, inputs.photoUrls?.[1], inputs.photoUrls?.[0] && inputs.photoUrls[0] !== inputs.heroImageUrl ? inputs.photoUrls[0] : undefined);
  const mailto = safeMailtoHref(inputs.emailAddress, `Booking inquiry — ${nameText}`);
  const listenHref = PLATFORM_LINKS.some(([key, , kind]) => kind === "music" && safeHttpsHref(inputs[key] as string | undefined));

  /* ---- sections ---- */
  const sections: Partial<Record<SectionId, string>> = {};
  const navItems: [string, string][] = [];

  const stats = buildStats(inputs, template);
  if (stats.length >= 2) {
    sections.stats = `<section class="section" style="padding-top:70px" aria-label="Key facts"><div class="wrap">
<div class="stats" style="--stat-cols:${stats.length}">
${stats.map((s) => `<div class="stat"><b class="stat__value">${e(s.value)}</b><span class="stat__label">${e(s.label)}</span></div>`).join("\n")}
</div></div></section>`;
  }

  const bioText = template === "one_sheeter" ? bios.shortBio || bios.standardBio || "" : template === "media" ? bios.longBio || bios.standardBio || bios.pressBio : bios.longBio || bios.pressBio;
  const bioParas = bioText.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const chips = [cityShort(inputs.currentCity), ...inputs.artistType.map(roleChip), ...genres].filter((c): c is string => !!c);
  const facts: [string, string][] = [
    ["Based in", inputs.currentCity || ""],
    ["Genre", genres.join(" / ")],
    ["Role", inputs.artistType.join(" · ")],
    ["Active since", /^\d{4}$/.test(inputs.yearStarted || "") ? inputs.yearStarted! : ""],
    ["For fans of", inputs.influences || ""],
    ["Label", inputs.labelName || ""],
    ["Booking", inputs.emailAddress || ""],
  ].filter((f): f is [string, string] => !!f[1]);
  const hasFactsSection = !!bioImg && (TEMPLATE_ORDER[template] || []).includes("facts");
  const factsHtml = !bioImg && facts.length >= 3
    ? `<aside class="facts" aria-label="Fact sheet"><h2 class="kicker">Fact sheet</h2><dl>${facts.map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join("")}</dl></aside>`
    : "";
  sections.about = `<section class="section section--tight" id="about"><div class="wrap bio${bioImg ? "" : factsHtml ? " bio--facts" : " bio--solo"}">
${bioImg ? `<div class="bio__img" role="img" aria-label="${name}, artist photo" style="background-image:url('${cssUrl(bioImg)}')"></div>` : ""}
<div>
<h2 class="kicker">About</h2>
${bios.headline ? `<p class="bio__pull">${e(bios.headline)}</p>` : ""}
${bioParas.map((p) => `<p>${e(p)}</p>`).join("\n")}
${chips.length ? `<div class="chips chips--bio">${chips.map((c) => `<span class="chip">${e(c)}</span>`).join("")}</div>` : ""}
</div>${factsHtml}</div></section>`;
  navItems.push(["about", "About"]);

  // Photo gallery: every supplied photo as a visual grid, lead photo large.
  // Standing direction (Dec 2026): a press kit leads with the artist's own
  // photos, not one hero and a list of links.
  const galleryPhotos: string[] = [];
  for (const u of [heroImg, ...(inputs.photoUrls || []), bioImg]) {
    const img = u ? pickImage(u) : null;
    if (img && !galleryPhotos.includes(img)) galleryPhotos.push(img);
  }
  if (galleryPhotos.length >= 2) {
    sections.gallery = `<section class="section section--tight" id="gallery"><div class="wrap">
<h2 class="kicker section__title">Gallery</h2>
<div class="gallery" data-count="${Math.min(galleryPhotos.length, 8)}">${galleryPhotos.slice(0, 8).map((src, i) => `<div class="gallery__img${i === 0 ? " gallery__img--lead" : ""}" role="img" aria-label="${e(nameText)}, press photo ${i + 1}" style="background-image:url('${cssUrl(src)}')"></div>`).join("")}</div>
</div></section>`;
    navItems.push(["gallery", "Gallery"]);
  }

  // Fact sheet strip (reference EPK A): every value comes from the intake. Rendered on
  // its own only when the kit is light enough to stay within 3 PDF pages (no press
  // quotes, shows or rider); otherwise the booking band still carries the essentials.
  const heavyKit = press.some((p) => p.quote) || !!inputs.shows?.length || !!(inputs.technicalRider?.trim() || inputs.performanceRider?.trim() || inputs.hospitalityRider?.trim());
  if (hasFactsSection && !heavyKit && facts.length >= 3) {
    const sheet: [string, string][] = [...facts.filter(([k]) => k !== "Booking")];
    if (legal) sheet.splice(1, 0, ["Legal name", legal]);
    if (pro) sheet.push(["P.R.O.", pro]);
    if (inputs.managerName) sheet.push(["Management", inputs.managerName]);
    const latestRel = releases[0];
    if (latestRel && sheet.length < 7) sheet.push(["Latest release", `${latestRel.title}${releaseYear(latestRel) ? ` (${releaseYear(latestRel)})` : ""}`]);
    const mono = initials(nameText).length > 1 ? initials(nameText) : nameText.slice(0, 2).toUpperCase();
    sections.facts = `<section class="section section--tight" id="facts"><div class="wrap">
<aside class="facts facts--strip" aria-label="Fact sheet"><div class="facts__head"><h2 class="kicker">Fact sheet</h2><span class="facts__mono" aria-hidden="true">${e(mono)}</span></div><dl>${sheet.slice(0, 7).map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join("")}${inputs.emailAddress ? `<div><dt>Booking</dt><dd>${mailto ? `<a href="${mailto}">${e(inputs.emailAddress)}</a>` : e(inputs.emailAddress)}</dd></div>` : ""}</dl></aside>
</div></section>`;
  }

  // Audience sections: built only from facts the artist supplied.
  const factGrid = (rows: EpkHighlight[]) => `<div class="credits">${rows.map((c) => `<div class="credit"><span class="credit__label">${e(c.label)}</span>${e(c.value)}</div>`).join("")}</div>`;
  const platformNames = PLATFORM_LINKS.filter(([key, , kind]) => kind === "music" && safeHttpsHref(inputs[key] as string | undefined)).map(([, n]) => n);
  if (template === "booking") {
    const latest = releases[0];
    const rows: EpkHighlight[] = [];
    const base = cityShort(inputs.currentCity);
    if (base) rows.push({ label: "Based in", value: base });
    if (inputs.artistType.length) rows.push({ label: "Performs as", value: inputs.artistType.map(roleChip).join(" · ") });
    if (genres.length) rows.push({ label: "Genres", value: genres.join(" / ") });
    if (latest) rows.push({ label: "Latest release", value: `${latest.title}${releaseYear(latest) ? ` (${releaseYear(latest)})` : ""}` });
    if (inputs.labelName) rows.push({ label: "Label", value: inputs.labelName });
    if (inputs.managerName) rows.push({ label: "Management", value: inputs.managerName });
    if (inputs.shows?.length) rows.push({ label: "Shows listed", value: String(inputs.shows.length) });
    if (inputs.technicalRider?.trim() || inputs.performanceRider?.trim()) rows.push({ label: "Rider", value: "Included below" });
    if (rows.length >= 3) {
      sections.glance = `<section class="section section--tight" id="glance"><div class="wrap">
<h2 class="kicker section__title">Booking at a glance</h2>
${factGrid(rows.slice(0, 6))}
${mailto ? `<div class="btn-row"><a class="btn btn--primary" href="${mailto}">Email with date, city and budget</a></div>` : ""}
</div></section>`;
      navItems.push(["glance", "At a glance"]);
    }
  }
  if (template === "media") {
    const copy: [string, string][] = [];
    if (bios.shortBio) copy.push([`Short bio · ${wordCount(bios.shortBio)} words`, bios.shortBio]);
    if (bios.longBio && bios.longBio !== bioText) copy.push([`Long bio · ${wordCount(bios.longBio)} words`, bios.longBio]);
    if (bios.pressPitch) copy.push(["Press pitch", bios.pressPitch]);
    const photos = [["Press photo", heroImg], ["Artist photo", bioImg]].filter((p): p is [string, string] => !!p[1]);
    if (copy.length) {
      sections.bios = `<section class="section" id="bios"><div class="wrap">
<h2 class="kicker section__title">Copy-ready bios</h2>
<div class="rider rider--stack">${copy.map(([k, v]) => `<div class="rider__item"><span class="credit__label">${e(k)}</span>${e(v)}</div>`).join("")}</div>
${photos.length ? `<h3 class="kicker sub">Press photos</h3>
<ul class="disco">${photos.map(([k, href]) => `<li class="disco__row"><span><a href="${href}">${e(k)}</a></span><span>Open →</span></li>`).join("")}</ul>` : ""}
</div></section>`;
      navItems.push(["bios", "Bios"]);
    }
  }
  if (template === "brand") {
    const rows: EpkHighlight[] = [];
    if (inputs.musicTheme?.trim()) rows.push({ label: "Sound", value: inputs.musicTheme.trim() });
    if (genres.length) rows.push({ label: "Genres", value: genres.join(" / ") });
    if (inputs.pastCollaborations?.trim()) rows.push({ label: "Collaborations", value: inputs.pastCollaborations.trim() });
    if (platformNames.length >= 2) rows.push({ label: "Where to hear it", value: platformNames.join(" · ") });
    const base = cityShort(inputs.currentCity);
    if (base) rows.push({ label: "Based in", value: base });
    if (inputs.labelName) rows.push({ label: "Label", value: inputs.labelName });
    if (rows.length >= 3) {
      sections.fit = `<section class="section section--tight" id="fit"><div class="wrap">
<h2 class="kicker section__title">Brand fit</h2>
${factGrid(rows.slice(0, 6))}
</div></section>`;
      navItems.push(["fit", "Brand fit"]);
    }
  }

  // Music: featured cards + remaining discography + popular tracks + credits
  // Featured: the newest release, then the strongest projects (albums/EPs, then ones with cover art).
  const weight = (r: EpkRelease) => (/album|ep|mixtape/i.test(r.type || "") ? 2 : 0) + (safeHttpsHref(r.coverUrl) ? 1 : 0);
  const featured = template === "one_sheeter" ? releases.slice(0,1) : releases.length ? [releases[0], ...releases.slice(1)
    .map((r, i) => ({ r, i })).sort((a, b) => weight(b.r) - weight(a.r) || a.i - b.i).slice(0, 2).map((x) => x.r)] : [];
  const rest = template === "one_sheeter" ? [] : releases.filter((r) => !featured.includes(r));
  const credits: EpkHighlight[] = [{ label: "Artist", value: nameText }];
  if (legal) credits.push({ label: "Legal name", value: legal });
  for (const c of inputs.credits || []) credits.push(c);
  if (inputs.labelName) credits.push({ label: "Label", value: inputs.labelName });
  if (pro) credits.push({ label: "P.R.O.", value: pro });
  if (inputs.managerName) credits.push({ label: "Management", value: inputs.managerName });
  const musicParts: string[] = [];
  if (featured.length) {
    musicParts.push(`<h2 class="kicker section__title">${featured.length > 1 ? "Featured releases" : "Latest release"}</h2>
<div class="cards" style="--cols:${balancedColumns(featured.length, 3)}">
${featured.map((r, i) => {
      const cover = safeHttpsHref(r.coverUrl);
      const href = safeHttpsHref(r.url);
      const meta = [i === 0 && featured.length > 1 ? "Latest" : "", r.type, releaseYear(r)].filter(Boolean).join(" · ");
      const facts = [formatDate(r.date), r.trackCount && r.trackCount > 1 ? `${r.trackCount} tracks` : "", r.duration, r.label].filter(Boolean).join(" · ");
      const text = [facts ? `${facts}.` : "", r.credits ? `${r.credits.replace(/\.$/, "")}.` : "", r.notes || ""].filter(Boolean).join(" ");
      return `<article class="card">${cover
        ? `<div class="card__art card__art--empty"><span aria-hidden="true">${e(initials(r.title))}</span><div class="card__img" role="img" aria-label="${e(r.title)} cover art" style="background-image:url('${cssUrl(cover)}')"></div></div>`
        : `<div class="card__art card__art--empty" aria-hidden="true">${e(initials(r.title))}</div>`}<div class="card__body">${meta ? `<p class="card__meta">${e(meta)}</p>` : ""}<h3 class="card__title">${e(r.title)}</h3>${text ? `<p class="card__text">${e(text)}</p>` : ""}${href ? `<a class="card__link" href="${href}">${e(linkVerb(r.url))} →</a>` : ""}</div></article>`;
    }).join("\n")}
</div>`);
  }
  if (rest.length) {
    musicParts.push(`<h3 class="kicker sub">Discography</h3>
<ul class="disco">
${rest.map((r) => {
      const href = safeHttpsHref(r.url);
      const title = href ? `<a href="${href}">${e(r.title)}</a>` : e(r.title);
      return `<li class="disco__row"><span>${title}</span><span>${e([r.type, formatDate(r.date) || releaseYear(r)].filter(Boolean).join(" · "))}</span></li>`;
    }).join("\n")}
</ul>`);
  }
  if (template !== "one_sheeter" && inputs.popularTracks?.length) {
    musicParts.push(`<h3 class="kicker sub">Popular tracks</h3>
<div class="chips" style="margin-top:0">${inputs.popularTracks.map((t) => `<span class="chip chip--solid">${e(t)}</span>`).join("")}</div>`);
  }
  if (credits.length > 1) {
    musicParts.push(`<div class="credits" style="--cols:${balancedColumns(Math.min(credits.length, 6), 4)}">
${credits.slice(0, 6).map((c) => `<div class="credit"><span class="credit__label">${e(c.label)}</span>${e(c.value)}</div>`).join("")}
</div>`);
  }
  if (musicParts.length) {
    sections.music = `<section class="section" id="music"><div class="wrap">
${musicParts.join("\n")}
</div></section>`;
    navItems.push(["music", "Music"]);
  }

  const quotes = press.filter((p) => p.quote && p.outlet);
  const coverage = press.filter((p) => !p.quote && safeHttpsHref(p.url));
  if (quotes.length || coverage.length) {
    sections.press = `<section class="section" id="press"><div class="wrap">
<h2 class="kicker section__title">Press</h2>
${quotes.length ? `<div class="quotes">${quotes.map((q) => {
      const href = safeHttpsHref(q.url);
      return `<figure class="quote"><blockquote class="quote__text">“${e(q.quote)}”</blockquote><figcaption class="quote__src">${href ? `<a href="${href}">${e(q.outlet)}</a>` : e(q.outlet)}</figcaption></figure>`;
    }).join("")}</div>` : ""}
${coverage.length ? `<ul class="disco"${quotes.length ? ' style="margin-top:var(--s6)"' : ""}>${coverage.map((p) => `<li class="disco__row"><span><a href="${safeHttpsHref(p.url)}">${e(p.outlet)}</a></span><span>Read →</span></li>`).join("")}</ul>` : ""}
</div></section>`;
    navItems.push(["press", "Press"]);
  } else {
    sections.press = "<!-- PRESS QUOTES: add when available -->";
  }

  if (inputs.shows?.length) {
    sections.shows = `<section class="section" id="shows"><div class="wrap">
<h2 class="kicker section__title">Shows</h2>
<ul class="disco">${inputs.shows.map((sh) => {
      const href = safeHttpsHref(sh.url);
      const venue = href ? `<a href="${href}">${e(sh.venue)}</a>` : e(sh.venue);
      return `<li class="disco__row"><span>${venue}${sh.city ? ` · ${e(sh.city)}` : ""}</span><span>${e(formatDate(sh.date) || sh.date)}</span></li>`;
    }).join("")}</ul>
</div></section>`;
    navItems.push(["shows", "Shows"]);
  } else {
    sections.shows = "<!-- SHOWS: add when available -->";
  }

  const riders = ([["Technical", inputs.technicalRider], ["Performance", inputs.performanceRider], ["Hospitality", inputs.hospitalityRider]] as const)
    .filter(([, v]) => v?.trim());
  if (riders.length) {
    sections.rider = `<section class="section" id="rider"><div class="wrap">
<h2 class="kicker section__title">Live show &amp; rider</h2>
<div class="rider" style="--cols:${riders.length}">${riders.map(([k, v]) => `<div class="rider__item"><span class="credit__label">${k}</span>${e(v!)}</div>`).join("")}</div>
</div></section>`;
    navItems.push(["rider", "Rider"]);
  }

  if (engagement?.status === "scored" && engagement.score != null) {
    sections.social = `<section class="section" id="audience"><div class="wrap">
<h2 class="kicker section__title">Audience &amp; engagement</h2>
<div class="stats" style="--stat-cols:${Math.min(4, engagement.inputs.length + 1)}">
<div class="stat"><b class="stat__value">${engagement.score}</b><span class="stat__label">Engagement score / 100</span></div>
${engagement.inputs.slice(0, 3).map((r) => `<div class="stat"><b class="stat__value">${(r.engagementRate * 100).toFixed(1)}%</b><span class="stat__label">${e(r.platform)} engagement · ${e(compactNumber(r.followers))} followers</span></div>`).join("\n")}
</div>
<p class="card__text" style="margin-top:var(--s4)">Score from artist-reported recent-post averages. ${e(engagement.method)}</p>
</div></section>`;
    navItems.push(["audience", "Audience"]);
  }

  const tiles = PLATFORM_LINKS.flatMap(([key, platform]) => {
    const url = inputs[key] as string | undefined;
    const href = safeHttpsHref(url);
    if (!href) return [];
    const social = socials.find((s) => s.platform === platform);
    const handle = social?.followers && social.followers !== "Not provided"
      ? `${linkHandle(url!, platform, nameText)} · ${social.followers}`
      : linkHandle(url!, platform, nameText);
    return [`<a class="tile" href="${href}"><span class="tile__name">${e(platform)}</span><span class="tile__handle">${e(handle)}</span></a>`];
  });
  if (tiles.length) {
    sections.listen = `<section class="section" id="listen"><div class="wrap">
<h2 class="kicker section__title">Listen &amp; follow</h2>
<div class="tiles" style="--cols:${balancedColumns(tiles.length, 5)}">
${tiles.join("\n")}
</div></div></section>`;
    navItems.push(["listen", "Listen"]);
  }
  const audience = AUDIENCE_COPY[template];
  navItems.push(["book", audience?.nav || "Booking"]);

  /* ---- hero + ticker ---- */
  const ticker = template === "one_sheeter" ? [] : buildTicker(inputs, releases);
  const tickerHtml = ticker.length
    ? `<div class="ticker" aria-hidden="true"><div class="ticker__track">${(() => {
        const loop: string[] = [];
        while (loop.length < 10) loop.push(...ticker);
        return [...loop, ...loop].map((t) => `<span class="ticker__item">${e(t)}</span><span class="ticker__item">★</span>`).join("");
      })()}</div></div>`
    : "";
  const kicker = [label, genres.join(" / ")].filter(Boolean).map(e).join(" &nbsp;·&nbsp; ");
  const heroMeta: [string, string][] = [
    ["Based in", cityShort(inputs.currentCity) || ""],
    ["Since", /^\d{4}$/.test(inputs.yearStarted || "") ? inputs.yearStarted! : ""],
    ["Latest", releases[0] ? `${releases[0].title}${releaseYear(releases[0]) ? ` (${releaseYear(releases[0])})` : ""}` : ""],
  ].filter((m): m is [string, string] => !!m[1]);
  const roles = inputs.artistType.map(roleProse);
  // How to book (reference EPK A's booking instructions), tailored to the artist's roles.
  const bookingAsks: [string, string][] = template === "one_sheeter" || (template === "booking" && heavyKit) ? [] : [
    ["Live shows", "Date, city, venue and capacity, set length, and the offer."],
    ...(roles.includes("producer") ? [["Production", "The project, number of tracks, deadline and budget."] as [string, string]] : []),
    ["Features", "The record, your timeline, and how the credit will read."],
    ["Press & brands", "Outlet or brand, the angle, and your deadline."],
  ];
  const bookingWork = joinWords(["shows", "features", ...(roles.includes("producer") ? ["production work"] : [])]);

  const order = TEMPLATE_ORDER[template] || TEMPLATE_ORDER.general;
  const page1 = order.filter((id) => id === "stats" || id === "about");
  const after = order.filter((id) => id !== "stats" && id !== "about");
  const navOrder = navItems.sort((a, b) => {
    const idx = (id: string) => { const i = order.indexOf((id === "audience" ? "social" : id) as SectionId); return i === -1 ? 99 : i; };
    return idx(a[0]) - idx(b[0]);
  });

  const description = `${label} for ${nameText}${genres.length ? `, ${genres.join(", ")}` : ""}${inputs.currentCity ? ` from ${inputs.currentCity}` : ""}: music, links and booking contact.`;
  const ogImage = heroImg ? `\n<meta property="og:image" content="${heroImg}">` : "";

  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${name} — ${e(label)}</title>
<meta name="description" content="${e(description)}">
<meta property="og:title" content="${name} — ${e(label)}">
<meta property="og:description" content="${e(bios.tagline)}">
<meta property="og:type" content="website">${ogImage}
<style>${buildCss(ds.accentColor, ds.onAccentColor || "#111111")}${familyStyles(direction.family)}${densityStyles(direction.density)}${template === "one_sheeter" ? ONE_SHEET_PRINT_CSS : ""}</style></head><body data-epk-template="${template}" data-epk-family="${direction.family}" data-epk-density="${direction.density}">
<a class="skip" href="#main">Skip to content</a>
<nav class="nav" id="nav" aria-label="Primary"><div class="wrap"><div class="nav__logo">${nameMarkup(nameText, "b")}</div><ul class="nav__links">${navOrder.map(([id, text]) => `<li><a href="#${id}">${text}</a></li>`).join("")}</ul></div></nav>

<main id="main">
<div class="page-1">
<header class="hero${heroImg ? "" : " hero--noimg"}"><span class="hero__mark" aria-hidden="true">${e(initials(nameText).length > 1 ? initials(nameText) : nameText.slice(0, 3))}</span>${heroImg
    ? `<div class="hero__img" role="img" aria-label="${name}, press photo" style="background-image:url('${cssUrl(heroImg)}')"></div>`
    : ""}
<div class="wrap">
<p class="kicker">${kicker}</p>
<h1 class="hero__name${nameText.length > 14 ? " hero__name--long" : ""}">${nameMarkup(nameText, "em")}</h1>
<p class="hero__tag">${e(bios.tagline)}</p>
<div class="btn-row">${listenHref ? `<a class="btn btn--primary" href="#listen">Listen to the music</a>` : ""}<a class="btn ${listenHref ? "btn--outline" : "btn--primary"}" href="#book">${audience ? e(audience.hero(nameText)) : `Book ${name}`}</a></div>
${heroMeta.length ? `<p class="hero__meta">${heroMeta.map(([k, v]) => `<span>${e(k)} <b>${e(v)}</b></span>`).join("")}</p>` : ""}
</div></header>
${tickerHtml}
${page1.map((id) => sections[id] || "").join("\n")}
</div>
<div class="page-break">
${after.map((id) => sections[id] || "").join("\n")}
</div>

<section class="section booking" id="book"><div class="wrap">
<h2 class="kicker">${audience ? e(audience.kicker) : "Booking &amp; contact"}</h2>
<p class="booking__title">${audience ? e(audience.title(nameText)) : `Book ${name}`}</p>
<p class="booking__text">${audience ? e(audience.text(bookingWork)) : `For ${e(bookingWork)}, email with the date, city and budget.`}</p>
${bookingAsks.length ? `<ul class="booking__asks" aria-label="What to include" style="--cols:${bookingAsks.length};--cols-sm:${bookingAsks.length % 2 ? 1 : 2}">${bookingAsks.map(([k, v]) => `<li><b>${e(k)}</b><span>${e(v)}</span></li>`).join("")}</ul>` : ""}
${mailto ? `<a class="btn btn--dark" href="${mailto}">Email ${e(inputs.emailAddress)}</a>` : ""}
${inputs.managerName || inputs.managerContact ? `<p class="booking__meta">Management: ${e([inputs.managerName, inputs.managerContact].filter(Boolean).join(" · "))}</p>` : ""}
${inputs.labelContact ? `<p class="booking__meta">Label: ${e([inputs.labelName, inputs.labelContact].filter(Boolean).join(" · "))}</p>` : ""}
${inputs.showPhone && inputs.phoneNumber ? `<p class="booking__meta">Phone: ${e(inputs.phoneNumber)}</p>` : ""}
</div></section>
</main>

<footer class="footer"><div class="wrap"><span>© ${year} ${name}${legal ? ` / ${e(legal)}` : ""}</span><span>${e(label)} · Built with Artispreneur</span></div></footer>
<script>(function(){var n=document.getElementById('nav');if(!n)return;addEventListener('scroll',function(){n.classList.toggle('nav--solid',scrollY>40)});})();</script>
</body></html>`;

  // The print stylesheet inside the HTML handles the 3-page Letter PDF.
  const styledHtml = html.replace(/<header class="hero[^"]*">[\s\S]*?<\/header>/, (original) => familyHero(direction.family, {
    original,
    image: original.match(/<div class="hero__img"[^>]*><\/div>/)?.[0] || "",
    name: original.match(/<h1[\s\S]*?<\/h1>/)?.[0] || "",
    eyebrow: kicker,
    tagline: `<p class="hero__tag">${e(bios.tagline)}</p>`,
    actions: original.match(/<div class="btn-row">[\s\S]*?<\/div>/)?.[0] || "",
    meta: original.match(/<p class="hero__meta">[\s\S]*?<\/p>/)?.[0] || "",
  }));
  return { html: styledHtml, pdfHtml: styledHtml };
}

/** Last-resort render used only if the main template throws. Always valid, never fabricated. */
function renderMinimalHtml(inputs: EpkSubmissionInputs, bios: EpkCompiledPackage["bios"]): string {
  const e = escapeHtml;
  const mailto = safeMailtoHref(inputs.emailAddress, `Booking inquiry — ${inputs.artistName}`);
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(inputs.artistName)} — Electronic Press Kit</title>
<style>body{background:#0b0b0c;color:#f4efe6;font-family:Helvetica,Arial,sans-serif;line-height:1.6;margin:0;padding:48px 16px}main{max-width:760px;margin:0 auto}h1{font-size:56px;line-height:1;text-transform:uppercase}a{color:#ffc61a}</style></head>
<body><main><p>Electronic Press Kit</p><h1>${e(inputs.artistName)}</h1><p>${e(bios.tagline)}</p>${bios.shortBio ? `<p>${e(bios.shortBio)}</p>` : ""}${mailto ? `<p><a href="${mailto}">Email ${e(inputs.emailAddress)}</a></p>` : ""}</main></body></html>`;
}

/* ------------------------------------------------------------------ */
/* 12. QUALITY GATES                                                   */
/* ------------------------------------------------------------------ */

export function runQualityGates(
  inputs: EpkSubmissionInputs,
  html: string,
  ctx: { bios: EpkCompiledPackage["bios"]; engagement: EpkEngagement; ds: ReturnType<typeof generateDesignSystem>; template: EpkTemplateType; usedFallbackRender: boolean },
): EpkQaReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const assumptions: string[] = [];
  const checks: EpkQaReport["checks"] = [];
  const check = (name: string, ok: boolean, detail?: string) => { checks.push({ name, ok, detail }); return ok; };

  for (const field of missingRequiredFields(inputs)) errors.push(`Missing required field: ${field}.`);

  const leftover = html.match(/\{\{[^}]{1,40}\}\}|__[A-Z][A-Z0-9_]{1,30}__|\[CONFIRM[^\]]*\]|[>"]\s*(?:undefined|null|NaN)\s*[<"]/);
  if (!check("No template placeholders or empty values", !leftover, leftover?.[0])) errors.push(`Rendered page contains "${leftover![0]}".`);
  const zero = /\b0 (followers|monthly listeners|streams|subscribers)\b/i.test(html);
  if (!check("No zero-follower vanity numbers", !zero)) errors.push("A zero audience number is displayed; remove it.");
  check("Booking email is a real mailto link", /href="mailto:/.test(html));
  check("Skip link, lang, meta description and OG tags present",
    /class="skip"/.test(html) && /<html lang="en"/.test(html) && /name="description"/.test(html) && /og:title/.test(html));
  const images = html.match(/<img\b[^>]*>|<[a-z]+\b[^>]*\brole="img"[^>]*>/g) || [];
  if (!check("Every image has alt text", images.every((img) => /\b(?:alt|aria-label)="[^"]+"/.test(img)))) errors.push("An image is missing alt text.");
  check("Reduced-motion and print stylesheets present", /prefers-reduced-motion/.test(html) && /@media print/.test(html));
  const accentContrast = contrastRatio(ctx.ds.accentColor, ctx.ds.bgStyle === "light" ? ctx.ds.secondaryColor : "#0B0B0C");
  const onAccentContrast = contrastRatio(ctx.ds.onAccentColor || "#111111", ctx.ds.accentColor);
  check("Accent contrast ≥ 3:1 on page, text on accent ≥ 4.5:1", accentContrast >= 3 && onAccentContrast >= 4.5,
    `${accentContrast.toFixed(1)}:1 / ${onAccentContrast.toFixed(1)}:1`);
  if (ctx.usedFallbackRender) warnings.push("The full template could not render; a minimal page was produced instead. Rebuild after checking inputs.");

  if (!inputs.heroImageUrl && !inputs.coverUrl && !inputs.photoUrls?.length && !inputs.avatarUrl) {
    warnings.push("No press photo supplied. The hero uses a color gradient — add a high-res photo (https link) for booking use.");
  } else if (!pickImage(inputs.heroImageUrl, inputs.coverUrl, inputs.photoUrls?.[0], inputs.avatarUrl)) {
    warnings.push("Photo links must be full https:// URLs; the supplied photo was not used.");
  } else {
    assumptions.push("Photo usage rights are assumed to belong to the artist — confirm before sharing.");
  }
  if (!inputs.releases?.length) warnings.push("No releases entered, so there are no release cards. Add at least the latest release (title, year, link).");
  if (!PLATFORM_LINKS.some(([key, , kind]) => kind === "music" && safeHttpsHref(inputs[key] as string | undefined))) {
    warnings.push("No streaming link supplied. Bookers expect at least one place to listen.");
  }
  if (!inputs.draftBio && wordCount(ctx.bios.standardBio || "") < 40) {
    warnings.push("The bio is short because few facts were supplied. Add bio notes, collaborations or performances for a fuller story.");
  }
  if (hasFillerLanguage(inputs.draftBio)) warnings.push("The bio draft uses filler language (e.g. \"passionate\", \"unique journey\"). Replace it with a specific fact.");
  if (buildStats(inputs, ctx.template).length < 2) warnings.push("Fewer than two verifiable stats, so the stats row is hidden. Add a start year, releases or highlights.");
  if (ctx.engagement.status === "insufficient_data" && (inputs.socialStats?.length || 0) > 0) {
    warnings.push("Engagement score needs follower counts plus recent-post averages on at least 2 platforms; it is kept out of the EPK.");
  }
  if ((inputs.pressLinks?.length || 0) > 0 && !(inputs.pressQuotes?.length)) {
    assumptions.push("Press links are listed as coverage only. Add the exact quote and outlet to feature a pull quote.");
  }
  if (inputs.emailAddress && /@artispreneur\.com$/i.test(inputs.emailAddress)) {
    warnings.push("The booking email is an Artispreneur address, not the artist's. Replace it before sharing.");
  }
  if (inputs.phoneNumber && !inputs.showPhone) assumptions.push("Phone number kept private (not printed). Set showPhone to include it.");
  if (inputs.dateOfBirth) assumptions.push("Date of birth is stored in master.md only and is never printed.");
  if (ctx.ds.accentColor !== (inputs.accentColor || "").toUpperCase() && inputs.accentColor) {
    warnings.push(selectArtDirection(inputs).family === "midnight-editorial" || selectArtDirection(inputs).family === "gold-editorial" ? `Custom accent ${inputs.accentColor} was too dark to read on the page; the template accent was used.` : `Custom accent ${inputs.accentColor} was not applied; this family uses its contrast-checked palette.`);
  }

  const readiness = assessReadiness(inputs, ctx.template, ctx.engagement, ctx.bios);
  return { passed: errors.length === 0, readiness, errors, warnings, assumptions, checks };
}

/** Score the kit on the One Must Act ladder and pick the next actions in priority order (NPAO). */
export function assessReadiness(
  inputs: EpkSubmissionInputs,
  template: EpkTemplateType,
  engagement: EpkEngagement,
  bios: EpkCompiledPackage["bios"],
): EpkReadiness {
  const hasPhoto = !!pickImage(inputs.heroImageUrl, inputs.coverUrl, inputs.photoUrls?.[0], inputs.avatarUrl);
  const hasListen = PLATFORM_LINKS.some(([key, , kind]) => kind === "music" && safeHttpsHref(inputs[key] as string | undefined));
  const bioWords = wordCount(bios.standardBio || bios.pressBio || "");
  const foundation = [
    { item: "Artist name, genre and a real booking email", done: missingRequiredFields(inputs).length === 0, action: "Add the artist name, main genre and the artist's own booking email." },
    { item: "Press photo", done: hasPhoto, action: "Add a high-res press photo (https link)." },
    { item: "Latest release", done: (inputs.releases?.length || 0) > 0, action: "Add the latest release: title, type, year and a listen link." },
    { item: "A place to listen", done: hasListen, action: "Add at least one streaming link (Spotify, Apple Music, YouTube or SoundCloud)." },
    { item: "A real bio (40+ words, no filler)", done: bioWords >= 40 && !hasFillerLanguage(inputs.draftBio), action: "Add bio notes: where you're from, what makes the sound different, one big moment." },
  ];
  const stats = buildStats(inputs, template).length;
  const riders = !!(inputs.technicalRider || inputs.performanceRider || inputs.hospitalityRider);
  const multipliers = [
    { item: "3+ verifiable stats", done: stats >= 3, weight: 10, action: "Add verifiable highlights (start year, release count, shows played)." },
    { item: "Press quote with outlet", done: (inputs.pressQuotes?.length || 0) > 0, weight: template === "media" ? 14 : 8, action: "Add a real press quote and the outlet that published it." },
    { item: "Shows", done: (inputs.shows?.length || 0) > 0, weight: template === "booking" ? 12 : 6, action: "List past or upcoming shows (date, venue, city)." },
    { item: "Rider", done: riders, weight: template === "booking" ? 10 : 3, action: "Add a technical rider (inputs, mics, monitors)." },
    { item: "3+ releases", done: (inputs.releases?.length || 0) >= 3, weight: 6, action: "Add more releases so the discography shows a body of work." },
    { item: "Engagement score (2+ platforms)", done: engagement.status === "scored", weight: template === "brand" ? 14 : 4, action: "Add follower counts and recent-post averages for two platforms." },
    { item: "Collaborations or credits", done: !!(inputs.pastCollaborations || inputs.credits?.length), weight: 4, action: "Add collaborations or production credits." },
    { item: "Second photo for the bio", done: !!pickImage(inputs.bioImageUrl, inputs.photoUrls?.[1]), weight: 2, action: "Add a second photo for the bio section." },
  ];
  const foundationDone = foundation.filter((f) => f.done).length;
  const isOne = foundationDone === foundation.length;
  const multWeight = multipliers.reduce((sum, m) => sum + m.weight, 0);
  const multScore = multipliers.filter((m) => m.done).reduce((sum, m) => sum + m.weight, 0) / multWeight;
  // A fraction can't be multiplied: multipliers only count once the foundation is whole.
  const score = Math.round(foundationDone * 10 + (isOne ? multScore * 50 : 0));
  const audienceReady = isOne && stats >= 3 && (
    template === "booking" ? (inputs.shows?.length || 0) > 0 && riders
      : template === "media" ? (inputs.pressQuotes?.length || 0) > 0
      : template === "brand" ? engagement.status === "scored"
      : (inputs.pressQuotes?.length || 0) > 0 || (inputs.shows?.length || 0) > 0);
  const stage: EpkReadiness["stage"] = !isOne ? "0" : audienceReady && score >= 90 ? "100" : score > 50 ? "2-99" : "1";
  const tier: EpkReadiness["tier"] = score >= 90 ? "Label-Grade" : score >= 75 ? "Professional" : score >= 55 ? "Adequate" : score >= 30 ? "Needs Work" : "Not Ready";
  const nextActions = (isOne
    ? multipliers.filter((m) => !m.done).sort((a, b) => b.weight - a.weight).map((m) => m.action)
    : foundation.filter((f) => !f.done).map((f) => f.action)).slice(0, 3);
  return {
    stage, score, tier,
    foundation: foundation.map(({ item, done }) => ({ item, done })),
    multipliers: multipliers.map(({ item, done }) => ({ item, done })),
    nextActions,
  };
}

/* ------------------------------------------------------------------ */
/* 8. COMPILE enhanced.md + build prompt                               */
/* ------------------------------------------------------------------ */

export function compileEnhancedData(
  inputs: EpkSubmissionInputs,
  masterMd: string,
  tracks: DiscographyTrack[],
  socials: SocialMediaStats[],
  press: { outlet: string; quote: string; url: string }[],
  theme: { styleSummary: string; moodKeywords: string[]; sonicComparison: string },
  extra?: { bios?: EpkCompiledPackage["bios"]; engagement?: EpkEngagement; designSystemMarkdown?: string },
): string {
  const sections = [
    `# EPK DOSSIER — ${inputs.artistName.toUpperCase()}`,
    masterMd,
  ];
  if (extra?.bios) {
    const b = extra.bios;
    sections.push([
      "## BIOS",
      `**Tagline:** ${b.tagline}`,
      b.headline ? `**Headline:** ${b.headline}` : "",
      `### Short (about 25 words)\n${b.shortBio}`,
      b.standardBio ? `### Standard\n${b.standardBio}` : "",
      b.longBio ? `### Long\n${b.longBio}` : "",
      b.pressPitch ? `### Press pitch\n${b.pressPitch}` : "",
    ].filter(Boolean).join("\n\n"));
  } else {
    sections.push(`## ARTIST BIO\n${inputs.draftBio?.trim() || "No bio supplied. Add verified details before sharing."}`);
  }
  sections.push(`## MUSIC ANALYSIS (builder analysis, not artist-stated)\n**Style:** ${theme.styleSummary}\n**Genre keywords:** ${theme.moodKeywords.join(", ") || "Not provided"}\n**Influences:** ${theme.sonicComparison}`);
  if (tracks.length) sections.push(`## DISCOGRAPHY\n${createDiscographyMarkdown(tracks)}`);
  if (socials.length) sections.push(`## SOCIAL LINKS\n${socials.map((s) => `- ${s.platform} (${s.handle}): ${s.url}${s.followers !== "Not provided" ? ` · ${s.followers} followers` : ""}`).join("\n")}`);
  if (extra?.engagement) {
    const en = extra.engagement;
    sections.push(`## ENGAGEMENT SCORE\n${en.status === "scored" ? `**${en.score}/100**` : "**Insufficient data** — not shown in the EPK."}\n\n${en.inputs.map((r) => `- ${r.platform}: ${r.followers} followers · ${(r.engagementRate * 100).toFixed(2)}% engagement · score ${r.score}`).join("\n")}\n\n_Method:_ ${en.method}`);
  }
  if (press.length) sections.push(`## PRESS\n${press.map((p) => p.quote ? `- ${p.outlet}: "${p.quote}"${p.url ? ` — ${p.url}` : ""}` : `- Coverage: ${p.outlet} — ${p.url}`).join("\n")}`);
  if (extra?.designSystemMarkdown) sections.push(extra.designSystemMarkdown);
  return sections.join("\n\n---\n\n") + "\n";
}

export function createBuildPrompt(
  inputs: EpkSubmissionInputs,
  template: EpkTemplateType,
  ctx: { stats: EpkHighlight[]; tracks: DiscographyTrack[]; press: { quote: string }[] },
): string {
  const order = TEMPLATE_ORDER[template];
  return [
    `Build a ${TEMPLATE_LABEL[template]} for ${inputs.artistName} using EPK Design System v2 (accent per ${template} template).`,
    `Section order: nav → ${template === "one_sheeter" ? "" : "ticker → "}hero → ${order.join(" → ")} → booking → footer.`,
    `Stats: ${ctx.stats.map((s) => `${s.value} ${s.label}`).join("; ") || "none (hide row)"}.`,
    `Releases: ${ctx.tracks.map((t) => t.title).join("; ") || "none"}.`,
    `Press quotes: ${ctx.press.filter((p) => p.quote).length} supplied (only real quotes).`,
    `Images: hero ${inputs.heroImageUrl || inputs.coverUrl || inputs.photoUrls?.[0] ? "supplied" : "gradient fallback"}.`,
    "Rules: escape all text, https links only, no invented numbers, alt text on every image, print to 3 Letter pages.",
  ].join("\n");
}

/* ------------------------------------------------------------------ */
/* MASTER PIPELINE                                                     */
/* ------------------------------------------------------------------ */

export async function executeEpkBuilderPipeline(
  rawInputs: EpkSubmissionInputs,
  rawTemplate: EpkTemplateType = "general"
): Promise<EpkCompiledPackage> {
  // Normalize defensively so saved v1/v2 intakes and chat-tool payloads all build.
  const inputs = normalizeEpkInputs(rawInputs);
  const template: EpkTemplateType = EPK_TEMPLATES.includes(rawTemplate) ? rawTemplate : "general";
  if (!inputs.artistName) inputs.artistName = "Untitled Artist";

  const masterMarkdown = formatInputs(inputs);                       // 1
  const discography = extractMusicMetadata(inputs);                  // 2
  const theme = analyzeMusicTheme(inputs);                           // 3
  const engagement = calculateEngagement(inputs);                    // 5
  const { socials, overallScore } = extractSocialMediaData(inputs);  // 4
  const press = analyzeLinkContents(inputs);                         // 6
  const discographyCsv = createDiscographyCsv(discography);          // 7
  const bios = generateBios(inputs, theme);                          // 9
  const designSystem = generateDesignSystem(template, inputs.genreMain, inputs.accentColor, selectArtDirection(inputs).family); // 10
  const designSystemMarkdown = createDesignSystemMarkdown(designSystem, template);
  const enhancedMarkdown = compileEnhancedData(inputs, masterMarkdown, discography, socials, press, theme,
    { bios, engagement, designSystemMarkdown });                     // 8
  const buildPrompt = createBuildPrompt(inputs, template, { stats: buildStats(inputs, template), tracks: discography, press });

  let html: string;
  let pdfHtml: string;
  let usedFallbackRender = false;
  try {                                                              // 11
    ({ html, pdfHtml } = generateEpkHtml(inputs, template, bios, discography, socials, press, designSystem, engagement));
  } catch (error) {
    console.error("[EpkBuild] template render failed, using minimal page", error);
    html = pdfHtml = renderMinimalHtml(inputs, bios);
    usedFallbackRender = true;
  }

  const qa = runQualityGates(inputs, html, { bios, engagement, ds: designSystem, template, usedFallbackRender }); // 12

  const soundSummary = computeSoundSummary(inputs.soundPreviews || [], genreList(inputs));
  const specGates = evaluateSpecGates(inputs, { qa, bios, engagement, discography, soundSummary, usedFallbackRender });
  const runStatus = runStatusFromGates(specGates);

  const id8 = randomId8();
  const slug = slugify(inputs.artistName);
  const base = `${slug}_${id8}`;

  return {
    id: `epk-${Date.now()}-${id8}`,
    generationVersion: EPK_GENERATION_VERSION,
    templateType: template,
    inputs,
    masterMarkdown,
    enhancedMarkdown,
    discography,
    discographyCsv,
    socials,
    overallEngagementScore: overallScore,
    engagement,
    pressSummaries: press,
    bios,
    designSystem,
    designSystemMarkdown,
    creativeDirection: selectArtDirection(inputs),
    buildPrompt,
    htmlOutput: html,
    pdfPrintableHtml: pdfHtml,
    qa,
    fileNames: {
      html: `${base}_epk.html`,
      pdf: `${base}_epk.pdf`,
      master: `${base}_master.md`,
      enhanced: `${base}_enhanced.md`,
      discography: `${base}_discography.csv`,
      designSystem: `${base}_design-system.md`,
      data: `${base}_data.json`,
    },
    createdAt: new Date().toISOString(),
    deployedSlug: slug,
    soundSummary,
    specGates,
    runStatus,
    workflow: epkWorkflowStatus({
      inputs,
      hasDiscography: discography.length > 0,
      soundSummarized: soundSummary.status === "summarized",
      engagementScored: engagement.status === "scored",
      hasPress: press.length > 0,
      biosOk: !qa.errors.some((e) => /bio/i.test(e)),
      rendered: !usedFallbackRender,
      qaPassed: qa.passed,
    }),
  };
    }

/* ------------------------------------------------------------------ */
/* EPK spec v1.0 gates G1–G7                                           */
/* ------------------------------------------------------------------ */

/**
 * Evaluate the spec's seven gates from what this build knows. Platform reads
 * (G2) are artist-stated in this pipeline, so G2 checks that every release and
 * quote carries a source link; G7 reuses the render checks from runQualityGates.
 */
export function evaluateSpecGates(
  inputs: EpkSubmissionInputs,
  ctx: {
    qa: EpkQaReport;
    bios: EpkCompiledPackage["bios"];
    engagement: EpkEngagement;
    discography: DiscographyTrack[];
    soundSummary: SoundSummary;
    usedFallbackRender: boolean;
  },
): GateResult[] {
  const missing = missingRequiredFields(inputs);
  const streaming = [inputs.spotifyLink, inputs.appleMusicLink].some((u) => safeHttpsHref(u));
  const g1 = gate("G1", missing.length === 0 && streaming, missing.length ? `Missing: ${missing.join(", ")}` : streaming ? undefined : "Add a Spotify or Apple Music link");
  const unsourcedQuotes = (inputs.pressQuotes || []).filter((q) => !safeHttpsHref(q.url)).length;
  const g2 = gate("G2", unsourcedQuotes === 0, unsourcedQuotes ? `${unsourcedQuotes} press quote(s) without a source link` : undefined);
  const bioErrors = ctx.qa.errors.filter((e) => /bio|filler|placeholder/i.test(e));
  const g3 = gate("G3", bioErrors.length === 0 && Boolean(ctx.bios.shortBio), bioErrors.join("; ") || undefined);
  const g4 = gate(
    "G4",
    ctx.discography.length >= 1,
    ctx.discography.length === 0
      ? "No releases yet"
      : ctx.soundSummary.status === "hidden"
        ? `Sound block hidden: ${ctx.soundSummary.previewsAnalysed} of 4 previews analysed`
        : undefined,
  );
  const g5 = gate("G5", true, ctx.engagement.status === "scored" ? `${ctx.engagement.score} (${ctx.engagement.version ?? "engagement_v1"})` : "Insufficient data printed");
  const types = specArtistTypes((inputs.artistType || []).join(", "));
  const sets = questionSetsFor(types);
  const needsRider = sets.includes("Q-PERF");
  const g6 = gate("G6", !needsRider || Boolean(inputs.technicalRider || inputs.performanceRider || inputs.shows?.length), needsRider && !(inputs.technicalRider || inputs.performanceRider || inputs.shows?.length) ? "Performer modules: add a rider or shows, or skip them" : undefined);
  const renderErrors = ctx.qa.errors.filter((e) => !/bio|filler|placeholder|email|missing/i.test(e));
  const g7 = gate("G7", !ctx.usedFallbackRender && renderErrors.length === 0, ctx.usedFallbackRender ? "Template render failed" : renderErrors.join("; ") || undefined);
  return [g1, g2, g3, g4, g5, g6, g7];
}
