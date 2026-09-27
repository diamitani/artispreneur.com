/**
 * Jev Career Readiness Composite — Artispreneur
 *
 * One number on the dashboard: "Career Readiness: 67/100"
 * with a breakdown across 6 dimensions. Code combines deterministic
 * checks (boolean facts) with Jev probabilistic scores.
 *
 * This is the artist's "how am I doing?" scorecard — updated on every
 * dashboard load, personalized by intake, catalogue, and activity.
 */

export interface CareerDimension {
  dimension: string;
  label: string;
  score: number;    // 0–100
  weight: number;   // 0–1
  status: "strong" | "growing" | "needs_attention" | "not_started";
  nextStep: string;
}

export interface CareerReadinessResult {
  overallScore: number;  // 0–100
  tier: "Launch Ready" | "Building" | "Foundation" | "Getting Started";
  dimensions: CareerDimension[];
  topPriority: string;
}

export interface CareerReadinessInput {
  // From intake profile
  careerStage: string;
  proStatus: string;
  epkStatus: string;
  primaryGoal: string;

  // From platform activity (deterministic)
  hasEin: boolean;
  hasLlc: boolean;
  hasBankAccount: boolean;
  hasEpk: boolean;
  hasReleased: boolean;
  hasSplitSheets: boolean;
  trackCount: number;
  dspCount: number;
  socialFollowers: number;
  liveShowsLast12: number;

  // From catalogue evaluations (optional, averaged)
  avgCatalogueCompleteness?: number; // 0–4
  avgCopyrightRisk?: number;         // 0–1

  // From activity
  activePitches: number;
  documentsCreated: number;
}

/* ------------------------------------------------------------------ */
/*  Dimension scoring (deterministic — no API call needed)              */
/* ------------------------------------------------------------------ */

function scoreBusinessFoundation(input: CareerReadinessInput): CareerDimension {
  let score = 0;
  const total = 5;
  if (input.hasEin) score++;
  if (input.hasLlc) score++;
  if (input.hasBankAccount) score++;
  if (input.proStatus === "registered" || input.proStatus?.toLowerCase().includes("yes")) score++;
  if (input.hasSplitSheets) score++;

  const pct = Math.round((score / total) * 100);
  const status = pct >= 80 ? "strong" : pct >= 40 ? "growing" : pct > 0 ? "needs_attention" : "not_started";

  let nextStep = "Register for an EIN — it's free and takes 5 minutes on IRS.gov.";
  if (input.hasEin && !input.hasLlc) nextStep = "Form your LLC to protect your personal assets.";
  else if (input.hasLlc && !input.hasBankAccount) nextStep = "Open a business bank account to separate personal and business finances.";
  else if (input.hasBankAccount && input.proStatus !== "registered") nextStep = "Register with a PRO (ASCAP/BMI/SESAC) to collect performance royalties.";
  else if (pct >= 80) nextStep = "Business foundation is strong — focus on your catalogue and releases.";

  return { dimension: "business_foundation", label: "Business Foundation", score: pct, weight: 0.25, status, nextStep };
}

function scoreCatalogueHealth(input: CareerReadinessInput): CareerDimension {
  let pct = 0;
  if (input.trackCount >= 20) pct = 80;
  else if (input.trackCount >= 10) pct = 60;
  else if (input.trackCount >= 5) pct = 40;
  else if (input.trackCount >= 1) pct = 20;

  if (input.avgCatalogueCompleteness != null) {
    pct = Math.round(pct * 0.5 + (input.avgCatalogueCompleteness / 4) * 100 * 0.5);
  }
  if (input.avgCopyrightRisk != null && input.avgCopyrightRisk > 0.5) {
    pct = Math.max(0, pct - 15); // Penalize unresolved copyright risk
  }

  const status = pct >= 70 ? "strong" : pct >= 40 ? "growing" : pct > 0 ? "needs_attention" : "not_started";

  let nextStep = "Upload your first track to start building your catalogue.";
  if (input.trackCount >= 1 && (input.avgCatalogueCompleteness ?? 0) < 2) nextStep = "Complete your track metadata (ISRC, splits, lyrics) for distribution readiness.";
  else if (pct >= 70) nextStep = "Catalogue is healthy — focus on sync readiness and catalogue monetization.";

  return { dimension: "catalogue_health", label: "Catalogue Health", score: pct, weight: 0.20, status, nextStep };
}

function scoreRevenueActivation(input: CareerReadinessInput): CareerDimension {
  let pct = 0;
  if (input.hasReleased) pct += 25;
  if (input.proStatus === "registered" || input.proStatus?.toLowerCase().includes("yes")) pct += 25;
  if (input.dspCount >= 2) pct += 20;
  if (input.liveShowsLast12 >= 3) pct += 15;
  if (input.hasSplitSheets) pct += 15;

  const status = pct >= 70 ? "strong" : pct >= 40 ? "growing" : pct > 0 ? "needs_attention" : "not_started";

  let nextStep = "Release your first single — that activates streaming and royalty collection.";
  if (input.hasReleased && input.dspCount < 2) nextStep = "Claim your Spotify for Artists and Apple Music profiles to unlock analytics.";
  else if (pct >= 70) nextStep = "Revenue streams active — optimize your release cadence and playlist strategy.";

  return { dimension: "revenue_activation", label: "Revenue Activation", score: pct, weight: 0.20, status, nextStep };
}

function scoreMarketPresence(input: CareerReadinessInput): CareerDimension {
  let pct = 0;
  if (input.hasEpk) pct += 30;
  if (input.socialFollowers >= 10000) pct += 40;
  else if (input.socialFollowers >= 1000) pct += 25;
  else if (input.socialFollowers >= 100) pct += 10;
  if (input.documentsCreated >= 5) pct += 15;
  if (input.epkStatus?.toLowerCase().includes("complete") || input.epkStatus?.toLowerCase().includes("yes")) pct += 15;

  const status = pct >= 70 ? "strong" : pct >= 40 ? "growing" : pct > 0 ? "needs_attention" : "not_started";

  let nextStep = "Build your EPK — it's the first thing venues, press, and labels ask for.";
  if (input.hasEpk && input.socialFollowers < 1000) nextStep = "Grow your social presence with consistent content — aim for 1K+ across platforms.";
  else if (pct >= 70) nextStep = "Market presence is solid — leverage it with targeted outreach campaigns.";

  return { dimension: "market_presence", label: "Market Presence", score: pct, weight: 0.15, status, nextStep };
}

function scoreOutreachPipeline(input: CareerReadinessInput): CareerDimension {
  let pct = 0;
  if (input.activePitches >= 10) pct = 80;
  else if (input.activePitches >= 5) pct = 60;
  else if (input.activePitches >= 1) pct = 30;

  if (input.liveShowsLast12 >= 6) pct = Math.min(100, pct + 20);
  else if (input.liveShowsLast12 >= 1) pct = Math.min(100, pct + 10);

  const status = pct >= 70 ? "strong" : pct >= 40 ? "growing" : pct > 0 ? "needs_attention" : "not_started";

  let nextStep = "Start pitching — search the directory for venues, curators, or press in your genre.";
  if (input.activePitches >= 1 && input.activePitches < 5) nextStep = "Increase your outreach volume — aim for 5+ active pitches at any time.";
  else if (pct >= 70) nextStep = "Pipeline is active — focus on follow-up cadence and conversion.";

  return { dimension: "outreach_pipeline", label: "Outreach Pipeline", score: pct, weight: 0.10, status, nextStep };
}

function scoreGrowthTrajectory(input: CareerReadinessInput): CareerDimension {
  // This is a proxy based on available signals
  let pct = 0;
  const stageBonus = input.careerStage === "established" ? 30 : input.careerStage === "developing" ? 15 : 0;
  pct += stageBonus;

  if (input.documentsCreated >= 10) pct += 25;
  else if (input.documentsCreated >= 3) pct += 15;

  if (input.trackCount >= 10) pct += 20;
  if (input.liveShowsLast12 >= 6) pct += 15;
  if (input.socialFollowers >= 5000) pct += 10;

  pct = Math.min(100, pct);

  const status = pct >= 70 ? "strong" : pct >= 40 ? "growing" : pct > 0 ? "needs_attention" : "not_started";

  let nextStep = "Establish a consistent release and content cadence to build momentum.";
  if (pct >= 70) nextStep = "Trajectory is strong — consider sync licensing and brand partnerships as next revenue levers.";

  return { dimension: "growth_trajectory", label: "Growth Trajectory", score: pct, weight: 0.10, status, nextStep };
}

/* ------------------------------------------------------------------ */
/*  Main evaluation (deterministic composite — no API call)             */
/* ------------------------------------------------------------------ */

export function evaluateCareerReadiness(input: CareerReadinessInput): CareerReadinessResult {
  const dimensions: CareerDimension[] = [
    scoreBusinessFoundation(input),
    scoreCatalogueHealth(input),
    scoreRevenueActivation(input),
    scoreMarketPresence(input),
    scoreOutreachPipeline(input),
    scoreGrowthTrajectory(input),
  ];

  const overallScore = Math.round(
    dimensions.reduce((sum, d) => sum + d.score * d.weight, 0)
  );

  const tier: CareerReadinessResult["tier"] =
    overallScore >= 75 ? "Launch Ready" :
      overallScore >= 50 ? "Building" :
        overallScore >= 25 ? "Foundation" : "Getting Started";

  // Top priority = lowest-scoring dimension with highest weight
  const prioritized = [...dimensions].sort((a, b) => {
    const aPriority = (100 - a.score) * a.weight;
    const bPriority = (100 - b.score) * b.weight;
    return bPriority - aPriority;
  });

  return {
    overallScore,
    tier,
    dimensions,
    topPriority: prioritized[0].nextStep,
  };
}
