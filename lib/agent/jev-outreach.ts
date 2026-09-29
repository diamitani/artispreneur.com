/**
 * Jev Outreach Fit Scorer — Artispreneur
 *
 * Evaluates artist↔contact alignment when the directory returns targets.
 * Single System One call per contact: genre fit, stage alignment, geographic
 * relevance, and recommended approach.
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

export interface OutreachArtist {
  name: string;
  genre: string;
  city: string;
  careerStage: string;
  hasEpk: boolean;
  hasReleased: boolean;
  socialFollowers: number;
  liveShowsLast12: number;
}

export interface OutreachContact {
  name: string;
  category: string;   // "Venues" | "Studios" | "Playlists" | "Press" | "Radio" | "Labels" | "Publishers"
  city: string | null;
  state: string | null;
  description: string;
  url: string | null;
}

export type OutreachApproach =
  | "pitch_email"
  | "dm_first"
  | "submission_form"
  | "mutual_intro"
  | "not_ready";

export interface OutreachFitResult {
  overallFit: number;            // 0–1
  genreAlignment: number;        // 0–1
  stageAlignment: number;        // 0–1
  geographicFit: boolean;
  geographicFitProbability: number;
  outreachReady: boolean;
  outreachReadyProbability: number;
  recommendedApproach: OutreachApproach;
  approachConfidence: number;
  whyItFits: string;
  isMock: boolean;
}

/* ------------------------------------------------------------------ */
/*  Heuristic fallback                                                  */
/* ------------------------------------------------------------------ */

function heuristicEvaluation(
  artist: OutreachArtist,
  contact: OutreachContact
): OutreachFitResult {
  const artistGenreLower = artist.genre.toLowerCase();
  const descLower = (contact.description || "").toLowerCase();
  const catLower = contact.category.toLowerCase();

  // Genre alignment: simple keyword overlap
  const genreWords = artistGenreLower.split(/[\s,/]+/).filter((w) => w.length > 2);
  const genreHits = genreWords.filter((w) => descLower.includes(w)).length;
  const genreAlignment = Math.min(1, genreWords.length > 0 ? genreHits / Math.min(genreWords.length, 3) : 0.5);

  // Geographic fit
  const artistCity = artist.city.toLowerCase();
  const contactLocation = [contact.city, contact.state].filter(Boolean).join(" ").toLowerCase();
  const geographicFit = contactLocation.includes(artistCity) || artistCity.includes(contactLocation.split(" ")[0] || "");

  // Stage alignment
  const isVenue = catLower.includes("venue");
  const isLabel = catLower.includes("label") || catLower.includes("publisher");
  const isPlaylist = catLower.includes("playlist");
  const stageAlignment = isLabel && artist.careerStage === "emerging" ? 0.3 :
    isVenue && artist.liveShowsLast12 > 0 ? 0.8 :
      isPlaylist && artist.hasReleased ? 0.7 : 0.5;

  // Outreach readiness
  const outreachReady = artist.hasEpk || artist.hasReleased;

  // Approach
  let approach: OutreachApproach = "pitch_email";
  if (!outreachReady) approach = "not_ready";
  else if (isPlaylist) approach = "submission_form";
  else if (isLabel && artist.careerStage === "emerging") approach = "mutual_intro";

  const overallFit = (genreAlignment * 0.4 + stageAlignment * 0.35 + (geographicFit ? 0.25 : 0.05));

  const whyItFits = genreAlignment > 0.5 && stageAlignment > 0.5
    ? `Genre match and ${isVenue ? "right-sized venue" : "relevant contact"} for ${artist.careerStage} artists.`
    : `Partial fit — ${genreAlignment < 0.5 ? "genre may not align" : "check if this contact works with " + artist.careerStage + " artists"}.`;

  return {
    overallFit: Math.round(overallFit * 100) / 100,
    genreAlignment,
    stageAlignment,
    geographicFit,
    geographicFitProbability: geographicFit ? 0.9 : 0.2,
    outreachReady,
    outreachReadyProbability: outreachReady ? 0.85 : 0.15,
    recommendedApproach: approach,
    approachConfidence: 0.7,
    whyItFits,
    isMock: true,
  };
}

/* ------------------------------------------------------------------ */
/*  Jev System One evaluation                                           */
/* ------------------------------------------------------------------ */

export async function evaluateOutreachFit(
  artist: OutreachArtist,
  contact: OutreachContact
): Promise<OutreachFitResult> {
  const client = getTypeSafeClient();
  if (!client) return heuristicEvaluation(artist, contact);

  try {
    const response = await client.systemOne({
      state: {
        artist: {
          name: artist.name,
          genre: artist.genre,
          city: artist.city,
          career_stage: artist.careerStage,
          has_epk: artist.hasEpk,
          has_released: artist.hasReleased,
          social_followers: artist.socialFollowers,
          live_shows_last_year: artist.liveShowsLast12,
        },
        contact: {
          name: contact.name,
          category: contact.category,
          location: [contact.city, contact.state].filter(Boolean).join(", "),
          description: contact.description.slice(0, 500),
          url: contact.url,
        },
      },
      questions: {
        genre_alignment: score(
          "How well does this contact's described focus, genre, or roster align with the artist's genre and sound?",
          [
            "No overlap: completely different genres or focus areas",
            "Tangential: adjacent genres, some potential crossover",
            "Moderate: overlapping genre territory, plausible fit",
            "Strong: clear genre alignment, this contact regularly works with similar artists",
            "Perfect: exact genre match, this contact specifically seeks this sound",
          ]
        ),
        stage_alignment: score(
          "Is this contact appropriate for the artist's current career stage and scale?",
          [
            "Mismatch: contact works with a very different tier (too large or too small)",
            "Stretch: aspirational target, artist would need significant growth",
            "Reasonable: within reach with strong materials and outreach",
            "Well-matched: contact regularly works with artists at this level",
            "Ideal: this contact specifically serves artists at this career stage",
          ]
        ),
        geographic_fit: noul(
          "Is this contact geographically relevant to the artist — either in the same market, region, or operating nationally/digitally where location doesn't matter?"
        ),
        outreach_ready: noul(
          "Does this artist have sufficient materials (EPK, released music, social proof) to make a compelling pitch to this contact?"
        ),
        recommended_approach: choice(
          "What is the most effective way for this artist to reach out to this contact?",
          {
            pitch_email: "Professional pitch email with EPK and relevant links",
            dm_first: "Direct message on social media to establish rapport before formal pitch",
            submission_form: "Use the contact's official submission form or playlist submission portal",
            mutual_intro: "Seek an introduction through mutual connections before cold outreach",
            not_ready: "Artist should build more materials or audience before reaching out to this contact",
          }
        ),
      },
    });

    const answers = response.answers;
    const genreAlignment = Math.min(1, answers.genre_alignment.score / 4);
    const stageAlignment = Math.min(1, answers.stage_alignment.score / 4);
    const geographicFit = answers.geographic_fit.noul > 0.5;
    const outreachReady = answers.outreach_ready.noul > 0.5;
    const overallFit = genreAlignment * 0.4 + stageAlignment * 0.35 + (geographicFit ? 0.25 : 0.05);

    const fitQuality = overallFit > 0.7 ? "Strong" : overallFit > 0.4 ? "Moderate" : "Weak";
    const whyItFits = `${fitQuality} fit: genre ${Math.round(genreAlignment * 100)}%, stage ${Math.round(stageAlignment * 100)}%${geographicFit ? ", same market" : ""}.`;

    return {
      overallFit: Math.round(overallFit * 100) / 100,
      genreAlignment,
      stageAlignment,
      geographicFit,
      geographicFitProbability: answers.geographic_fit.noul,
      outreachReady,
      outreachReadyProbability: answers.outreach_ready.noul,
      recommendedApproach: (answers.recommended_approach.choice as OutreachApproach) || "pitch_email",
      approachConfidence: answers.recommended_approach.confidence ?? 0.7,
      whyItFits,
      isMock: false,
    };
  } catch (err) {
    console.warn("[jev/outreach] Fallback to heuristic:", err);
    return heuristicEvaluation(artist, contact);
  }
}

/**
 * Batch evaluate multiple contacts against one artist. Runs in parallel.
 * Sorts results by overallFit descending.
 */
export async function batchEvaluateOutreachFit(
  artist: OutreachArtist,
  contacts: OutreachContact[]
): Promise<OutreachFitResult[]> {
  const results = await Promise.all(
    contacts.map((c) => evaluateOutreachFit(artist, c))
  );
  return results.sort((a, b) => b.overallFit - a.overallFit);
}
