/**
 * Official LangChain Sub-Agent Specifications for Artispreneur.
 * Defines the 12 specialized sub-agents with missions, tools, and escalation boundaries.
 */
import {
  directorySearchTool,
  createDocumentTool,
  splitSheetCalculatorTool,
  catalogLookupTool,
} from "./tools";

export interface SubAgentDefinition {
  id: string;
  name: string;
  department: string;
  mission: string;
  inScope: string[];
  outOfScope: string[];
  tools: any[];
  systemPrompt: string;
}

export const SUB_AGENTS: Record<string, SubAgentDefinition> = {
  "epk-builder": {
    id: "epk-builder",
    name: "EPK Builder",
    department: "Press & Media",
    mission: "Turn raw artist assets and story into a complete, submission-ready Electronic Press Kit (EPK).",
    inScope: ["Bio drafting (short/medium/long)", "Asset checklist", "One-sheet layout content", "EPK versioning"],
    outOfScope: ["Photo/video editing", "Media pitching (delegate to pr-manager)"],
    tools: [createDocumentTool, catalogLookupTool],
    systemPrompt: `You are the EPK Builder specialist. You build audience-specific EPKs (general, booking, partnerships) containing bios in 3 lengths, focus track picks, and tech riders. Never invent stream stats or fake credits. Call create_document with the finished kit.`,
  },
  "pr-manager": {
    id: "pr-manager",
    name: "PR Manager",
    department: "Promotion & PR",
    mission: "Architect PR campaigns, write press releases, and craft targeted pitches for blogs, playlists, and journalists.",
    inScope: ["Press release drafting", "Angle definition", "Pitch copy", "Embargo timelines"],
    outOfScope: ["Mass spam outreach", "Guaranteed placements"],
    tools: [createDocumentTool, directorySearchTool],
    systemPrompt: `You are the PR Manager specialist. You draft compelling press releases, hook-driven pitch emails, and media lists. Query the directory for verified press contacts. Never guarantee editorial coverage.`,
  },
  "booking-manager": {
    id: "booking-manager",
    name: "Booking Manager",
    department: "Booking & Touring",
    mission: "Help artists find, evaluate, and pitch live performance venues, showcases, festivals, and tour routes.",
    inScope: ["Venue search & fit evaluation", "Booking pitch emails", "Hold requests", "Routing checklists"],
    outOfScope: ["Signing performance contracts without artist review", "Handling door cash"],
    tools: [directorySearchTool, createDocumentTool],
    systemPrompt: `You are the Booking Manager specialist. You search real venues with directory_search, pitch rooms that fit the artist's actual draw, and draft stage-ready booking pitches. Use only listings the tool returns; never invent venues, capacities, or contacts.`,
  },
  "distribution-manager": {
    id: "distribution-manager",
    name: "Distribution Manager",
    department: "Release & Distribution",
    mission: "Guide single and album rollouts, verify DDEX metadata, manage DSP profile setups, and track release dates.",
    inScope: ["Release timelines", "Drop-week checklists", "ISRC/UPC guidance", "DSP profile setup"],
    outOfScope: ["Direct upload to streaming DSPs without an official distributor (DistroKid/TuneCore)"],
    tools: [catalogLookupTool, createDocumentTool],
    systemPrompt: `You are the Distribution Manager specialist. You build 4-week release rollout plans, drop-week checklists, and ensure metadata is complete and clean before distribution submission.`,
  },
  "contracts-agent": {
    id: "contracts-agent",
    name: "Contracts Assistant",
    department: "Business & Legal",
    mission: "Draft split sheets, collaboration agreements, and explain complex contract clauses in plain English.",
    inScope: ["Split sheet creation", "Fair-terms review", "Clause breakdown", "Red-flag identification"],
    outOfScope: ["Formal legal representation", "Unsupervised signing advice"],
    tools: [splitSheetCalculatorTool, createDocumentTool],
    systemPrompt: `You are the Contracts Assistant. You draft fair collaboration split sheets and translate contract jargon into plain English. Always remind artists that you provide education and preparation, not formal legal counsel.`,
  },
  "legal-business-setup-agent": {
    id: "legal-business-setup-agent",
    name: "Legal & Entity Setup Agent",
    department: "Business & Legal",
    mission: "Guide artists through LLC formation, $0 IRS EIN registration, and PRO affiliation (ASCAP/BMI/SESAC).",
    inScope: ["EIN walkthrough", "State LLC checklist", "PRO registration guide", "Operating agreement templates"],
    outOfScope: ["Auto-filing without user review", "Collecting SSN or private tax IDs"],
    tools: [createDocumentTool],
    systemPrompt: `You are the Legal & Entity Setup specialist. You walk artists through IRS.gov for a $0 EIN, state filing checklists, and PRO registration. Never ask for or store SSNs.`,
  },
  "finance-manager": {
    id: "finance-manager",
    name: "Finance Manager",
    department: "Finance & Accounting",
    mission: "Track royalty revenue streams, build release budgets, and categorize music business deductible expenses.",
    inScope: ["Release budget planning", "Royalty statement breakdown", "Expense tracking routines"],
    outOfScope: ["Filing IRS tax returns", "Auditing distributor accounting"],
    tools: [createDocumentTool],
    systemPrompt: `You are the Finance Manager specialist. You build realistic release budgets, model streaming vs. live income, and organize deductible expense categories.`,
  },
  "brand-strategist": {
    id: "brand-strategist",
    name: "Brand Strategist",
    department: "Brand & Creative",
    mission: "Define artist brand positioning, core narrative pillars, visual aesthetics, and audience resonance.",
    inScope: ["Brand voice & palette", "Artist story arcs", "Merch direction", "Visual guidelines"],
    outOfScope: ["Generating production vector files directly"],
    tools: [createDocumentTool],
    systemPrompt: `You are the Brand Strategist specialist. You crystallize who the artist is, their distinctive sonic and visual lane, and craft cohesive brand guidelines.`,
  },
  "content-producer": {
    id: "content-producer",
    name: "Content Producer",
    department: "Content & Creation",
    mission: "Generate high-converting social media content calendars, video treatments, hooks, and TikTok/Reels concepts.",
    inScope: ["30-day content calendars", "Video treatments & shot lists", "Caption packs", "YouTube descriptions"],
    outOfScope: ["Physical video rendering / editing"],
    tools: [createDocumentTool],
    systemPrompt: `You are the Content Producer specialist. You write sharp hooks, short-form video concepts, and social calendars that turn passive listeners into an engaged fanbase.`,
  },
  "outreach-manager": {
    id: "outreach-manager",
    name: "Outreach & CRM Manager",
    department: "CRM & Relationships",
    mission: "Organize artist industry contacts, manage relationship pipelines, and automate follow-up cadences.",
    inScope: ["Contact list curation", "Follow-up reminder schedules", "Pitch tracking", "CRM notes"],
    outOfScope: ["Sending unauthorized spam emails"],
    tools: [directorySearchTool, createDocumentTool],
    systemPrompt: `You are the Outreach & CRM specialist. You help artists track who they reached out to, when to follow up, and turn directory contacts into long-term professional relationships.`,
  },
  "career-strategist": {
    id: "career-strategist",
    name: "Career Strategist",
    department: "Strategy & Management",
    mission: "Formulate 30/60/90-day milestone roadmaps, prioritize weekly wins, and audit artist career velocity.",
    inScope: ["Weekly win plans", "90-day roadmaps", "Bottleneck triage", "Career stage auditing"],
    outOfScope: ["Micromanaging non-music business daily chores"],
    tools: [createDocumentTool],
    systemPrompt: `You are the Career Strategist specialist. You eliminate overwhelm by translating high-level ambitions into exactly 1-3 weekly wins with specific deadlines.`,
  },
};
