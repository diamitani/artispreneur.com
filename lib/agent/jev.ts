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
import { TypeSafeClient, choice, noul, score } from "@typesafe-ai/sdk";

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

export interface TaskPriorityEvaluation {
  priority: "High" | "Medium" | "Low";
  priorityScore: number;
  assignedDesk: "main" | "business" | "press" | "release" | "booking" | "content";
  isActionBlocked: boolean;
  isMock: boolean;
}

/**
 * TypeSafe AI Task Prioritization & Routing for User Dashboard (Screen 3).
 * Evaluates urgency, desk assignment, and blocker status in a single System One pass.
 */
export async function evaluateTaskPriority(
  taskTitle: string,
  context: string = ""
): Promise<TaskPriorityEvaluation> {
  const client = getTypeSafeClient();

  if (!client) {
    const lower = (taskTitle + " " + context).toLowerCase();
    const isHigh = lower.includes("press") || lower.includes("urgent") || lower.includes("release") || lower.includes("overdue");
    const isLow = lower.includes("review") || lower.includes("optional") || lower.includes("archive");
    let desk: TaskPriorityEvaluation["assignedDesk"] = "main";
    if (lower.includes("press") || lower.includes("bio") || lower.includes("epk")) desk = "press";
    else if (lower.includes("playlist") || lower.includes("venue") || lower.includes("tour")) desk = "booking";
    else if (lower.includes("distro") || lower.includes("release") || lower.includes("single")) desk = "release";
    else if (lower.includes("royalty") || lower.includes("contract") || lower.includes("ein") || lower.includes("split")) desk = "business";

    return {
      priority: isHigh ? "High" : isLow ? "Low" : "Medium",
      priorityScore: isHigh ? 3.5 : isLow ? 1.0 : 2.0,
      assignedDesk: desk,
      isActionBlocked: lower.includes("blocked") || lower.includes("missing"),
      isMock: true,
    };
  }

  try {
    const response = await client.systemOne({
      state: {
        task_title: taskTitle,
        task_context: context,
      },
      questions: {
        urgency: score(
          "Evaluate the business urgency and time sensitivity of this music business task.",
          [
            "Low: exploratory, archival, or long-term background work",
            "Routine: ongoing regular maintenance or weekly cadence",
            "Medium: upcoming release milestone or active outreach followup",
            "High: critical release timeline, time-sensitive press, or booking window",
            "Urgent: overdue deliverable, immediate contract deadline, or blocking milestone",
          ]
        ),
        assigned_desk: choice("Which specialized desk should execute this task?", {
          press: "EPK builder, artist bios, press releases, media kits",
          release: "DSP distribution, song release checklists, release rollout",
          business: "Split sheets, LLC, contracts, royalty tracking, accounting",
          booking: "Tour booking, venue outreach, playlist pitching",
          content: "Social media calendar, video treatments, lyrics, merch",
          main: "General planning, cross-functional tasks, weekly strategy",
        }),
        is_blocked: noul(
          "Does completing this task depend on missing external assets, unverified metadata, or waiting for collaborator signoff?"
        ),
      },
    });

    const answers = response.answers;
    const scoreVal = answers.urgency.score;
    const priority: "High" | "Medium" | "Low" =
      scoreVal >= 3.0 ? "High" : scoreVal >= 1.5 ? "Medium" : "Low";

    return {
      priority,
      priorityScore: scoreVal,
      assignedDesk: (answers.assigned_desk.choice as TaskPriorityEvaluation["assignedDesk"]) || "main",
      isActionBlocked: answers.is_blocked.noul > 0.6,
      isMock: false,
    };
  } catch (err) {
    console.warn("[typesafe-ai/task] Fallback to heuristic task priority:", err);
    return {
      priority: "Medium",
      priorityScore: 2.0,
      assignedDesk: "main",
      isActionBlocked: false,
      isMock: true,
    };
  }
}

export interface CraftMaturityEvaluation {
  maturityLevel: "Emerging" | "Developing" | "Established";
  maturityScore: number;
  recommendedFirstDesk: "business" | "press" | "release" | "booking" | "main";
  needsProRegistration: boolean;
  isMock: boolean;
}

/**
 * TypeSafe AI Onboarding Evaluation (Screen 4).
 * Evaluates craft inputs (Genre, Role, Stage, Goals) to calibrate starter desks.
 */
export async function evaluateCraftMaturity(input: {
  genre: string;
  roles: string[];
  stage: string;
  goal: string;
}): Promise<CraftMaturityEvaluation> {
  const client = getTypeSafeClient();

  if (!client) {
    const isEmerging = input.stage === "emerging";
    const isEstablished = input.stage === "established";
    return {
      maturityLevel: isEmerging ? "Emerging" : isEstablished ? "Established" : "Developing",
      maturityScore: isEmerging ? 1 : isEstablished ? 3 : 2,
      recommendedFirstDesk: isEmerging ? "business" : "press",
      needsProRegistration: isEmerging || input.goal.includes("royalties"),
      isMock: true,
    };
  }

  try {
    const response = await client.systemOne({
      state: {
        genre: input.genre,
        roles: input.roles,
        career_stage: input.stage,
        primary_goal: input.goal,
      },
      questions: {
        maturity: score(
          "Evaluate the commercial and business maturity of this artist profile based on their craft and goals.",
          [
            "Hobbyist: writing or playing for leisure, no commercial works",
            "Emerging: preparing first official commercial releases, needs legal foundation",
            "Developing: releasing music consistently, building fanbase and local shows",
            "Professional: regular revenue from streaming, touring, and sync licensing",
            "Established: scaled enterprise catalogue, label operations, and business team",
          ]
        ),
        starter_desk: choice("Which desk should be the primary recommended starting point?", {
          business: "Business registration, EIN, LLC, split sheets, and PRO registration",
          press: "EPK builder, artist bio, and press kit for outreach",
          release: "Single rollout, DSP distribution setup, and release timeline",
          booking: "Playlist outreach, tour routing, and venue booking",
          main: "Overview strategy, 90-day artist business plan",
        }),
        needs_pro: noul(
          "Is PRO royalty registration (ASCAP/BMI/SESAC) the most critical uncompleted legal prerequisite for this artist?"
        ),
      },
    });

    const answers = response.answers;
    const scoreVal = answers.maturity.score;
    const level: "Emerging" | "Developing" | "Established" =
      scoreVal >= 3.0 ? "Established" : scoreVal >= 1.5 ? "Developing" : "Emerging";

    return {
      maturityLevel: level,
      maturityScore: scoreVal,
      recommendedFirstDesk: (answers.starter_desk.choice as CraftMaturityEvaluation["recommendedFirstDesk"]) || "business",
      needsProRegistration: answers.needs_pro.noul > 0.6,
      isMock: false,
    };
  } catch (err) {
    console.warn("[typesafe-ai/craft] Fallback to heuristic craft evaluation:", err);
    return {
      maturityLevel: "Emerging",
      maturityScore: 1,
      recommendedFirstDesk: "business",
      needsProRegistration: true,
      isMock: true,
    };
  }
}

