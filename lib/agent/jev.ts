/**
 * TypeSafe Jev (System One) Integration for Artispreneur Agent Backend
 *
 * Uses TypeSafe's Jev model to perform fast (<50ms), calibrated judgments
 * over user intent, material claim safety, compute sandbox requirements,
 * and Pro entitlement gates in a SINGLE parallel evaluation.
 *
 * Fail-safe contract: If TYPESAFE_API_KEY is missing, falls back to fast
 * deterministic heuristics — never throws or halts the chat stream.
 */
import { TypeSafeClient, choice, noul } from "@typesafe-ai/sdk";

export type ArtistDepartment =
  | "epk_builder"
  | "release_distribution"
  | "business_legal"
  | "promotion_pr"
  | "booking_touring"
  | "sync_licensing"
  | "content_creation"
  | "general_inquiry";

export interface JevEvaluationResult {
  department: ArtistDepartment;
  departmentConfidence: number;
  needsSandbox: boolean;
  needsSandboxProbability: number;
  hasUnverifiedClaims: boolean;
  claimsProbability: number;
  requiresPro: boolean;
  requiresProProbability: number;
  isMock: boolean;
}

let cachedClient: TypeSafeClient | null = null;

function getTypeSafeClient(): TypeSafeClient | null {
  const apiKey = process.env.TYPESAFE_API_KEY;
  if (!apiKey) return null;
  if (!cachedClient) {
    cachedClient = new TypeSafeClient({ apiKey });
  }
  return cachedClient;
}

/**
 * Heuristic fallback when TYPESAFE_API_KEY is not configured.
 */
function heuristicEvaluation(message: string, userTier: string): JevEvaluationResult {
  const lower = message.toLowerCase();

  let dept: ArtistDepartment = "general_inquiry";
  if (lower.includes("epk") || lower.includes("bio") || lower.includes("one-sheet") || lower.includes("tech rider")) {
    dept = "epk_builder";
  } else if (lower.includes("release") || lower.includes("distrokid") || lower.includes("drop") || lower.includes("distribution")) {
    dept = "release_distribution";
  } else if (lower.includes("contract") || lower.includes("split sheet") || lower.includes("llc") || lower.includes("ein") || lower.includes("legal")) {
    dept = "business_legal";
  } else if (lower.includes("press") || lower.includes("pr") || lower.includes("pitch") || lower.includes("outreach")) {
    dept = "promotion_pr";
  } else if (lower.includes("venue") || lower.includes("booking") || lower.includes("tour") || lower.includes("gig")) {
    dept = "booking_touring";
  } else if (lower.includes("sync") || lower.includes("licensing") || lower.includes("tv") || lower.includes("film") || lower.includes("stem")) {
    dept = "sync_licensing";
  } else if (lower.includes("songwriting") || lower.includes("lyrics") || lower.includes("video") || lower.includes("caption")) {
    dept = "content_creation";
  }

  const needsSandbox =
    lower.includes("pdf") ||
    lower.includes("download") ||
    lower.includes("compile") ||
    lower.includes("audio") ||
    lower.includes("stem") ||
    lower.includes("export");

  const hasClaims =
    /\b(\d+[kKmMbB]?\s*(streams?|plays?|followers?|views?))\b/i.test(message) ||
    lower.includes("billboard") ||
    lower.includes("signed to") ||
    lower.includes("featured in rolling stone");

  const requiresPro =
    lower.includes("export all") ||
    lower.includes("bulk") ||
    lower.includes("full contract") ||
    (needsSandbox && userTier === "free");

  return {
    department: dept,
    departmentConfidence: 0.85,
    needsSandbox,
    needsSandboxProbability: needsSandbox ? 0.9 : 0.1,
    hasUnverifiedClaims: hasClaims,
    claimsProbability: hasClaims ? 0.85 : 0.05,
    requiresPro,
    requiresProProbability: requiresPro ? 0.9 : 0.1,
    isMock: true,
  };
}

/**
 * Evaluate artist prompt using Jev System One model.
 */
export async function evaluateArtistIntent(
  userMessage: string,
  userTier: string = "free"
): Promise<JevEvaluationResult> {
  const client = getTypeSafeClient();

  if (!client) {
    return heuristicEvaluation(userMessage, userTier);
  }

  try {
    const response = await client.systemOne({
      state: {
        artist_prompt: userMessage,
        user_tier: userTier,
      },
      questions: {
        department: choice("Which artist business department does this user prompt belong to?", {
          epk_builder: "Electronic Press Kit, artist bios, one-sheets, tech riders, and press packages",
          release_distribution: "Song release rollouts, drop checklists, distribution setup, and royalty collection",
          business_legal: "LLC, EIN, split sheets, co-writer agreements, copyright, and business planning",
          promotion_pr: "Press outreach, music blogs, PR campaigns, newsletter drafting, and pitch sequences",
          booking_touring: "Venues, booking agents, tour routing, gig finding, and live showcases",
          sync_licensing: "TV, film, video game sync pitching, cue sheets, and sync catalog readiness",
          content_creation: "Social media video concepts, Instagram/TikTok captions, and songwriting ideas",
          general_inquiry: "General greetings, questions about Artispreneur, or unclear asks",
        }),
        needs_sandbox: noul(
          "Does fulfilling this request require executing sandboxed code, compiling a PDF/binary deliverable, analyzing an audio file, or running an external automation script?"
        ),
        has_unverified_claims: noul(
          "Does the message contain specific factual or numeric achievements (e.g. streaming statistics, chart positions, awards, major press features, festival appearances) that require source verification before printing?"
        ),
        requires_pro: noul(
          "Does this action represent a heavy, high-value enterprise feature (like bulk directory CSV export, full binding legal contract drafting, or unlimited PDF compilation) that requires a paid Pro subscription?"
        ),
      },
    });

    const answers = response.answers;

    return {
      department: (answers.department.choice as ArtistDepartment) || "general_inquiry",
      departmentConfidence: answers.department.confidence ?? 1.0,
      needsSandbox: answers.needs_sandbox.noul > 0.6,
      needsSandboxProbability: answers.needs_sandbox.noul,
      hasUnverifiedClaims: answers.has_unverified_claims.noul > 0.7,
      claimsProbability: answers.has_unverified_claims.noul,
      requiresPro: answers.requires_pro.noul > 0.65,
      requiresProProbability: answers.requires_pro.noul,
      isMock: false,
    };
  } catch (err) {
    console.warn("[typesafe-ai/jev] Fallback to heuristic evaluation:", err);
    return heuristicEvaluation(userMessage, userTier);
  }
}
