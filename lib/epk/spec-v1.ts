/**
 * EPK build spec v1.0 (Patrick Diamitani, Oct 1 2026: "Artispreneur EPK —
 * Section Build Spec & Agent Implementation Plan") as pure, tested functions.
 *
 * Core rule from the spec: code decides every fact, number, order and band
 * word; the model only writes words inside fixed slots. Everything here is
 * deterministic: same inputs → same outputs. Thresholds live in one versioned
 * config (EPK_SPEC_CONFIG) whose version is printed beside results.
 */

export const EPK_SPEC_CONFIG = {
  version: "engagement_v1",
  soundVersion: "sound_summary_v1",
  minPublicCount: 1000,
  minPreviewsForSound: 4,
  feltTempoHalveAbove: 130,
  lowKeyConfidence: 0.6,
  engagement: {
    rateFor100: 0.06, // E: 6 % interactions ÷ denominator = 100
    commentRatioFor100: 0.005, // C: 0.5 % comments ÷ audience = 100
    postsFor100: 12, // K: 12 posts in 30 days = 100
    weights: { E: 0.5, C: 0.2, K: 0.2, G: 0.1 },
    minPostsLast90Days: 3,
  },
} as const;

/** Half-up rounding (the spec forbids banker's rounding). */
export function roundHalfUp(n: number): number {
  return Math.sign(n) * Math.floor(Math.abs(n) + 0.5);
}

/* ------------------------------------------------------------------ */
/* Stage 3 — Sound Summary™ (Table 7)                                   */
/* ------------------------------------------------------------------ */

export interface SoundPreview {
  title?: string;
  mode?: "major" | "minor" | null;
  keyConfidence?: number | null;
  tempoBpm?: number | null;
  brightnessHz?: number | null;
  durationSec?: number | null;
}

export interface SoundSummary {
  status: "summarized" | "hidden";
  oneLiner: string | null;
  bands: { mood?: string; tempo?: string; texture?: string; length?: string; lanes: string[] };
  medians: { feltBpm?: number; brightnessHz?: number; durationSec?: number; minorShare?: number };
  previewsAnalysed: number;
  methodNote: string;
  version: string;
}

function median(xs: number[]): number | undefined {
  if (!xs.length) return undefined;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function feltTempo(bpm: number): number {
  return bpm > EPK_SPEC_CONFIG.feltTempoHalveAbove ? bpm / 2 : bpm;
}

export function moodBand(minorShare: number): string {
  if (minorShare >= 0.7) return "minor-key";
  if (minorShare <= 0.3) return "major-key";
  return "mixed-key";
}
export function tempoBand(bpm: number): string {
  if (bpm < 80) return "slow";
  if (bpm < 100) return "mid-tempo";
  if (bpm < 120) return "upbeat";
  return "high-energy";
}
export function textureBand(hz: number): string {
  if (hz < 1500) return "dark";
  if (hz < 2500) return "warm";
  return "bright";
}
export function lengthBand(sec: number): string {
  if (sec < 120) return "compact";
  if (sec < 240) return "standard-length";
  return "extended";
}

/** Lanes: top genre tags by count, ties A–Z, max 2 in the one-liner. */
export function laneTags(tags: string[], max = 3): string[] {
  const counts = new Map<string, number>();
  for (const t of tags.map((x) => x.trim()).filter(Boolean)) counts.set(t, (counts.get(t) ?? 0) + 1);
  return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, max).map(([t]) => t);
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * "{Texture}, {Mood} {Lane1}/{Lane2} at a {Tempo} {median BPM} BPM, mostly {Length} tracks."
 * Fewer than 4 previews → hidden (Gate G4), never guessed.
 */
export function computeSoundSummary(previews: SoundPreview[], genreTags: string[] = []): SoundSummary {
  const used = previews.slice(0, 12);
  const base = { version: EPK_SPEC_CONFIG.soundVersion, previewsAnalysed: used.length };
  const methodNote = `Indicative: based on ${used.length} thirty-second preview${used.length === 1 ? "" : "s"}`;
  if (used.length < EPK_SPEC_CONFIG.minPreviewsForSound) {
    return { ...base, status: "hidden", oneLiner: null, bands: { lanes: [] }, medians: {}, methodNote };
  }
  const confident = used.filter((p) => p.mode && (p.keyConfidence ?? 0) >= EPK_SPEC_CONFIG.lowKeyConfidence);
  const minorShare = confident.length ? confident.filter((p) => p.mode === "minor").length / confident.length : undefined;
  const bpm = median(used.map((p) => p.tempoBpm).filter((x): x is number => typeof x === "number" && x > 0).map(feltTempo));
  const hz = median(used.map((p) => p.brightnessHz).filter((x): x is number => typeof x === "number" && x > 0));
  const dur = median(used.map((p) => p.durationSec).filter((x): x is number => typeof x === "number" && x > 0));
  const lanes = laneTags(genreTags);
  const bands = {
    mood: minorShare === undefined ? undefined : moodBand(minorShare),
    tempo: bpm === undefined ? undefined : tempoBand(bpm),
    texture: hz === undefined ? undefined : textureBand(hz),
    length: dur === undefined ? undefined : lengthBand(dur),
    lanes,
  };
  const bpmRounded = bpm === undefined ? undefined : roundHalfUp(bpm);
  const parts: string[] = [];
  const lead = [bands.texture && cap(bands.texture)].filter(Boolean) as string[];
  const laneText = lanes.slice(0, 2).join("/");
  const core = [bands.mood, laneText || "music"].filter(Boolean).join(" ");
  parts.push(lead.length ? `${lead[0]}, ${core}` : cap(core));
  if (bands.tempo && bpmRounded !== undefined) parts.push(`at a ${bands.tempo} ${bpmRounded} BPM`);
  let line = parts.join(" ");
  if (bands.length) line += `, mostly ${bands.length} tracks`;
  return {
    ...base,
    status: "summarized",
    oneLiner: `${line}.`,
    bands,
    medians: { feltBpm: bpmRounded, brightnessHz: hz === undefined ? undefined : roundHalfUp(hz), durationSec: dur === undefined ? undefined : roundHalfUp(dur), minorShare },
    methodNote,
  };
}

/* ------------------------------------------------------------------ */
/* Stage 4 — Engagement Score (Tables 8 & 9, formula v1)                */
/* ------------------------------------------------------------------ */

export interface PlatformEngagementInput {
  platform: string;
  /** A — subscribers / followers. */
  audience?: number;
  avgLikes?: number;
  avgComments?: number;
  avgShares?: number;
  /** Views per video / plays per track (YouTube, TikTok, SoundCloud denominators). */
  avgViews?: number;
  postsLast30Days?: number;
  postsLast90Days?: number;
  /** 30-day audience growth in percent (needs two snapshots 30 days apart). */
  growth30dPct?: number;
}

export interface PlatformEngagementScore {
  platform: string;
  audience: number;
  engagementRate: number;
  parts: { E: number; C: number | null; K: number | null; G: number | null };
  score: number;
}

export type EngagementTier = "Highly engaged" | "Engaged" | "Building" | "Emerging" | "Insufficient data";

export interface EngagementV1Result {
  status: "scored" | "insufficient_data";
  score: number | null;
  tier: EngagementTier;
  strongest: string | null;
  platforms: PlatformEngagementScore[];
  version: string;
}

const VIEW_DENOMINATOR = new Set(["youtube", "tiktok", "soundcloud"]);
const NOT_SCORED = new Set(["spotify", "apple music", "apple"]);

/** Interactions per post by platform (Table 8). */
function interactions(p: PlatformEngagementInput): number {
  const key = p.platform.toLowerCase();
  const likes = p.avgLikes ?? 0;
  const comments = p.avgComments ?? 0;
  if (key === "tiktok" || key === "soundcloud") return likes + comments + (p.avgShares ?? 0);
  return likes + comments;
}

export function scorePlatform(p: PlatformEngagementInput): PlatformEngagementScore | null {
  const key = p.platform.toLowerCase();
  if (NOT_SCORED.has(key)) return null; // reach only
  const A = p.audience ?? 0;
  if (!(A > 0)) return null;
  if (p.postsLast90Days !== undefined && p.postsLast90Days < EPK_SPEC_CONFIG.engagement.minPostsLast90Days) return null;
  const inter = interactions(p);
  if (!(inter > 0)) return null;
  const cfg = EPK_SPEC_CONFIG.engagement;
  const denom = VIEW_DENOMINATOR.has(key) && p.avgViews && p.avgViews > 0 ? p.avgViews : A;
  const rate = inter / denom;
  const E = Math.min(100, (rate / cfg.rateFor100) * 100);
  const C = p.avgComments !== undefined ? Math.min(100, (p.avgComments / A / cfg.commentRatioFor100) * 100) : null;
  const K = p.postsLast30Days !== undefined ? Math.min(100, (p.postsLast30Days / cfg.postsFor100) * 100) : null;
  const G = p.growth30dPct !== undefined ? Math.max(0, Math.min(100, 50 + 10 * p.growth30dPct)) : null;
  // Missing parts are dropped and the remaining weights renormalised
  // (the spec's "G missing → ÷ 0.9" rule, applied to every optional part).
  let num = cfg.weights.E * E;
  let den = cfg.weights.E;
  if (C !== null) { num += cfg.weights.C * C; den += cfg.weights.C; }
  if (K !== null) { num += cfg.weights.K * K; den += cfg.weights.K; }
  if (G !== null) { num += cfg.weights.G * G; den += cfg.weights.G; }
  return { platform: p.platform, audience: A, engagementRate: Number(rate.toFixed(4)), parts: { E, C, K, G }, score: num / den };
}

export function engagementTier(score: number | null): EngagementTier {
  if (score === null) return "Insufficient data";
  if (score >= 75) return "Highly engaged";
  if (score >= 50) return "Engaged";
  if (score >= 25) return "Building";
  return "Emerging";
}

/** Audience-weighted Engagement Score; < 2 platforms with data → "Insufficient data". */
export function computeEngagementV1(inputs: PlatformEngagementInput[]): EngagementV1Result {
  const platforms = inputs.map(scorePlatform).filter((x): x is PlatformEngagementScore => x !== null);
  if (platforms.length < 2) {
    return { status: "insufficient_data", score: null, tier: "Insufficient data", strongest: null, platforms, version: EPK_SPEC_CONFIG.version };
  }
  const total = platforms.reduce((s, p) => s + p.audience, 0);
  const score = roundHalfUp(platforms.reduce((s, p) => s + (p.audience / total) * p.score, 0));
  const strongest = [...platforms].sort((a, b) => b.score - a.score || a.platform.localeCompare(b.platform))[0]?.platform ?? null;
  return { status: "scored", score, tier: engagementTier(score), strongest, platforms: platforms.map((p) => ({ ...p, score: roundHalfUp(p.score) })), version: EPK_SPEC_CONFIG.version };
}

/** Fixed tier sentence (Table 9); code fills the numbers, the model never edits it. */
export function engagementSentence(artist: string, r: EngagementV1Result, view: "general" | "booking" | "media" | "brand", posts30d?: number): string | null {
  if (r.status !== "scored" || r.score === null) return null;
  const top = r.platforms.find((p) => p.platform === r.strongest);
  const topEr = top ? (top.engagementRate * 100).toFixed(1) : "0";
  switch (r.tier) {
    case "Highly engaged":
      return posts30d !== undefined
        ? `${artist}'s fans respond: ${topEr}% engagement on ${r.strongest}, with ${posts30d} posts in the last 30 days.`
        : `${artist}'s fans respond: ${topEr}% engagement on ${r.strongest}.`;
    case "Engaged":
      return `${artist}'s audience interacts consistently: ${topEr}% engagement on ${r.strongest}.`;
    case "Building":
      return `${artist} is building an active base across ${r.platforms.length} platforms.`;
    case "Emerging":
      return null; // Emerging: not printed in Booking or Brand; other views show the platform list only
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Stage 2 — storyline angle (Table 4)                                  */
/* ------------------------------------------------------------------ */

export function storylineAngle(largestAudience: number, hasVerifiedHighlightLast12Months: boolean): { angle: "Proof" | "Story and sound" | "Momentum" | "Scale"; leadWith: string } {
  if (hasVerifiedHighlightLast12Months) return { angle: "Proof", leadWith: "The highlight" };
  if (largestAudience < 1000) return { angle: "Story and sound", leadWith: "Origin + sound" };
  if (largestAudience < 50000) return { angle: "Momentum", leadWith: "Latest release + growth" };
  return { angle: "Scale", leadWith: "Audience numbers + highlights" };
}

/* ------------------------------------------------------------------ */
/* Stage 5 — artist type modules (Table 10)                             */
/* ------------------------------------------------------------------ */

export type SpecArtistType = "solo" | "band" | "dj" | "producer" | "songwriter" | "session";
export type QuestionSet = "Q-PERF" | "Q-BAND" | "Q-DJ" | "Q-PROD" | "Q-WRITE" | "Q-SESSION";

export const ARTIST_TYPE_MODULES: Record<SpecArtistType, { technicalRider: "yes" | "full" | "dj" | "optional" | "no"; hospitality: "yes" | "optional" | "no"; performanceFees: "yes" | "optional" | "day_rate" | "no"; rates: boolean; questions: QuestionSet[] }> = {
  solo: { technicalRider: "yes", hospitality: "yes", performanceFees: "yes", rates: false, questions: ["Q-PERF"] },
  band: { technicalRider: "full", hospitality: "yes", performanceFees: "yes", rates: false, questions: ["Q-PERF", "Q-BAND"] },
  dj: { technicalRider: "dj", hospitality: "yes", performanceFees: "yes", rates: false, questions: ["Q-PERF", "Q-DJ"] },
  producer: { technicalRider: "optional", hospitality: "optional", performanceFees: "optional", rates: true, questions: ["Q-PROD"] },
  songwriter: { technicalRider: "no", hospitality: "no", performanceFees: "no", rates: true, questions: ["Q-WRITE"] },
  session: { technicalRider: "optional", hospitality: "no", performanceFees: "day_rate", rates: true, questions: ["Q-SESSION"] },
};

/** Map free-text artist types ("Producer, Songwriter", "Rapper") to spec types. Union of both rows. */
export function specArtistTypes(raw: string | undefined): SpecArtistType[] {
  const t = (raw ?? "").toLowerCase();
  const out = new Set<SpecArtistType>();
  if (/band|group|duo/.test(t)) out.add("band");
  if (/\bdj\b/.test(t)) out.add("dj");
  if (/produc|beat/.test(t)) out.add("producer");
  if (/songwrit|topline|writer/.test(t)) out.add("songwriter");
  if (/session|instrumental|musician/.test(t)) out.add("session");
  if (/vocal|singer|rap|emcee|mc\b|perform|comedian/.test(t) || out.size === 0) out.add("solo");
  return Array.from(out);
}

export function questionSetsFor(types: SpecArtistType[]): QuestionSet[] {
  return Array.from(new Set(types.flatMap((t) => ARTIST_TYPE_MODULES[t].questions)));
}

/* ------------------------------------------------------------------ */
/* Gates G1–G7 (Table 13)                                               */
/* ------------------------------------------------------------------ */

export type GateId = "G1" | "G2" | "G3" | "G4" | "G5" | "G6" | "G7";
export interface GateResult {
  id: GateId;
  name: string;
  runsAfter: string;
  ok: boolean;
  onFail: string;
  detail?: string;
}

export const GATE_DEFINITIONS: Record<GateId, { name: string; runsAfter: string; onFail: string }> = {
  G1: { name: "Intake", runsAfter: "Stage 1", onFail: "needs_input with missing fields" },
  G2: { name: "Facts", runsAfter: "Platform reads", onFail: "needs_review with conflicts" },
  G3: { name: "Bio", runsAfter: "Stage 2", onFail: "Writer retry (max 3) → needs_review" },
  G4: { name: "Catalog & sound", runsAfter: "Stage 3", onFail: "Hide Sound block; continue" },
  G5: { name: "Score", runsAfter: "Stage 4", onFail: 'Print "Insufficient data"' },
  G6: { name: "Add-ons", runsAfter: "Stage 5", onFail: "needs_input" },
  G7: { name: "Render", runsAfter: "Build", onFail: "Run marked failed; files not published" },
};

export function gate(id: GateId, ok: boolean, detail?: string): GateResult {
  return { id, ...GATE_DEFINITIONS[id], ok, detail };
}

/** Overall run status from gates: G1/G6 → needs_input, G2/G3 → needs_review, G7 → failed; G4/G5 degrade gracefully. */
export function runStatusFromGates(gates: GateResult[]): "ready" | "needs_input" | "needs_review" | "failed" {
  const failed = new Set(gates.filter((g) => !g.ok).map((g) => g.id));
  if (failed.has("G7")) return "failed";
  if (failed.has("G1") || failed.has("G6")) return "needs_input";
  if (failed.has("G2") || failed.has("G3")) return "needs_review";
  return "ready";
}
