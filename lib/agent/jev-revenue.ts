/**
 * Jev Revenue Pathway Engine — Artispreneur
 *
 * Evaluates 8 deterministic music-industry revenue pathways in a single
 * parallel System One request. Code normalizes scores, applies career-stage
 * weights, and returns a ranked list of concrete next steps.
 *
 * The music industry is clear-cut: register → collect → promote → perform →
 * license → sell. This module scores how ready each artist is for every path.
 *
 * Fail-safe: TYPESAFE_API_KEY missing → fast deterministic heuristics.
 */

import { TypeSafeClient, score } from "@typesafe-ai/sdk";

/* ------------------------------------------------------------------ */
/*  Shared Jev client (singleton, lazy)                                */
/* ------------------------------------------------------------------ */

let cachedClient: TypeSafeClient | null = null;

function getTypeSafeClient(): TypeSafeClient | null {
  const apiKey = process.env.TYPESAFE_API_KEY;
  if (!apiKey) return null;
  if (!cachedClient) {
    cachedClient = new TypeSafeClient({ apiKey });
  }
  return cachedClient;
}

/* ------------------------------------------------------------------ */
/*  Types                                                               */
/* ------------------------------------------------------------------ */

export type RevenuePathway =
  | "royalties"
  | "streaming"
  | "live_performance"
  | "sync_licensing"
  | "brand_deals"
  | "publishing"
  | "catalogue_sale"
  | "merch_dtc";

export interface PathwayScore {
  pathway: RevenuePathway;
  label: string;
  readiness: number; // 0–1 normalized
  rawScore: number;  // 0–4 raw Jev score
  urgency: "Critical" | "High" | "Medium" | "Low";
  nextStep: string;
}

export interface RevenuePathwayResult {
  pathways: PathwayScore[];
  compositeReadiness: number; // 0–100 weighted overall
  topPathway: RevenuePathway;
  isMock: boolean;
}

/* ------------------------------------------------------------------ */
/*  Artist context shape (subset of intake + catalogue state)           */
/* ------------------------------------------------------------------ */

export interface RevenueContext {
  careerStage: string;
  genre: string;
  proStatus: string;       // "registered" | "not_registered" | "unknown"
  trackCount: number;
  hasEin: boolean;
  hasLlc: boolean;
  hasBankAccount: boolean;
  hasEpk: boolean;
  hasReleased: boolean;
  hasSplitSheets: boolean;
  dspPresence: string[];   // e.g. ["spotify", "apple_music"]
  socialFollowers: number; // approximate total
  liveShowsLast12: number;
  primaryGoal: string;
}

/* ------------------------------------------------------------------ */
/*  Career-stage weighted scoring                                       */
/* ------------------------------------------------------------------ */

const STAGE_WEIGHTS: Record<string, Record<RevenuePathway, number>> = {
  emerging: {
    royalties: 0.25,
    streaming: 0.10,
    live_performance: 0.15,
    sync_licensing: 0.05,
    brand_deals: 0.02,
    publishing: 0.25,
    catalogue_sale: 0.03,
    merch_dtc: 0.15,
  },
  developing: {
    royalties: 0.20,
    streaming: 0.15,
    live_performance: 0.15,
    sync_licensing: 0.10,
    brand_deals: 0.05,
    publishing: 0.15,
    catalogue_sale: 0.05,
    merch_dtc: 0.15,
  },
  established: {
    royalties: 0.15,
    streaming: 0.15,
    live_performance: 0.10,
    sync_licensing: 0.15,
    brand_deals: 0.10,
    publishing: 0.10,
    catalogue_sale: 0.15,
    merch_dtc: 0.10,
  },
};

function getWeights(stage: string): Record<RevenuePathway, number> {
  return STAGE_WEIGHTS[stage] || STAGE_WEIGHTS.developing;
}

/* ------------------------------------------------------------------ */
/*  Deterministic next-step lookup                                      */
/* ------------------------------------------------------------------ */

function nextStepForPathway(pathway: RevenuePathway, ctx: RevenueContext): string {
  switch (pathway) {
    case "royalties":
      if (ctx.proStatus !== "registered") return "Register with a PRO (ASCAP, BMI, or SESAC) — $0 to start.";
      return "Register your unreleased tracks with your PRO to claim performance royalties.";
    case "streaming":
      if (!ctx.hasReleased) return "Set up your distributor (DistroKid, TuneCore, CD Baby) and release your first single.";
      if (ctx.dspPresence.length < 2) return "Claim your Spotify for Artists and Apple Music for Artists profiles.";
      return "Build a pre-save campaign and pitch editorial playlists 7+ days before your next drop.";
    case "live_performance":
      if (!ctx.hasEpk) return "Build your EPK — venues won't book without one.";
      if (ctx.liveShowsLast12 < 3) return "Search the directory for venues in your city that book your genre.";
      return "Plan a 4–6 date regional mini tour using directory venue data.";
    case "sync_licensing":
      if (!ctx.hasSplitSheets) return "Complete split sheets for all co-written tracks before pitching sync.";
      return "Prepare stems and instrumental versions for your top 3 sync-ready tracks.";
    case "brand_deals":
      if (ctx.socialFollowers < 1000) return "Build audience proof: grow to 1K+ across platforms before brand outreach.";
      return "Build a partnerships EPK with audience demographics and activation formats.";
    case "publishing":
      if (ctx.proStatus !== "registered") return "Register with a PRO first — publishing administration requires it.";
      if (!ctx.hasSplitSheets) return "Create split sheet agreements for every co-written track.";
      return "Explore sub-publishing or publishing admin deals to collect international royalties.";
    case "catalogue_sale":
      if (ctx.trackCount < 10) return "Build your catalogue to 10+ tracks before considering catalogue valuation.";
      return "Audit your catalogue metadata completeness — clean metadata = higher valuation.";
    case "merch_dtc":
      if (!ctx.hasEpk) return "Establish your visual brand identity first (logo, colors, brand guidelines).";
      return "Design 3 merch items and set up a print-on-demand storefront (Printful/Printify).";
  }
}

function urgencyForScore(raw: number): "Critical" | "High" | "Medium" | "Low" {
  if (raw >= 3.0) return "Critical";
  if (raw >= 2.0) return "High";
  if (raw >= 1.0) return "Medium";
  return "Low";
}

/* ------------------------------------------------------------------ */
/*  Heuristic fallback                                                  */
/* ------------------------------------------------------------------ */

function heuristicEvaluation(ctx: RevenueContext): RevenuePathwayResult {
  const weights = getWeights(ctx.careerStage);
  const scores: Record<RevenuePathway, number> = {
    royalties: ctx.proStatus === "registered" ? 3 : 1,
    streaming: ctx.hasReleased ? (ctx.dspPresence.length >= 2 ? 3 : 2) : 0.5,
    live_performance: ctx.hasEpk ? (ctx.liveShowsLast12 >= 3 ? 3 : 2) : 1,
    sync_licensing: ctx.hasSplitSheets && ctx.trackCount >= 5 ? 2.5 : 0.5,
    brand_deals: ctx.socialFollowers >= 5000 ? 2 : ctx.socialFollowers >= 1000 ? 1 : 0.3,
    publishing: ctx.proStatus === "registered" && ctx.hasSplitSheets ? 2.5 : 0.5,
    catalogue_sale: ctx.trackCount >= 20 ? 2 : ctx.trackCount >= 10 ? 1 : 0.2,
    merch_dtc: ctx.hasEpk ? 2 : 0.5,
  };

  const pathways: PathwayScore[] = (Object.keys(scores) as RevenuePathway[]).map((p) => ({
    pathway: p,
    label: PATHWAY_LABELS[p],
    readiness: Math.min(1, scores[p] / 4),
    rawScore: scores[p],
    urgency: urgencyForScore(scores[p]),
    nextStep: nextStepForPathway(p, ctx),
  }));

  // Apply weights and sort
  pathways.sort((a, b) => {
    const wa = a.readiness * weights[a.pathway];
    const wb = b.readiness * weights[b.pathway];
    return wb - wa;
  });

  const compositeReadiness = Math.round(
    pathways.reduce((sum, p) => sum + p.readiness * weights[p.pathway] * 100, 0)
  );

  return {
    pathways,
    compositeReadiness: Math.min(100, compositeReadiness),
    topPathway: pathways[0].pathway,
    isMock: true,
  };
}

/* ------------------------------------------------------------------ */
/*  Labels                                                              */
/* ------------------------------------------------------------------ */

const PATHWAY_LABELS: Record<RevenuePathway, string> = {
  royalties: "Royalty Collection",
  streaming: "Streaming Growth",
  live_performance: "Live Performance",
  sync_licensing: "Sync Licensing",
  brand_deals: "Brand Partnerships",
  publishing: "Publishing Administration",
  catalogue_sale: "Catalogue Valuation",
  merch_dtc: "Merch & Direct-to-Consumer",
};

/* ------------------------------------------------------------------ */
/*  Jev System One evaluation                                           */
/* ------------------------------------------------------------------ */

export async function evaluateRevenuePathways(
  ctx: RevenueContext
): Promise<RevenuePathwayResult> {
  const client = getTypeSafeClient();
  if (!client) return heuristicEvaluation(ctx);

  try {
    const response = await client.systemOne({
      state: {
        career_stage: ctx.careerStage,
        genre: ctx.genre,
        pro_status: ctx.proStatus,
        track_count: ctx.trackCount,
        has_business_entity: ctx.hasEin || ctx.hasLlc,
        has_bank_account: ctx.hasBankAccount,
        has_epk: ctx.hasEpk,
        has_released_music: ctx.hasReleased,
        has_split_sheets: ctx.hasSplitSheets,
        dsp_platforms: ctx.dspPresence,
        social_followers_approx: ctx.socialFollowers,
        live_shows_last_12_months: ctx.liveShowsLast12,
        primary_goal: ctx.primaryGoal,
      },
      questions: {
        royalties: score(
          "How ready is this artist to collect all owed performance and mechanical royalties?",
          [
            "Not started: no PRO registration, no knowledge of royalty types",
            "Foundation: PRO registered but works not registered, no mechanical collection",
            "Partial: some works registered, missing SoundExchange or MLC",
            "Strong: all released works registered with PRO, SoundExchange, and MLC",
            "Complete: fully registered, international sub-publishing, quarterly review cadence",
          ]
        ),
        streaming: score(
          "How well positioned is this artist to grow streaming revenue?",
          [
            "Pre-release: no music distributed to DSPs yet",
            "Early: first release out, minimal DSP profile optimization",
            "Growing: consistent releases, claimed profiles, basic playlist pitching",
            "Established: strong release cadence, editorial playlist access, fan engagement",
            "Scaled: major DSP partnerships, algorithmic traction, touring-level streaming",
          ]
        ),
        live_performance: score(
          "How ready is this artist to earn revenue from live performances?",
          [
            "No EPK or booking materials prepared",
            "EPK exists but no active booking outreach",
            "Booking locally, small venues, building draw",
            "Regular bookings, regional touring, professional rider",
            "National/international touring, festival circuit, guarantee-level bookings",
          ]
        ),
        sync_licensing: score(
          "How eligible is this artist's catalogue for TV/film/ad sync licensing?",
          [
            "Not ready: unclear rights, no stems, incomplete metadata",
            "Foundation: rights clear but no stems or instrumental versions prepared",
            "Prepared: stems available, clean metadata, split sheets signed",
            "Active: registered with sync agencies, one-sheets per track, pitching",
            "Scaled: sync placements earned, music supervisor relationships, stem library",
          ]
        ),
        brand_deals: score(
          "How ready is this artist for brand partnership revenue?",
          [
            "No measurable audience or brand-facing materials",
            "Growing audience but no partnerships EPK or rate card",
            "Audience proof exists, some brand interest or micro-partnerships",
            "Active brand partnerships, media kit with demographics",
            "Major brand deals, agency representation, scalable activations",
          ]
        ),
        publishing: score(
          "How well is this artist's publishing administration set up?",
          [
            "No PRO registration, no copyright registration",
            "PRO registered but no work registrations or publishing admin",
            "Works registered, split sheets on file, basic collection",
            "Publishing admin deal or self-admin with international collection",
            "Full publishing administration, sub-publishing, catalogue monetized globally",
          ]
        ),
        catalogue_sale: score(
          "How ready is this artist's catalogue for valuation or sale?",
          [
            "Fewer than 10 tracks, incomplete metadata",
            "10+ tracks but inconsistent metadata and unclear revenue history",
            "Clean metadata, verified splits, some revenue history",
            "50+ tracks, consistent revenue, clean chain of title",
            "Institutional-grade catalogue: audited, fully administered, revenue-optimized",
          ]
        ),
        merch_dtc: score(
          "How ready is this artist to earn revenue from merchandise and direct-to-consumer sales?",
          [
            "No visual brand identity or fan engagement metrics",
            "Brand identity exists but no merch designs or storefront",
            "Merch designed, storefront set up, initial sales",
            "Active merch line, fulfillment partner, consistent sales",
            "Scaled DTC operation, tour merch, fan loyalty program",
          ]
        ),
      },
    });

    const weights = getWeights(ctx.careerStage);
    const answers = response.answers;
    const pathwayKeys: RevenuePathway[] = [
      "royalties", "streaming", "live_performance", "sync_licensing",
      "brand_deals", "publishing", "catalogue_sale", "merch_dtc",
    ];

    const pathways: PathwayScore[] = pathwayKeys.map((p) => {
      const raw = answers[p].score;
      return {
        pathway: p,
        label: PATHWAY_LABELS[p],
        readiness: Math.min(1, raw / 4),
        rawScore: raw,
        urgency: urgencyForScore(raw),
        nextStep: nextStepForPathway(p, ctx),
      };
    });

    pathways.sort((a, b) => {
      const wa = a.readiness * weights[a.pathway];
      const wb = b.readiness * weights[b.pathway];
      return wb - wa;
    });

    const compositeReadiness = Math.round(
      pathways.reduce((sum, p) => sum + p.readiness * weights[p.pathway] * 100, 0)
    );

    return {
      pathways,
      compositeReadiness: Math.min(100, compositeReadiness),
      topPathway: pathways[0].pathway,
      isMock: false,
    };
  } catch (err) {
    console.warn("[jev/revenue] Fallback to heuristic:", err);
    return heuristicEvaluation(ctx);
  }
}
