/**
 * Jev Deliverable Quality Gate — Artispreneur
 *
 * Pre-flight check on every document deliverable (EPK, bio, press release,
 * pitch email, social content, rollout plan) before it reaches the artist.
 *
 * This is the taste gate: ensures outputs meet industry standard, not AI slop.
 * The quality dimensions are calibrated to what labels, venues, press, and
 * brand contacts actually evaluate when they receive artist materials.
 *
 * Fail-safe: TYPESAFE_API_KEY missing → fast deterministic heuristics.
 */

import { TypeSafeClient, choice, noul, score } from "@typesafe-ai/sdk";

let cachedClient: TypeSafeClient | null = null;

function getTypeSafeClient(): TypeSafeClient | null {
  const apiKey = process.env.TYPESAFE_API_KEY;
  if (!apiKey) return null;
  if (!cachedClient) cachedClient = new TypeSafeClient({ apiKey });
  return cachedClient;
}

/* ------------------------------------------------------------------ */
/*  Types                                                               */
/* ------------------------------------------------------------------ */

export type DeliverableType =
  | "epk"
  | "bio"
  | "press_release"
  | "pitch_email"
  | "social_content"
  | "rollout_plan"
  | "split_sheet"
  | "business_plan"
  | "target_list"
  | "newsletter";

export type QualityTier = "Label-Grade" | "Professional" | "Adequate" | "Needs Work" | "Not Ready";

export interface QualityGateResult {
  tier: QualityTier;
  professionalismScore: number;   // 0–1
  brandConsistency: boolean;
  brandConsistencyProbability: number;
  factuallyClean: boolean;
  factuallyCleanProbability: number;
  industryReady: boolean;
  industryReadyProbability: number;
  improvements: string[];
  passesGate: boolean;  // true if tier is Professional or above
  isMock: boolean;
}

/* ------------------------------------------------------------------ */
/*  Anti-slop rules (deterministic quality markers)                     */
/* ------------------------------------------------------------------ */

const SLOP_MARKERS = [
  { pattern: /\b(delve|tapestry|landscape|leverage|synerg|game.?chang|cutting.?edge|world.?class|state.?of.?the.?art)\b/gi, label: "AI filler language" },
  { pattern: /\b(passionate|dedicated|talented|amazing|incredible|phenomenal|extraordinary)\b/gi, label: "Empty superlatives" },
  { pattern: /\[.*?(INSERT|YOUR|PLACEHOLDER|TBD|TODO).*?\]/gi, label: "Unresolved placeholders" },
  { pattern: /\b(as an AI|I'm an AI|language model)\b/gi, label: "AI self-reference leaked" },
  { pattern: /(.{20,})\1/g, label: "Repeated content block" },
];

const QUALITY_MARKERS: Record<DeliverableType, { required: string[]; forbidden: string[] }> = {
  epk: {
    required: ["artist name", "genre", "contact", "music link"],
    forbidden: ["placeholder", "[INSERT", "TBD"],
  },
  bio: {
    required: ["artist name"],
    forbidden: ["placeholder", "[INSERT", "TBD", "passionate about music"],
  },
  press_release: {
    required: ["FOR IMMEDIATE RELEASE", "contact", "date"],
    forbidden: ["placeholder", "[INSERT"],
  },
  pitch_email: {
    required: ["subject line", "call to action"],
    forbidden: ["placeholder", "Dear Sir/Madam"],
  },
  social_content: {
    required: [],
    forbidden: ["placeholder", "[INSERT"],
  },
  rollout_plan: {
    required: ["timeline", "date"],
    forbidden: ["placeholder", "TBD"],
  },
  split_sheet: {
    required: ["song title", "writer", "percentage", "100%"],
    forbidden: ["placeholder"],
  },
  business_plan: {
    required: ["revenue", "goal", "timeline"],
    forbidden: ["placeholder", "[INSERT"],
  },
  target_list: {
    required: ["name"],
    forbidden: ["placeholder", "Example Venue"],
  },
  newsletter: {
    required: ["subject line"],
    forbidden: ["placeholder", "[INSERT"],
  },
};

/* ------------------------------------------------------------------ */
/*  Heuristic fallback                                                  */
/* ------------------------------------------------------------------ */

function heuristicEvaluation(
  type: DeliverableType,
  content: string,
  _artistName?: string
): QualityGateResult {
  const lower = content.toLowerCase();
  const improvements: string[] = [];
  let qualityScore = 4; // start at max, deduct

  // Check slop markers
  for (const marker of SLOP_MARKERS) {
    const matches = content.match(marker.pattern);
    if (matches && matches.length > 0) {
      improvements.push(`Remove ${marker.label}: found ${matches.length} instance(s)`);
      qualityScore -= 0.5;
    }
  }

  // Check required content
  const markers = QUALITY_MARKERS[type] || QUALITY_MARKERS.bio;
  for (const req of markers.required) {
    if (!lower.includes(req.toLowerCase())) {
      improvements.push(`Missing required element: ${req}`);
      qualityScore -= 0.7;
    }
  }

  // Check forbidden content
  for (const forbid of markers.forbidden) {
    if (lower.includes(forbid.toLowerCase())) {
      improvements.push(`Contains forbidden element: "${forbid}" — resolve before sending`);
      qualityScore -= 1;
    }
  }

  // Length check
  if (content.length < 200 && type !== "social_content") {
    improvements.push("Content seems too short for this deliverable type");
    qualityScore -= 0.5;
  }

  // Formatting check
  if (type !== "social_content" && !content.includes("#") && !content.includes("**")) {
    improvements.push("Add formatting (headings, bold) for professional scannability");
    qualityScore -= 0.3;
  }

  qualityScore = Math.max(0, Math.min(4, qualityScore));
  const professionalism = qualityScore / 4;
  const tier: QualityTier =
    qualityScore >= 3.5 ? "Label-Grade" :
      qualityScore >= 2.5 ? "Professional" :
        qualityScore >= 1.5 ? "Adequate" :
          qualityScore >= 0.5 ? "Needs Work" : "Not Ready";

  return {
    tier,
    professionalismScore: professionalism,
    brandConsistency: true,
    brandConsistencyProbability: 0.7,
    factuallyClean: !lower.includes("[insert") && !lower.includes("placeholder"),
    factuallyCleanProbability: 0.8,
    industryReady: qualityScore >= 2.5,
    industryReadyProbability: professionalism,
    improvements,
    passesGate: qualityScore >= 2.5,
    isMock: true,
  };
}

/* ------------------------------------------------------------------ */
/*  Jev System One evaluation                                           */
/* ------------------------------------------------------------------ */

export async function evaluateDeliverableQuality(
  type: DeliverableType,
  content: string,
  artistName?: string
): Promise<QualityGateResult> {
  const client = getTypeSafeClient();
  if (!client) return heuristicEvaluation(type, content, artistName);

  // Run deterministic checks first (always)
  const deterministicResult = heuristicEvaluation(type, content, artistName);

  try {
    const response = await client.systemOne({
      state: {
        deliverable_type: type,
        content: content.slice(0, 4000), // Keep state manageable
        artist_name: artistName || "Unknown",
      },
      questions: {
        professionalism: score(
          "How professionally written is this music industry deliverable? Judge by clarity, specificity, appropriate tone, and formatting.",
          [
            "Not ready: placeholder content, AI filler language, generic and impersonal",
            "Needs work: some real content but vague, unscannable, or uses hype language",
            "Adequate: factual and clear but lacks the polish of professional materials",
            "Professional: well-structured, specific, scannable, appropriate industry voice",
            "Label-grade: indistinguishable from materials produced by a top management team",
          ]
        ),
        brand_voice: noul(
          "Does this document maintain a consistent, authentic voice that sounds like it was written for a specific artist, not a generic template?",
          {
            true: "The writing has a distinct voice, refers to specific facts about the artist, and avoids generic filler",
            false: "The writing is generic, could describe any artist, or uses AI-typical language patterns",
          }
        ),
        factually_clean: noul(
          "Is this document free of unverified claims, placeholder text, fabricated statistics, and AI self-references?",
          {
            true: "All claims appear grounded, no placeholders, no invented statistics",
            false: "Contains suspicious statistics, placeholder brackets, or unverified claims",
          }
        ),
        industry_ready: noul(
          "If this document were sent to a venue booker, playlist curator, press contact, or label A&R, would it be taken seriously?",
          {
            true: "Professional enough that the recipient would engage with the content",
            false: "The recipient would likely dismiss it as amateur or AI-generated",
          }
        ),
      },
    });

    const answers = response.answers;
    const profScore = Math.min(1, answers.professionalism.score / 4);
    const tier: QualityTier =
      answers.professionalism.score >= 3.5 ? "Label-Grade" :
        answers.professionalism.score >= 2.5 ? "Professional" :
          answers.professionalism.score >= 1.5 ? "Adequate" :
            answers.professionalism.score >= 0.5 ? "Needs Work" : "Not Ready";

    // Merge Jev improvements with deterministic ones (no duplicates)
    const improvements = [...deterministicResult.improvements];
    if (!answers.brand_voice.noul || answers.brand_voice.noul < 0.6) {
      improvements.push("Strengthen the artist's unique voice — this reads too generic");
    }
    if (!answers.factually_clean.noul || answers.factually_clean.noul < 0.7) {
      improvements.push("Verify all claims and remove any placeholder content");
    }
    if (!answers.industry_ready.noul || answers.industry_ready.noul < 0.6) {
      improvements.push("Raise professionalism to industry-standard before sending");
    }

    return {
      tier,
      professionalismScore: profScore,
      brandConsistency: answers.brand_voice.noul > 0.6,
      brandConsistencyProbability: answers.brand_voice.noul,
      factuallyClean: answers.factually_clean.noul > 0.7,
      factuallyCleanProbability: answers.factually_clean.noul,
      industryReady: answers.industry_ready.noul > 0.6,
      industryReadyProbability: answers.industry_ready.noul,
      improvements,
      passesGate: answers.professionalism.score >= 2.5 && answers.factually_clean.noul > 0.6,
      isMock: false,
    };
  } catch (err) {
    console.warn("[jev/quality] Fallback to heuristic:", err);
    return deterministicResult;
  }
}
