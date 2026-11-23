/**
 * Catana TypeSafe AI Integration (System One / Jev)
 *
 * Implements high-speed (<50ms), calibrated judgments over music catalogue assets:
 * 1. Completeness score (0-4 rubric mapped to 0-100%)
 * 2. Copyright & sample clearance inconsistency risk
 * 3. Unclaimed PRO royalties opportunity detection
 * 4. Canonical DDEX-compliant genre categorization
 * 5. Sync licensing placement suitability
 *
 * Fail-safe contract: If TYPESAFE_API_KEY is missing, falls back to fast
 * deterministic heuristics — never throws or halts the catalogue pipeline.
 */

import { TypeSafeClient, choice, noul, score } from "@typesafe-ai/sdk";
import { generateObject } from "ai";
import { createGateway } from "@ai-sdk/gateway";
import { z } from "zod";

export interface CatanaCollaboratorSplit {
  name: string;
  role: string;
  publishing: number; // percentage 0-100
  master: number;     // percentage 0-100
  proAffiliation?: string;
  signed?: boolean;
}

export interface CatanaTrackEvaluationInput {
  title: string;
  artist: string;
  isrc?: string | null;
  lyrics?: string | null;
  hasAudioFile: boolean;
  audioFormat?: string | null;
  bpm?: number | null;
  musicalKey?: string | null;
  genre?: string | null;
  splits: CatanaCollaboratorSplit[];
  dspLinks?: Record<string, string>;
  hasSampleNotes?: string | null;
  status: "draft" | "unreleased" | "released";
}

export interface CatanaTrackEvaluationResult {
  completenessRating: number;        // 0 to 4
  completenessScorePercent: number;  // 0 to 100
  completenessTier: string;
  copyrightRiskProbability: number;
  hasCopyrightRisk: boolean;
  proClaimingOpportunityProbability: number;
  hasProOpportunity: boolean;
  primaryGenre: string;
  syncSuitability: number;
  isSyncReady: boolean;
  recommendations: string[];
  isMock: boolean;
  rightsStatus?: "unverified";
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
 * Deterministic heuristic fallback when TYPESAFE_API_KEY is not set.
 */
function heuristicEvaluation(input: CatanaTrackEvaluationInput): CatanaTrackEvaluationResult {
  let scorePoints = 0;
  const recommendations: string[] = [];

  // Title & Artist
  if (input.title.trim().length > 0 && input.artist.trim().length > 0) scorePoints += 15;
  // Audio File
  if (input.hasAudioFile) scorePoints += 25;
  else recommendations.push("Upload master audio file (WAV or 320kbps MP3) to complete the catalog entry.");

  // ISRC Code
  if (input.isrc && /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/i.test(input.isrc.replace(/-/g, ""))) {
    scorePoints += 20;
  } else {
    recommendations.push("Assign a valid 12-character ISRC code for streaming discography sync.");
  }

  // Splits Calculation
  const pubSum = input.splits.reduce((acc, s) => acc + (s.publishing || 0), 0);
  const masterSum = input.splits.reduce((acc, s) => acc + (s.master || 0), 0);
  const splitsClean = Math.abs(pubSum - 100) < 0.1 && Math.abs(masterSum - 100) < 0.1;

  if (splitsClean && input.splits.length > 0) {
    scorePoints += 20;
  } else {
    recommendations.push(
      `Split allocations must total exactly 100% (currently Publishing: ${pubSum}%, Masters: ${masterSum}%).`
    );
  }

  // Lyrics & Musical Details
  if (input.lyrics && input.lyrics.trim().length > 20) scorePoints += 10;
  else recommendations.push("Add transcribed lyrics to boost discovery and sync licensing suitability.");

  if (input.bpm && input.bpm > 40 && input.bpm < 240) scorePoints += 5;
  if (input.musicalKey) scorePoints += 5;

  const completenessRating = Math.min(4, Math.max(0, (scorePoints / 100) * 4));
  const completenessTiers = ["Barebones", "Draft", "Standard", "Sync-Ready", "Label-Grade"];
  const completenessTier = completenessTiers[Math.round(completenessRating)] || "Standard";

  const hasUnclearedSamples = Boolean(
    input.hasSampleNotes &&
    (input.hasSampleNotes.toLowerCase().includes("sample") ||
      input.hasSampleNotes.toLowerCase().includes("uncleared") ||
      input.hasSampleNotes.toLowerCase().includes("remix"))
  );

  const hasCopyrightRisk = !splitsClean || hasUnclearedSamples;
  if (hasUnclearedSamples) {
    recommendations.push("Track mentions external samples: execute sample clearance license before public distribution.");
  }

  const hasDspLinks = Boolean(input.dspLinks && Object.keys(input.dspLinks).length > 0);
  const hasProOpportunity = (input.status === "released" || hasDspLinks) && input.splits.some((s) => !s.proAffiliation);
  if (hasProOpportunity) {
    recommendations.push("Review the released track's PRO and mechanical registrations. Missing affiliation details do not establish unclaimed royalties.");
  }

  const isSyncReady = scorePoints >= 80 && !hasCopyrightRisk;

  // Use provided genre or sensible default
  const primaryGenre = input.genre || "";

  return {
    completenessRating,
    completenessScorePercent: scorePoints,
    completenessTier,
    copyrightRiskProbability: hasCopyrightRisk ? 0.85 : 0.1,
    hasCopyrightRisk,
    proClaimingOpportunityProbability: hasProOpportunity ? 0.75 : 0.15,
    hasProOpportunity,
    primaryGenre,
    syncSuitability: isSyncReady ? 0.9 : 0.3,
    isSyncReady,
    recommendations,
    isMock: true,
  };
}

/**
 * Evaluates track metadata completeness using Vercel AI Gateway structured output
 * when TYPESAFE_API_KEY is not set.
 */
async function evaluateViaAiGateway(
  input: CatanaTrackEvaluationInput,
  apiKey: string
): Promise<CatanaTrackEvaluationResult> {
  const gateway = createGateway({ apiKey });
  const schema = z.object({
    completenessRating: z
      .number()
      .min(0)
      .max(4)
      .describe("0=Barebones, 1=Draft, 2=Standard, 3=Sync-Ready, 4=Label-Grade"),
    completenessTier: z.enum(["Barebones", "Draft", "Standard", "Sync-Ready", "Label-Grade"]),
    copyrightRiskProbability: z.number().min(0).max(1),
    hasCopyrightRisk: z.boolean(),
    proClaimingOpportunityProbability: z.number().min(0).max(1),
    hasProOpportunity: z.boolean(),
    primaryGenre: z.string(),
    syncSuitability: z.number().min(0).max(1),
    isSyncReady: z.boolean(),
    recommendations: z.array(z.string()),
  });

  const prompt = `You are a music industry rights and metadata auditing engine (DDEX standard). Evaluate this track record:
Title: ${input.title}
Artist: ${input.artist}
Genre: ${input.genre || "Unknown"}
ISRC: ${input.isrc || "Missing"}
Has Audio Master: ${input.hasAudioFile} (format: ${input.audioFormat || "N/A"})
BPM: ${input.bpm || "Unknown"}
Key: ${input.musicalKey || "Unknown"}
Lyrics Present: ${Boolean(input.lyrics && input.lyrics.length > 20)}
Splits: ${JSON.stringify(input.splits)}
DSP Links: ${JSON.stringify(input.dspLinks || {})}
Sample Notes: ${input.hasSampleNotes || "None"}
Status: ${input.status}
`;

  const { object } = await generateObject({
    model: gateway("openai/gpt-4o-mini"),
    schema,
    prompt,
  });

  const completenessScorePercent = Math.min(100, Math.round((object.completenessRating / 4) * 100));

  return {
    completenessRating: object.completenessRating,
    completenessScorePercent,
    completenessTier: object.completenessTier,
    copyrightRiskProbability: object.copyrightRiskProbability,
    hasCopyrightRisk: object.hasCopyrightRisk,
    proClaimingOpportunityProbability: object.proClaimingOpportunityProbability,
    hasProOpportunity: object.hasProOpportunity,
    primaryGenre: object.primaryGenre,
    syncSuitability: object.syncSuitability,
    isSyncReady: object.isSyncReady,
    recommendations: object.recommendations,
    isMock: false,
  };
}

/**
 * Evaluates track metadata completeness, rights risks, and sync opportunities
 * using TypeSafe's Jev System One model, with Vercel AI Gateway and heuristic fallbacks.
 */
async function evaluateCatanaTrackRaw(
  input: CatanaTrackEvaluationInput
): Promise<CatanaTrackEvaluationResult> {
  const client = getTypeSafeClient();
  const aiGatewayKey = process.env.AI_GATEWAY_API_KEY;

  if (!client) {
    if (aiGatewayKey) {
      try {
        return await evaluateViaAiGateway(input, aiGatewayKey);
      } catch (gwErr) {
        console.warn("[catana/ai-gateway] Fallback to heuristic evaluation:", gwErr);
      }
    }
    return heuristicEvaluation(input);
  }

  try {
    const response = await client.systemOne({
      state: {
        track: JSON.parse(
          JSON.stringify({
            title: input.title,
            artist: input.artist,
            genre: input.genre || null,
            isrc: input.isrc || null,
            has_audio: input.hasAudioFile,
            audio_format: input.audioFormat || null,
            bpm: input.bpm || null,
            key: input.musicalKey || null,
            splits: input.splits,
            dsp_links: input.dspLinks || {},
            has_sample_notes: input.hasSampleNotes || null,
            status: input.status,
            has_lyrics: Boolean(input.lyrics && input.lyrics.length > 20),
          })
        ),
      },
      questions: {
        completeness: score(
          "Evaluate the professional metadata completeness of `track` according to DSP and DDEX industry distribution standards, considering `track.title`, `track.artist`, `track.isrc`, `track.has_audio`, and `track.splits`.",
          [
            "Barebones: only title or artist present; missing audio, ISRC, and splits",
            "Draft: title and artist present, audio uploaded, but missing ISRC or split allocation",
            "Standard: title, artist, audio, ISRC, and 100% split ownership defined",
            "Sync-Ready: complete metadata plus lyrics, BPM, genre classification, and clear rights",
            "Label-Grade: fully enriched with verified ISRCs, DSP links, signed split agreements, and clean provenance",
          ]
        ),
        copyright_risk: noul(
          "Based on `track.splits` and `track.has_sample_notes`, is there a high probability of copyright inconsistency, uncleared samples, missing collaborator agreements, or rights disputes?",
          {
            true: "The track notes uncleared samples, non-100% split sum, or contested collaborators",
            false: "Clean rights chain, explicit 100% split sheet, or verified original work",
          }
        ),
        pro_opportunity: noul(
          "Given `track.status` ('released' vs 'unreleased'), `track.dsp_links`, and collaborator PRO affiliations in `track.splits`, is there a strong probability of unclaimed performance or mechanical royalties across PROs (ASCAP, BMI, SESAC, MLC)?",
          {
            true: "Track is publicly released on streaming DSPs but lacks PRO work registration or CAE/IPI numbers",
            false: "Track is unreleased or fully documented with registered PRO identifiers",
          }
        ),
        primary_genre: choice(
          "Based on `track.title`, `track.artist`, `track.genre`, `track.bpm`, and musical characteristics, which canonical DDEX genre category best fits this track?",
          {
            hip_hop_rap: "Hip-Hop, Rap, Trap, Boom Bap, R&B Melodic Rap",
            pop: "Contemporary Pop, Dance Pop, Synthpop, Indie Pop",
            rb_soul: "R&B, Contemporary R&B, Neo-Soul, Soul, Funk",
            rock_alt: "Alternative, Indie Rock, Classic Rock, Punk, Hard Rock",
            electronic_dance: "EDM, House, Techno, Drum & Bass, Ambient",
            country_americana: "Country, Americana, Folk, Bluegrass, Southern Rock",
            latin: "Reggaeton, Latin Pop, Bachata, Salsa, Regional Mexican",
            jazz_classical: "Jazz, Classical, Instrumental, Cinematic Score",
            gospel_christian: "Gospel, Christian Contemporary, Praise & Worship",
            other: "Other genres not listed above",
          }
        ),
        sync_suitability: noul(
          "Evaluating `track.has_audio`, `track.splits`, and absence of uncleared samples in `track.has_sample_notes`, is this track immediately suitable and pre-cleared for TV, film, ad, or gaming synchronization licensing?",
          {
            true: "Instrumental/lyrics available, 100% one-stop ownership verified, clean mix",
            false: "Missing instrumental, split disputes, uncleared samples, or incomplete metadata",
          }
        ),
      },
    });

    const answers = response.answers;
    const numericRating = answers.completeness.score;
    const completenessScorePercent = Math.min(100, Math.round((numericRating / 4) * 100));

    const completenessTiers = ["Barebones", "Draft", "Standard", "Sync-Ready", "Label-Grade"];
    const completenessTier = completenessTiers[Math.round(numericRating)] || "Standard";

    const hasCopyrightRisk = answers.copyright_risk.noul > 0.6;
    const hasProOpportunity = answers.pro_opportunity.noul > 0.55;
    const isSyncReady = answers.sync_suitability.noul > 0.7 && !hasCopyrightRisk;

    const recommendations: string[] = [];
    if (!input.isrc) recommendations.push("Assign an ISRC code to enable streaming tracking.");
    if (hasCopyrightRisk) recommendations.push("Resolve collaborator split agreements or clear sample licenses.");
    if (hasProOpportunity) recommendations.push("Register work with your PRO (ASCAP/BMI/MLC) to collect royalties.");
    if (!input.lyrics) recommendations.push("Add transcribed lyrics to increase sync placement discovery.");

    return {
      completenessRating: numericRating,
      completenessScorePercent,
      completenessTier,
      copyrightRiskProbability: answers.copyright_risk.noul,
      hasCopyrightRisk,
      proClaimingOpportunityProbability: answers.pro_opportunity.noul,
      hasProOpportunity,
      primaryGenre: answers.primary_genre.choice,
      syncSuitability: answers.sync_suitability.noul,
      isSyncReady,
      recommendations,
      isMock: false,
    };
  } catch (err) {
    console.warn("[catana/typesafe] Fallback to heuristic evaluation:", err);
    return heuristicEvaluation(input);
  }
}

/** Model analysis and supplied signature flags are not clearance evidence. */
export async function evaluateCatanaTrack(input: CatanaTrackEvaluationInput): Promise<CatanaTrackEvaluationResult> {
  const result = await evaluateCatanaTrackRaw(input);
  return {
    ...result,
    isSyncReady: false,
    rightsStatus: "unverified",
    completenessTier: ["Sync-Ready", "Label-Grade"].includes(result.completenessTier) ? "Metadata complete" : result.completenessTier,
    recommendations: [...result.recommendations, "This is a metadata review, not a registry search or rights clearance. Verify ownership, signed agreements and sample licenses before licensing or registration."],
  };
}
