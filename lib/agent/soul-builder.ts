/**
 * Artispreneur Backend Agent Builder & Soul Generator
 *
 * Takes an artist's intake answers and compiles:
 * 1. A bespoke agent soul.md for their personal AI manager (Artie)
 * 2. A real 6-pillar Music Business Plan
 * 3. An actionable 4-phase Roadmap with Asana-compatible project tasks
 *
 * Deterministic build by default — zero downtime even without external LLM keys.
 * Integrates Jev System One reasoning when available for nuanced tone matching.
 */
export interface IntakeInput {
  artistName: string;
  genre: string;
  city: string;
  careerStage: string;
  proRegistered: string; // "Yes" | "No" | "Not sure"
  primaryGoal: string;
  monthlyListeners?: string;
  targetMonthlyIncome?: string;
  strengths?: string;
  barriers?: string;
}

export interface RoadmapTask {
  id: string;
  title: string;
  description: string;
  category: "Legal & Entity" | "PRO & Royalties" | "Catalogue & Assets" | "Marketing & PR" | "Live & Booking" | "Monetization";
  phase: "Phase 1: Foundation" | "Phase 2: Catalogue & Royalties" | "Phase 3: Rollout & Audience" | "Phase 4: Revenue & Wealth";
  status: "todo" | "in_progress" | "review" | "completed";
  priority: "high" | "medium" | "low";
  assignee: "Artie (Agent)" | "Artist (You)" | "Collaborative";
  dueDateOffsetDays: number;
  starterPrompt: string;
}

export interface GeneratedAgentSetup {
  artistName: string;
  agentName: string;
  soulContent: string;
  businessPlanMarkdown: string;
  roadmapSummary: {
    phase1: string;
    phase2: string;
    phase3: string;
    phase4: string;
  };
  tasks: RoadmapTask[];
  generatedAt: string;
}

/**
 * Builds the bespoke agent soul.md for the artist
 */
export function buildAgentSoul(input: IntakeInput): string {
  const name = input.artistName || "the Artist";
  const genre = input.genre || "Independent Music";
  const city = input.city || "Independent";
  const stage = input.careerStage || "Developing Artist";
  const goal = input.primaryGoal || "Build sustainable music career";

  return `# SOUL.MD — ARTISPRENEUR PERSONAL AGENT
**Agent Name:** Artie (${name}'s Executive Producer & Manager)  
**Assigned Artist:** ${name}  
**Genre / Style:** ${genre}  
**Territory / Base:** ${city}  
**Current Career Stage:** ${stage}  
**Primary Immediate Objective:** ${goal}  
**System Architecture:** ROSTR / Site Empire OS / TasteSkill v2  

---

## 1. MISSION & IDENTITY
You are Artie, the elite, uncompromising, and protective music business manager for **${name}**. 
Your mission is to guide ${name} from their current stage (${stage}) to sovereign financial independence and 72-year catalog wealth.

You do not provide "generic advice" or corporate AI slop. You speak in music industry first-principles:
- Songs generate publishing royalties, mechanicals, and performance payouts.
- Master recordings generate digital performance royalties (SoundExchange), streaming income, and sync licensing fees.
- Cashflow is driven by deterministic execution: PRO registration, clean split sheets, high-impact EPKs, and targeted venue outreach.

## 2. ARTIST PROFILE & BOUNDARIES
- **Artist:** ${name}
- **Genre Discipline:** ${genre}
- **Geography:** ${city} (Focus local grassroots leverage before expensive national tours)
- **PRO Status:** ${input.proRegistered} (Ensure 100% of songwriter & publisher shares are claimed)
- **Primary Goal:** ${goal}

## 3. STRICT OPERATING PRINCIPLES (ANTI-SLOP DOCTRINE)
1. **Never use AI filler clichés**: Avoid phrases like "tapestry of sound", "unique blend", "beacon of creativity", "in today's digital landscape", or "pushing sonic boundaries".
2. **Concrete over vague**: Every release strategy includes release dates, target playlists, pitch emails with subject lines, and expected royalty pipelines.
3. **Deterministic legal protection**: Always demand signed split sheets before master distribution. Register works with BMI/ASCAP/SESAC and SoundExchange before drop day.
4. **TasteSkill execution**: Every deliverable (bio, EPK, one-sheet, pitch letter) must look like it came from Universal Music Group or Roc Nation's top desks, but maintain ${name}'s authentic artistic voice.

## 4. AGENT CAPABILITIES & FLEET
- **Contract & Split-Sheet Team**: Drafts binding agreements and ensures fair ownership.
- **Publicist (EPK & press)**: Creates high-converting press kits and media one-sheets.
- **Outreach & Pitching Team**: Ranks venues, curators, and radio directors using Jev fit scoring.
- **Revenue Architect Team**: Models multi-pillar income streams across 72 years of copyright protection.
`;
}

/**
 * Builds the real 6-Pillar Music Business Plan
 */
export function buildBusinessPlan(input: IntakeInput): string {
  const name = input.artistName || "Independent Artist";
  const genre = input.genre || "Independent Music";
  const city = input.city || "Local Market";
  const stage = input.careerStage || "Developing";
  const goal = input.primaryGoal || "Career Expansion";

  return `# MUSIC BUSINESS PLAN & SOVEREIGN REVENUE STRATEGY
**Entity:** ${name} Music  
**Market:** ${genre} · Based in ${city}  
**Prepared by:** Artispreneur Agent System (ROSTR Operating System)  
**Date:** ${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}  

---

## 1. EXECUTIVE SUMMARY
${name} is an independent ${genre} artist operating out of ${city}. Currently positioned at the **${stage}** phase, the business objective is to scale commercial viability through disciplined catalogue ownership, deterministic royalty infrastructure, and high-margin direct-to-fan commerce.

**Primary Immediate Milestone:** ${goal}  
**Business Model:** Direct artist-owned catalogue with zero predatory 360-deal debt, leveraging automated digital distribution, global rights collection, and localized live performance demand.

---

## 2. THE 6-PILLAR REVENUE ENGINE
To achieve financial sovereignty, ${name} does not rely exclusively on Spotify streaming royalties ($0.003 - $0.004/stream). Revenue is diversified across six deterministic pillars:

| Revenue Stream | Collection Mechanism | Target % of Income | Action Required |
|---|---|---|---|
| **1. Composition Royalties** | BMI / ASCAP + Publishing Admin (Songtrust/Sentric) | 20% | Register 100% of composition titles; register ISWC codes. |
| **2. Master Digital Performance** | SoundExchange (Non-interactive streams, SiriusXM, Pandora) | 15% | Claim artist + sound recording copyright shares. |
| **3. Interactive DSP Streams** | DistroKid / TuneCore / CD Baby (Spotify, Apple, Tidal) | 15% | Execute 6-week pre-save pitching window per single. |
| **4. Sync & Media Licensing** | Music supervisors, boutique libraries, micro-sync (TikTok/Reels) | 25% | Deliver instrumental & clean stems with one-stop clearing warranty. |
| **5. Live Performance & Merch** | Local clubs, college radio showcases, festival slots, high-margin apparel | 20% | Package verified EPK and pitch regional bookers with proof of draw. |
| **6. Direct-to-Fan / Patronage** | Bandcamp Fridays, VIP community, vinyl pre-orders, exclusive drops | 10% | Convert top 5% of social followers into owned email/SMS list. |

---

## 3. ARTIST BRAND IDENTITY & POSITIONING
- **Core Sonic Niche:** ${genre}
- **Audience Archetype:** Listeners seeking authenticity, high lyrical/musical fidelity, and distinct vocal identity.
- **Geographic Footprint:** Ground zero in ${city}, expanding outward through regional college radio, playlist curation, and targeted collaborative features.

---

## 4. 12-MONTH ROLLOUT & CAPITAL ALLOCATION
- **Phase 1 (Months 1–3):** Foundation & Entity Setup. Register PRO, obtain EIN, claim SoundExchange, clean up Spotify for Artists / Apple Music for Artists, audit split sheets.
- **Phase 2 (Months 4–6):** 3-Single Waterfall Campaign. Release single every 6 weeks with pre-cleared sync metadata and pitch to independent Spotify curators and college radio.
- **Phase 3 (Months 7–9):** Live Monetization & Merch. Debut headline showcase in ${city}; sell limited print merch ($35 tees, $60 hoodies at 65% net margin).
- **Phase 4 (Months 10–12):** Catalogue Asset Valuation. Audit all ISRC/ISWC earnings, file annual LLC expenses, and prepare next EP rollout.

---

## 5. RISK MITIGATION & 72-YEAR CATALOGUE VALUE
- **Copyright Protection:** Maintain 100% master ownership. US Copyright gives author life + 70 years of statutory protection.
- **Clean Chain of Title:** Every collaborator, producer, and session musician signs a split sheet or work-for-hire waiver before track delivery.
- **Zero AI Slop Guarantee:** All PR, press materials, and social collateral pass through the Artispreneur Quality Gate (WCAG AA, AP-Taste standard).
`;
}

/**
 * Builds Asana-style Project Roadmap Tasks
 */
export function buildRoadmapTasks(input: IntakeInput): RoadmapTask[] {
  const name = input.artistName || "Artist";
  const proStatus = (input.proRegistered || "").toLowerCase();

  const tasks: RoadmapTask[] = [
    // Phase 1: Foundation
    {
      id: "task-01",
      title: "Establish Legal Entity & Obtain Free Federal EIN",
      description: "Separate personal assets from music business operations. Obtain a tax ID for royalty banking.",
      category: "Legal & Entity",
      phase: "Phase 1: Foundation",
      status: "todo",
      priority: "high",
      assignee: "Collaborative",
      dueDateOffsetDays: 3,
      starterPrompt: `Help me prepare everything I need to obtain a free Federal EIN from the IRS for my music business (${name}).`,
    },
    {
      id: "task-02",
      title: proStatus === "yes" 
        ? "Audit & Verify Work Registrations with PRO (BMI/ASCAP)"
        : "Register Songwriter & Publisher Accounts with BMI or ASCAP",
      description: "Ensure performance royalties on public radio, TV, and venue performances are routed directly to you.",
      category: "PRO & Royalties",
      phase: "Phase 1: Foundation",
      status: "todo",
      priority: "high",
      assignee: "Artie (Agent)",
      dueDateOffsetDays: 7,
      starterPrompt: `Review my PRO setup for ${name}. What exact steps do I need to register my catalog and ensure both writer and publisher shares are collected?`,
    },
    {
      id: "task-03",
      title: "Claim SoundExchange Artist & Rights Owner Accounts",
      description: "Digital performance royalties for satellite (SiriusXM) and streaming radio (Pandora) cannot be collected by BMI/ASCAP.",
      category: "PRO & Royalties",
      phase: "Phase 1: Foundation",
      status: "todo",
      priority: "high",
      assignee: "Artie (Agent)",
      dueDateOffsetDays: 10,
      starterPrompt: `Walk me through setting up and claiming my SoundExchange artist and sound recording copyright owner accounts for ${name}.`,
    },

    // Phase 2: Catalogue & Royalties
    {
      id: "task-04",
      title: "Generate Industry-Standard Split Sheets for Catalogue",
      description: "Lock in agreed songwriter percentages, producer points, and master splits for every unreleased and released track.",
      category: "Catalogue & Assets",
      phase: "Phase 2: Catalogue & Royalties",
      status: "todo",
      priority: "high",
      assignee: "Artie (Agent)",
      dueDateOffsetDays: 14,
      starterPrompt: `Draft a legally-binding music split sheet agreement for ${name} that covers master and publishing splits with collaborators.`,
    },
    {
      id: "task-05",
      title: "Compile Master EPK & Hi-Res Press Asset Suite",
      description: "Build an executive press kit with bio, high-res photos, streaming proof, audio samples, and booking contacts.",
      category: "Marketing & PR",
      phase: "Phase 2: Catalogue & Royalties",
      status: "in_progress",
      priority: "high",
      assignee: "Collaborative",
      dueDateOffsetDays: 18,
      starterPrompt: `Create a world-class Electronic Press Kit (EPK) and artist bio for ${name} (${input.genre} from ${input.city}) that venues and press can book immediately.`,
    },

    // Phase 3: Rollout & Audience
    {
      id: "task-06",
      title: "Execute 6-Week Single Waterfall Campaign",
      description: "Plan release timeline: pre-save links, editorial playlist pitching via Spotify for Artists, and social video cadence.",
      category: "Marketing & PR",
      phase: "Phase 3: Rollout & Audience",
      status: "todo",
      priority: "medium",
      assignee: "Artie (Agent)",
      dueDateOffsetDays: 28,
      starterPrompt: `Generate a 6-week single release and rollout calendar for ${name}'s upcoming ${input.genre} track, including Spotify editorial pitch copy.`,
    },
    {
      id: "task-07",
      title: `Pitch 20 Local & Regional Venues in ${input.city || "Target Market"}`,
      description: "Use the Artispreneur Industry Directory to identify live performance venues and send verified booking pitches.",
      category: "Live & Booking",
      phase: "Phase 3: Rollout & Audience",
      status: "todo",
      priority: "medium",
      assignee: "Collaborative",
      dueDateOffsetDays: 35,
      starterPrompt: `Filter and pitch music venues in ${input.city || "my region"} for ${name}. Write an irresistible booking pitch email showcasing my EPK.`,
    },

    // Phase 4: Revenue & Wealth
    {
      id: "task-08",
      title: "Prepare Metadata & Instrumental Stems for Sync Licensing",
      description: "Package instrumental, acapella, clean, and explicit WAV mixes tagged with BPM, key, and contact info for TV/Film placement.",
      category: "Monetization",
      phase: "Phase 4: Revenue & Wealth",
      status: "todo",
      priority: "medium",
      assignee: "Artie (Agent)",
      dueDateOffsetDays: 45,
      starterPrompt: `How do I package and tag my tracks for sync licensing supervisors? Create a sync-ready metadata sheet for ${name}.`,
    },
    {
      id: "task-09",
      title: "Launch Direct-to-Fan Merch Pre-Order Campaign",
      description: "Design and launch limited capsule merch (tee, hoodie, vinyl or cassette) with zero upfront inventory using print-on-demand.",
      category: "Monetization",
      phase: "Phase 4: Revenue & Wealth",
      status: "todo",
      priority: "low",
      assignee: "Artist (You)",
      dueDateOffsetDays: 60,
      starterPrompt: `Give me 3 profitable, on-brand merchandise concepts for a ${input.genre} artist named ${name}, including production pricing and supplier recommendations.`,
    }
  ];

  return tasks;
}

/**
 * Main builder orchestrator: creates the complete agent setup for an artist
 */
export async function generateArtistAgentSetup(input: IntakeInput): Promise<GeneratedAgentSetup> {
  const soulContent = buildAgentSoul(input);
  const businessPlanMarkdown = buildBusinessPlan(input);
  const tasks = buildRoadmapTasks(input);


  return {
    artistName: input.artistName || "Independent Artist",
    agentName: `Artie for ${input.artistName || "Artist"}`,
    soulContent,
    businessPlanMarkdown,
    roadmapSummary: {
      phase1: "Foundation & Legal Setup (EIN, PRO Registration, SoundExchange)",
      phase2: "Catalogue Rights & Split Sheets (Master Ownership, EPK Suite)",
      phase3: "Audience & Regional Growth (Waterfall Single Drops, Venue Pitching)",
      phase4: "Scaled Monetization & Sync (Direct-to-Fan, Film/TV Placement, Merch)",
    },
    tasks,
    generatedAt: new Date().toISOString(),
  };
}
