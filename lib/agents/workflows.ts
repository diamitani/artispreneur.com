/**
 * Patrick's agent workflows, compiled from his own build-outs (Drive: "EPK
 * Agent", "Artispreneur EPK — Section Build Spec & Agent Implementation Plan"
 * v1.0, "Artispreneur Agents", "Catana Project Overview", "Master Catalogue
 * Template", "Publishing Manager — Agent Soul", "Artispreneur Master Agent —
 * SOUL"). See artispreneur-agent-standard/asana/*.md for the source notes.
 *
 * Each workflow is a fixed, repeatable step list: inputs, outputs and an
 * acceptance check per step. The agent prompt gets a compact version
 * (workflowBrief) so every run follows the same process; tools and tests use
 * the structured data.
 */
import type { EpkSubmissionInputs } from "../epk/epk-builder-engine";

export type AgentKind = "main" | "business" | "press" | "release" | "booking" | "content" | "outreach";

export interface WorkflowStep {
  id: string;
  title: string;
  inputs: string[];
  outputs: string[];
  accept: string;
  /** Runtime tool or module that performs the step, when one exists. */
  tool?: string;
}

export interface AgentWorkflow {
  id: string;
  agent: AgentKind;
  /** User-facing team member name (never "desk"). */
  agentName: string;
  title: string;
  source: string;
  skills: string[];
  steps: WorkflowStep[];
  guardrails: string[];
}

export const AGENT_WORKFLOWS: AgentWorkflow[] = [
  {
    id: "epk-build",
    agent: "press",
    agentName: "Publicist",
    title: "EPK Agent — full build",
    source: "EPK Agent doc + EPK Section Build Spec v1.0 (Oct 1 2026)",
    skills: ["create-an-epk", "epk-build", "create-an-artist-bio"],
    steps: [
      { id: "intake", title: "Format inputs into the master .md", inputs: ["EPK questions (identity, roots, music, links, socials, contacts, riders, media)"], outputs: ["master.md"], accept: "Gate G1: name, email, genre, artist type, one Spotify or Apple Music link; missing fields listed", tool: "build_complete_epk → formatInputs" },
      { id: "music-metadata", title: "Extract music metadata", inputs: ["Releases, DSP links, uploaded tracks"], outputs: ["Discography rows (title, type, year, label, tracks, link)"], accept: "Every row traces to an artist-stated release or a catalog track; no invented credits", tool: "extractMusicMetadata / Catana extractCatalogMetadata" },
      { id: "music-theme", title: "Analyze the music theme (Sound Summary)", inputs: ["≥4 previews: key/mode, tempo, brightness, length", "genre tags"], outputs: ["One-line Sound Summary + method note"], accept: "Gate G4: fewer than 4 previews hides the block; felt tempo halves above 130 BPM; keys under 0.60 confidence excluded", tool: "lib/epk/spec-v1 computeSoundSummary" },
      { id: "social-data", title: "Extract social data", inputs: ["Per-platform audience, likes, comments, shares, views, posts (30d/90d), growth"], outputs: ["Per-platform stats table"], accept: "Counts are artist-stated or read from a connected account; Spotify/Apple are reach only", tool: "extractSocialMediaData" },
      { id: "engagement", title: "Calculate the Engagement Score", inputs: ["Per-platform stats"], outputs: ["Score 0–100, tier, strongest platform, version"], accept: "Gate G5: engagement_v1 formula; fewer than 2 platforms with data prints Insufficient data", tool: "lib/epk/spec-v1 computeEngagementV1" },
      { id: "links", title: "Analyze link contents (press)", inputs: ["Press links and quotes"], outputs: ["Press summaries with outlet + URL"], accept: "Gate G2: every quote has a source link", tool: "analyzeLinkContents" },
      { id: "discography", title: "Create the discography", inputs: ["Discography rows"], outputs: ["discography.csv"], accept: "CSV columns match the discography table", tool: "createDiscographyCsv" },
      { id: "enhanced", title: "Compile the enhanced .md", inputs: ["master.md + all computed blocks"], outputs: ["enhanced.md"], accept: "Every number in enhanced.md exists in the computed data" , tool: "compileEnhancedData" },
      { id: "bios", title: "Generate bios (tagline, short, standard, long, pitch)", inputs: ["enhanced.md", "storyline angle"], outputs: ["Bios"], accept: "Gate G3: no filler, no placeholders, no invented facts; up to 3 rewrites then needs_review", tool: "generateBios" },
      { id: "design", title: "Apply the design system", inputs: ["Template, genre, accent colour"], outputs: ["design-system.md"], accept: "Brand tokens; AA contrast", tool: "generateDesignSystem" },
      { id: "render", title: "Generate the EPK (HTML + PDF)", inputs: ["Bios, data, design system"], outputs: ["epk.html", "epk.pdf", "data.json"], accept: "Gate G7: 7 files, AA contrast, readable at 390px, PDF ≤ 4 pages, links resolve", tool: "generateEpkHtml + runQualityGates" },
    ],
    guardrails: [
      "Code decides every fact, number and band word; the model only writes words in fixed slots.",
      "Never invent streams, followers, press, venues or quotes.",
      "Show the artist the gate report before calling the EPK ready.",
    ],
  },
  {
    id: "catalog-ingest",
    agent: "release",
    agentName: "Release Manager",
    title: "Catalog agent (Catana) — upload, extract, organize",
    source: "Catana Project Overview + Master Catalogue Template + Publishing Manager soul",
    skills: ["upload-track-to-catalogue", "extract-metadata-from-track", "organize-music-catalogue"],
    steps: [
      { id: "upload", title: "Upload the audio", inputs: ["MP3, WAV, FLAC, AAC/M4A, OGG"], outputs: ["Stored file + SHA-256"], accept: "Size and format checked; duplicates found by hash", tool: "/api/catalog/upload → finalizeCatalogUpload" },
      { id: "extract", title: "Extract embedded metadata", inputs: ["Audio buffer"], outputs: ["Title, artist, album, genre, year, ISRC, BPM, key, duration, sample rate, bitrate"], accept: "Every field carries its source (tag, container, filename, analysis); nothing is defaulted or guessed", tool: "lib/catana/metadata-pipeline extractCatalogMetadata (music-metadata)" },
      { id: "analyse", title: "Analyse the audio", inputs: ["PCM (WAV)"], outputs: ["Tempo, key + confidence, loudness, brightness"], accept: "Key only kept at ≥ 0.60 confidence; compressed formats rely on tags until the analysis service is configured", tool: "lib/catana/pcm-analysis analyseWav" },
      { id: "enrich", title: "Enrich from public databases", inputs: ["ISRC or title + artist"], outputs: ["MusicBrainz recording, release, year"], accept: "Only exact ISRC matches or ≥ 95 score; source recorded", tool: "enrichFromMusicBrainz" },
      { id: "complete", title: "Score completeness and list next fixes", inputs: ["Sourced fields"], outputs: ["Completeness %, missing fields, next fixes"], accept: "Weights follow the Master Catalogue Template; registration blockers (ISRC, writers, splits, PRO) listed first", tool: "metadata-pipeline completeness" },
      { id: "organize", title: "Organize the catalogue", inputs: ["Track rows"], outputs: ["Catalogue row, folders, sheet export"], accept: "Artist reviews before anything is registered or distributed", tool: "catalog_tracks + export" },
    ],
    guardrails: [
      "Never fabricate genre, artist, year or duration.",
      "Never register or distribute without the artist's approval.",
    ],
  },
  {
    id: "pro-artist-registration",
    agent: "release",
    agentName: "Release Manager",
    title: "P.R.O. Agent — artist / company registration",
    source: "Artispreneur Agents doc (P.R.O. Agent) + Publishing Manager soul",
    skills: ["register-with-pro"],
    steps: [
      { id: "choose", title: "Choose the PRO and role", inputs: ["Country, writer/publisher, existing affiliations"], outputs: ["Recommended PRO (BMI, ASCAP; SESAC/GMR are invite-only)"], accept: "One writer PRO only; publisher entity name checked for availability" },
      { id: "collect", title: "Collect the applicant profile", inputs: ["Legal name, address, DOB, email, publisher name"], outputs: ["Profile (non-sensitive)"], accept: "All non-sensitive fields present" },
      { id: "tax-id", title: "Collect SSN/TIN securely", inputs: ["Secure form on the review page (never chat)"], outputs: ["Token + last 4"], accept: "Token stored; the agent never sees the number", tool: "/app/royalties secure form → /api/secure/tax-id" },
      { id: "plan", title: "Build the portal fill plan", inputs: ["Profile, token, destination"], outputs: ["FormFillPlan + hash"], accept: "Plan lists every field; secrets referenced by token only", tool: "plan_royalty_registration" },
      { id: "confirm", title: "Artist confirms", inputs: ["Plan summary"], outputs: ["Confirmation bound to plan hash"], accept: "No submit without a confirmation matching the plan", tool: "/api/royalties/runs/[id]/confirm" },
      { id: "run", title: "Fill the portal (computer use)", inputs: ["Confirmed plan"], outputs: ["Masked screenshots, audit log, confirmation number"], accept: "Secrets injected server-side at fill time; payments handed to the artist", tool: "lib/royalties/runner" },
      { id: "key-sheet", title: "Update the key sheet", inputs: ["Member/IPI numbers"], outputs: ["Account record"], accept: "Passwords never stored in the key sheet" },
    ],
    guardrails: ["Never submit a final PRO registration without explicit artist approval.", "SSNs/TINs and card numbers never appear in chat, prompts or logs."],
  },
  {
    id: "pro-track-registration",
    agent: "release",
    agentName: "Release Manager",
    title: "P.R.O. Agent — track (work) registration",
    source: "Artispreneur Agents doc (Track Registration) + Publishing Manager soul",
    skills: ["register-tracks-with-pro", "create-split-sheet-agreement"],
    steps: [
      { id: "metadata", title: "Verify metadata completeness", inputs: ["Catalog track"], outputs: ["Checklist: title, writers, IPI, splits = 100%, ISRC, performers"], accept: "Missing data returned as a task before any registration", tool: "metadata-pipeline / catalog" },
      { id: "splits", title: "Confirm splits", inputs: ["Co-writers, shares"], outputs: ["Split sheet"], accept: "Writer shares total 100%; splits never changed without direction" },
      { id: "plan", title: "Plan registration per PRO + The MLC", inputs: ["Work, writers, destinations"], outputs: ["Fill plans"], accept: "Each destination's API status shown (most have none)", tool: "plan_royalty_registration" },
      { id: "confirm", title: "Artist confirms", inputs: ["Plans"], outputs: ["Confirmations"], accept: "Hash-bound confirmation" },
      { id: "run", title: "Submit via portal runner or CWR (publishers)", inputs: ["Confirmed plans"], outputs: ["Work IDs, audit log"], accept: "Results saved to the catalogue row" },
    ],
    guardrails: ["Never alter splits without explicit direction.", "Never submit without APPROVED confirmation."],
  },
  {
    id: "royalty-claiming",
    agent: "release",
    agentName: "Release Manager",
    title: "P.R.O. Agent — claim royalties",
    source: "Artispreneur Agents doc (Track Claiming, Account Management)",
    skills: ["claim-tracks-with-pro", "royalty-readiness", "track-royalties-on-dsps"],
    steps: [
      { id: "audit", title: "Royalty readiness audit", inputs: ["Catalogue, affiliations"], outputs: ["Gaps per stream: performance, mechanical (MLC), neighbouring (SoundExchange), publishing admin"], accept: "Every gap names its destination and blocker", tool: "royalty-readiness" },
      { id: "search", title: "Search unclaimed/unmatched uses", inputs: ["ISRCs, ISWCs, titles"], outputs: ["Candidate matches"], accept: "Matches show their source (MLC search, SoundExchange ISRC search, PRO portal)" },
      { id: "plan", title: "Plan claims", inputs: ["Matches"], outputs: ["Claim plans"], accept: "Artist sees each claim before it is filed" },
      { id: "run", title: "File claims and track status", inputs: ["Confirmed plans"], outputs: ["Claim IDs, follow-up dates"], accept: "Audit log entry per claim" },
    ],
    guardrails: ["Never promise amounts owed.", "Never file a claim without confirmation."],
  },
  {
    id: "get-ein",
    agent: "business",
    agentName: "Business Manager",
    title: "Get an EIN",
    source: "Asana Agent Dashboard (Business Center: EIN) + AGENT-SKILL-LIBRARY",
    skills: ["get-ein"],
    steps: [
      { id: "eligibility", title: "Check entity type and responsible party", inputs: ["Sole prop / LLC / corp"], outputs: ["Path: IRS online EIN assistant (free)"], accept: "Artist knows the IRS charges nothing" },
      { id: "prep", title: "Prepare answers", inputs: ["Legal name, address, reason, start date"], outputs: ["Answer sheet (no SSN shown)"], accept: "Responsible party SSN collected only via the secure form" },
      { id: "file", title: "Artist files on irs.gov (or runner with confirmation)", inputs: ["Answer sheet"], outputs: ["EIN letter (CP 575) saved to Vault"], accept: "EIN stored as a token; letter in Vault" },
    ],
    guardrails: ["Never charge for what the IRS gives free.", "The SSN never enters chat."],
  },
  {
    id: "day-to-day",
    agent: "main",
    agentName: "Manager",
    title: "Day-to-day Manager (Artie) — session loop",
    source: "SOUL.md — Artispreneur Master Agent (Artie)",
    skills: ["weekly-win-plan"],
    steps: [
      { id: "load", title: "Load the artist context", inputs: ["Profile, goals, open projects, last next action"], outputs: ["Context"], accept: "Artist never re-explains basics" },
      { id: "reconcile", title: "Reconcile what changed", inputs: ["Context + recent runs"], outputs: ["Done / stalled list"], accept: "Every open item has a status" },
      { id: "prioritize", title: "Pick the top 1–3 wins", inputs: ["Done / stalled list"], outputs: ["Wins"], accept: "Each win is dated and specific" },
      { id: "route", title: "Hand off to the right agent", inputs: ["Wins"], outputs: ["Delegated tasks"], accept: "Specialist work goes to the specialist" },
      { id: "close", title: "Restate the one next action", inputs: ["Results"], outputs: ["Next action"], accept: "Every session ends with one clear next action" },
    ],
    guardrails: ["Legal and tax are education + preparation; recommend licensed review before signing or filing."],
  },
  {
    id: "outreach",
    agent: "outreach",
    agentName: "Outreach Manager",
    title: "Outreach & Submission agent",
    source: "Artispreneur Agents doc (Outreach: Messaging, Sequences, Research; Submission: Licensing, Blogs/Press, Playlists, Radio)",
    skills: ["find-outreach-targets", "add-music-to-collaborative-playlist"],
    steps: [
      { id: "research", title: "Research targets", inputs: ["Goal, genre, city"], outputs: ["Ranked targets with source"], accept: "Directory entries only through the search tool" },
      { id: "message", title: "Write messages", inputs: ["Target, story, CTA"], outputs: ["Personalized pitches"], accept: "One clear ask; no fake familiarity" },
      { id: "sequence", title: "Plan the sequence", inputs: ["Pitches"], outputs: ["Follow-up schedule"], accept: "Max 2 follow-ups" },
      { id: "send", title: "Send after approval", inputs: ["Approved pitches"], outputs: ["Sent log"], accept: "Nothing sends without the artist's approval" },
    ],
    guardrails: ["Never invent contacts.", "Review before any send."],
  },
  {
    id: "social",
    agent: "content",
    agentName: "Content Director",
    title: "Social Media & Marketing agent",
    source: "Artispreneur Agents doc (Social Media, Marketing)",
    skills: ["create-content-calendar", "generate-social-media-content", "analyze-social-media-engagement"],
    steps: [
      { id: "audit", title: "Audit accounts and engagement", inputs: ["Connected socials"], outputs: ["Engagement by platform"], accept: "Uses engagement_v1 numbers" },
      { id: "calendar", title: "Build the 30-day calendar", inputs: ["Release plan, assets"], outputs: ["Calendar"], accept: "Every post has a date, platform and asset" },
      { id: "create", title: "Create content", inputs: ["Calendar"], outputs: ["Hooks, captions, briefs"], accept: "Brand guidelines applied" },
      { id: "schedule", title: "Schedule after approval", inputs: ["Approved posts"], outputs: ["Scheduled posts"], accept: "Nothing posts without approval" },
    ],
    guardrails: ["Never post without approval."],
  },
  {
    id: "booking-kit",
    agent: "booking",
    agentName: "Booking Agent",
    title: "Booking kit and venue outreach",
    source: "Artispreneur Agents doc (EPK: Booking Kit) + EPK spec Table 10 (riders)",
    skills: ["create-an-epk"],
    steps: [
      { id: "kit", title: "Build the booking view of the EPK", inputs: ["EPK data, riders, shows"], outputs: ["Booking kit"], accept: "Emerging engagement tier is not printed" },
      { id: "venues", title: "Find venues", inputs: ["City, capacity, dates"], outputs: ["Venue list with source"], accept: "Venues fit genre and draw" },
      { id: "pitch", title: "Pitch and follow up", inputs: ["Venue list, kit"], outputs: ["Booking emails"], accept: "Review before send" },
    ],
    guardrails: ["Never confirm a date or fee for the artist."],
  },
];

export function workflowsFor(kind: string): AgentWorkflow[] {
  return AGENT_WORKFLOWS.filter((w) => w.agent === kind);
}

export function workflowById(id: string): AgentWorkflow | undefined {
  return AGENT_WORKFLOWS.find((w) => w.id === id);
}

export function workflowForSkill(slug: string): AgentWorkflow | undefined {
  return AGENT_WORKFLOWS.find((w) => w.skills.includes(slug));
}

/** Compact prompt block: the agent's workflows as numbered step titles + acceptance checks. */
export function workflowBrief(kind: string, maxChars = 3500): string {
  const flows = workflowsFor(kind);
  if (!flows.length) return "";
  let out = "\nWORKFLOWS (follow these steps in order; check each acceptance line before moving on):\n";
  for (const w of flows) {
    const block = `\n${w.title}:\n${w.steps.map((s, i) => `${i + 1}. ${s.title}: ${s.accept}`).join("\n")}\n`;
    if (out.length + block.length > maxChars) break;
    out += block;
  }
  return out;
}

export interface WorkflowRunStep {
  id: string;
  title: string;
  status: "done" | "needs_input" | "skipped";
  note?: string;
}

/** Status of each EPK workflow step for one build (shown with the gate report). */
export function epkWorkflowStatus(ctx: {
  inputs: EpkSubmissionInputs;
  hasDiscography: boolean;
  soundSummarized: boolean;
  engagementScored: boolean;
  hasPress: boolean;
  biosOk: boolean;
  rendered: boolean;
  qaPassed: boolean;
}): WorkflowRunStep[] {
  const flow = workflowById("epk-build")!;
  const status: Record<string, WorkflowRunStep["status"]> = {
    intake: ctx.inputs.artistName && ctx.inputs.emailAddress ? "done" : "needs_input",
    "music-metadata": ctx.hasDiscography ? "done" : "needs_input",
    "music-theme": ctx.soundSummarized || ctx.inputs.musicTheme ? "done" : "skipped",
    "social-data": ctx.inputs.socialStats?.length ? "done" : "needs_input",
    engagement: ctx.engagementScored ? "done" : "skipped",
    links: ctx.hasPress ? "done" : "skipped",
    discography: ctx.hasDiscography ? "done" : "skipped",
    enhanced: "done",
    bios: ctx.biosOk ? "done" : "needs_input",
    design: "done",
    render: ctx.rendered && ctx.qaPassed ? "done" : "needs_input",
  };
  const notes: Record<string, string> = {
    "music-theme": "Needs 4+ analysed previews (upload tracks to the catalog)",
    engagement: "Needs 2+ platforms with audience and recent posts",
    links: "No press links yet",
  };
  return flow.steps.map((s) => ({ id: s.id, title: s.title, status: status[s.id] ?? "done", note: status[s.id] === "done" ? undefined : notes[s.id] }));
}
