/**
 * Artispreneur marketing-site content model + data loaders.
 *
 * Sources of truth:
 * - data/courses.json — 17 courses / 146 modules seeded from Drive (seed-courses.json)
 * - data/directory-sample.json — 153-listing sample of the industry directory
 * - Launch services below — hardcoded from the v1 blueprint (§3)
 */

import coursesRaw from "../data/courses.json";
import directoryRaw from "../data/directory-sample.json";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

/* ------------------------------------------------------------------ */
/* Courses                                                             */
/* ------------------------------------------------------------------ */

export interface CourseModule {
  n: string;
  title: string;
  video_url: string;
  drive_video_file?: string;
  drive_file_id?: string;
  drive_filename?: string;
}

export interface Course {
  slug: string;
  title: string;
  level: string;
  category: string;
  excerpt: string;
  video_url: string;
  youtube_id?: string;
  youtube_url?: string;
  modules: CourseModule[];
  module_count: number;
  duration_min: number | null;
  duration_note: string;
  tags: string[];
}

const courses = coursesRaw as unknown as Course[];

export function getCourses(): Course[] {
  return courses;
}

export function getCourse(slug: string): Course | undefined {
  return courses.find((c) => c.slug === slug);
}

export function getCourseCategories(): string[] {
  const seen = new Set<string>();
  for (const c of courses) seen.add(c.category);
  return Array.from(seen).sort();
}

export function getCourseSlugs(): string[] {
  return courses.map((c) => c.slug);
}

/**
 * Written lesson guide sourced from the Artispreneur Academy Drive archive
 * (data/lessons/<slug>.md). Returns null when a course has no guide yet.
 */
export function getLessonGuide(slug: string): string | null {
  const path = join(process.cwd(), "data", "lessons", `${slug}.md`);
  if (!existsSync(path)) return null;
  try {
    return readFileSync(path, "utf-8");
  } catch {
    return null;
  }
}

/** Public URL of the downloadable course ebook PDF, or null when absent. */
export function getLessonEbookHref(slug: string): string | null {
  const path = join(process.cwd(), "public", "ebooks", `${slug}.pdf`);
  return existsSync(path) ? `/ebooks/${slug}.pdf` : null;
}

export function getRelatedCourses(course: Course, count = 3): Course[] {
  const sameCat = courses.filter(
    (c) => c.slug !== course.slug && c.category === course.category
  );
  const rest = courses.filter(
    (c) => c.slug !== course.slug && c.category !== course.category
  );
  return [...sameCat, ...rest].slice(0, count);
}

/* ------------------------------------------------------------------ */
/* Directory (data-platform sample)                                    */
/* ------------------------------------------------------------------ */

export interface DirectoryListing {
  name: string;
  category: string;
  city: string;
  state: string;
  url: string;
  description: string;
  verified: boolean;
  genres: string[];
}

const directoryListings = directoryRaw as unknown as DirectoryListing[];

export function getDirectoryListings(): DirectoryListing[] {
  return directoryListings;
}

export function getDirectoryCategories(): string[] {
  const seen = new Set<string>();
  for (const l of directoryListings) seen.add(l.category);
  return Array.from(seen).sort();
}

export function getDirectoryStates(): string[] {
  const seen = new Set<string>();
  for (const l of directoryListings) if (l.state) seen.add(l.state);
  return Array.from(seen).sort();
}

export function getDirectoryGenres(): string[] {
  const seen = new Set<string>();
  for (const l of directoryListings)
    for (const g of l.genres) seen.add(g);
  return Array.from(seen).sort();
}

/* ------------------------------------------------------------------ */
/* Launch services (12) — the "label services arm," reframed           */
/* ------------------------------------------------------------------ */

export type PricingTier =
  | { kind: "free" }
  | { kind: "free-preview" }
  | { kind: "one-time"; amount: string }
  | { kind: "workspace" };

export interface Service {
  slug: string;
  name: string;
  department: string;
  tagline: string;
  blurb: string;
  pricing: PricingTier;
  pricingLabel: string;
  skillRefs: string[];
  whatItDoes: string[];
  howItWorks: string[];
  courseSlug?: string;
}

export const DEPARTMENTS = [
  "Brand & Identity",
  "Release & Distribution",
  "Business & Legal",
  "Promotion & PR",
  "Booking & Touring",
  "Sync & Licensing",
  "Content & Creation",
  "Outreach Engine",
] as const;

export const SERVICES: Service[] = [
  {
    slug: "epk-builder",
    name: "EPK Builder",
    department: "Brand & Identity",
    tagline: "Your digital resume, done in an afternoon.",
    blurb:
      "Your digital resume — bio, focus track, photos, tech rider, one-sheet. The flagship: bookers, press, and playlists take one look and know you're serious.",
    pricing: { kind: "one-time", amount: "$29" },
    pricingLabel: "$29 one-time",
    skillRefs: ["epk-builder-gpt", "create-an-epk"],
    whatItDoes: [
      "Generates a complete electronic press kit: bio, focus track, photos, tech rider, and one-sheet",
      "Pulls your catalog and bio together so nothing is retyped twice",
      "Exports a share-ready EPK link you can send to bookers, press, and playlist curators",
    ],
    howItWorks: [
      "Answer a few questions about your sound, story, and latest release",
      "The service drafts your bio, one-sheet, and rider from your catalog",
      "Review, tweak, and publish — your EPK link is ready to send",
    ],
    courseSlug: "how-to-brand-yourself-as-an-artist",
  },
  {
    slug: "bio-writer",
    name: "Bio Writer",
    department: "Brand & Identity",
    tagline: "Platform-ready bios in every length.",
    blurb:
      "Platform-ready bios in every length — Spotify short, press long, IG punchy. One story, cut right for every room it walks into.",
    pricing: { kind: "free-preview" },
    pricingLabel: "Free preview",
    skillRefs: ["artist-bio-creator"],
    whatItDoes: [
      "Writes your artist bio in short (150 chars), standard (250 words), and long (press-ready) lengths",
      "Tuned per platform: Spotify, press kit, Instagram, festival applications",
      "Keeps your story consistent everywhere fans find you",
    ],
    howItWorks: [
      "Drop in your rough story, influences, and recent wins",
      "The service cuts it into every length and tone you need",
      "Copy, paste, publish — no more rewriting your bio every month",
    ],
    courseSlug: "how-to-brand-yourself-as-an-artist",
  },
  {
    slug: "venue-finder",
    name: "Venue Finder",
    department: "Booking & Touring",
    tagline: "Booking contacts by city — capacity, genre fit, submission prefs.",
    blurb:
      "Booking contacts by city — capacity, genre fit, submission preferences. Stop cold-emailing blind; pitch the rooms that actually book your kind of act.",
    pricing: { kind: "free-preview" },
    pricingLabel: "Free preview",
    skillRefs: ["venyou"],
    whatItDoes: [
      "Finds venues matched to your genre, draw, and city",
      "Shows capacity, genre fit, and how each venue wants to be contacted",
      "Links into the Directory so you can save and track your targets",
    ],
    howItWorks: [
      "Tell it your genre, city, and realistic draw",
      "Get a ranked list of bookable rooms with submission details",
      "Save targets to your workspace and work the list with Pitch Sequences",
    ],
    courseSlug: "how-to-promote-your-own-shows",
  },
  {
    slug: "release-engine",
    name: "Release Engine",
    department: "Release & Distribution",
    tagline: "Rollout plan, timelines, checklists for drop week.",
    blurb:
      "Rollout plan, timelines, and checklists for drop week. Your release stops being a hope and starts being a plan.",
    pricing: { kind: "free-preview" },
    pricingLabel: "Free preview",
    skillRefs: ["release-music-with-dsp"],
    whatItDoes: [
      "Builds a week-by-week rollout timeline from announcement to release day",
      "Checklists for distribution, metadata, pitching, and promo assets",
      "Aligns your promo, content, and outreach so nothing lands late",
    ],
    howItWorks: [
      "Enter your release date and focus track",
      "Get a countdown timeline with every task assigned to a week",
      "Work the checklist — the engine keeps you on schedule",
    ],
    courseSlug: "how-to-distribute-your-music",
  },
  {
    slug: "royalty-registration",
    name: "Royalty Registration",
    department: "Release & Distribution",
    tagline: "ASCAP / BMI / SESAC walkthrough so you actually get paid.",
    blurb:
      "ASCAP / BMI / SESAC walkthrough so you actually get paid. Writer vs. publisher accounts explained, then your works get registered right the first time.",
    pricing: { kind: "free" },
    pricingLabel: "Free",
    skillRefs: ["reggie-pro", "register-with-pro"],
    whatItDoes: [
      "Walks you through ASCAP, BMI, or SESAC registration step by step",
      "Explains writer vs. publisher accounts so you don't leave money behind",
      "Registers your works with the right splits attached",
    ],
    howItWorks: [
      "Pick your PRO — the service explains the tradeoffs in plain English",
      "It guides each field of the registration with you",
      "Confirm your works are registered, then claim unclaimed royalties with Track Claiming",
    ],
    courseSlug: "how-to-register-with-a-p-r-o",
  },
  {
    slug: "campaign-architect",
    name: "Campaign Architect",
    department: "Promotion & PR",
    tagline: "Multi-channel promo plan — blogs, playlists, radio, social, sync.",
    blurb:
      "Multi-channel promo plan — blogs, playlists, radio, social, sync. One campaign, every channel, sequenced so each push feeds the next.",
    pricing: { kind: "workspace" },
    pricingLabel: "Workspace",
    skillRefs: ["ar-campaign-architect"],
    whatItDoes: [
      "Designs a full promo campaign across blogs, playlists, radio, social, and sync",
      "Sequences channels so playlist adds feed press, press feeds radio, radio feeds sync",
      "Pairs with Target Finder and Pitch Sequences to execute the plan",
    ],
    howItWorks: [
      "Describe your release, audience, and budget",
      "Get a channel-by-channel campaign blueprint with timing",
      "Run it from your workspace — the agent executes each wave with you",
    ],
    courseSlug: "how-to-submit-music-to-blogs-playlists",
  },
  {
    slug: "songwriting-partner",
    name: "Songwriting Partner",
    department: "Content & Creation",
    tagline: "Lyrics, concepts, full song structures across genres.",
    blurb:
      "Lyrics, concepts, and full song structures across genres. The co-writer who never sleeps, never judges, and always brings ideas.",
    pricing: { kind: "free-preview" },
    pricingLabel: "Free preview",
    skillRefs: ["songbyrd", "songwriting-and-ai-music"],
    whatItDoes: [
      "Co-writes lyrics, concepts, and full song structures in your genre",
      "Generates hooks, verses, bridges, and alternate angles on your theme",
      "Keeps your voice — it writes with you, not over you",
    ],
    howItWorks: [
      "Bring a theme, a line, or a half-finished song",
      "The partner returns drafts, structures, and options to react to",
      "You keep what hits, cut what doesn't — the song stays yours",
    ],
  },
  {
    slug: "sync-guide",
    name: "Sync Licensing Guide",
    department: "Sync & Licensing",
    tagline: "Supervisors, libraries, sync-ready tracks, the business of placements.",
    blurb:
      "Supervisors, libraries, sync-ready tracks — the business of placements. Learn where your songs fit in film, TV, ads, and games, and how to pitch them.",
    pricing: { kind: "free-preview" },
    pricingLabel: "Free preview",
    skillRefs: ["syncmaster"],
    whatItDoes: [
      "Maps the sync world: supervisors, libraries, and how placements actually happen",
      "Assesses which of your tracks are sync-ready and what's missing (stems, metadata)",
      "Builds a pitch list of supervisors and libraries matched to your sound",
    ],
    howItWorks: [
      "Audit your catalog for sync-readiness: stems, metadata, one-stops",
      "Get a map of where your sound fits: TV, film, ads, games",
      "Pitch with targeting lists pulled from the Directory",
    ],
    courseSlug: "how-to-license-your-music",
  },
  {
    slug: "tour-planner",
    name: "Tour Planner",
    department: "Booking & Touring",
    tagline: "Routes, budgets, advancing shows, deal structures.",
    blurb:
      "Routes, budgets, advancing shows, deal structures. A weekend run or a month on the road — planned like a business, not a hope.",
    pricing: { kind: "workspace" },
    pricingLabel: "Workspace",
    skillRefs: ["tour-tracker"],
    whatItDoes: [
      "Plans routes that minimize dead miles and maximize paydays",
      "Budgets every line: gas, lodging, guarantees vs. door deals, merch",
      "Generates advancing checklists and deal memos for every show",
    ],
    howItWorks: [
      "Set your dates, region, and routing constraints",
      "Get a route with budgets and deal structures per show",
      "Advance each date from your workspace with checklists that travel with you",
    ],
    courseSlug: "how-to-promote-your-own-shows",
  },
  {
    slug: "contract-assistant",
    name: "Contract Assistant",
    department: "Business & Legal",
    tagline: "Split sheets, collab agreements, fair-terms review.",
    blurb:
      "Split sheets, collab agreements, and fair-terms review. Sign nothing you don't understand — this one reads the fine print with you.",
    pricing: { kind: "workspace" },
    pricingLabel: "Workspace",
    skillRefs: ["music-contract-assistant"],
    whatItDoes: [
      "Drafts split sheets and simple collaboration agreements",
      "Reviews contracts in plain English and flags unfair terms",
      "Keeps a record of every deal you sign in your workspace",
    ],
    howItWorks: [
      "Upload the contract or describe the deal",
      "Get a plain-English breakdown: what it says, what's fair, what's a red flag",
      "Decide with eyes open — not legal advice, but real clarity",
    ],
    courseSlug: "how-to-copyright-your-music",
  },
  {
    slug: "business-plan",
    name: "Artist Business Plan",
    department: "Business & Legal",
    tagline: "Your creative vision turned into a real plan.",
    blurb:
      "Your creative vision turned into a real plan — revenue, audience, milestones. The document that turns 'I'm an artist' into 'I run an artist business.'",
    pricing: { kind: "free-preview" },
    pricingLabel: "Free preview",
    skillRefs: ["artist-business-plan"],
    whatItDoes: [
      "Turns your vision into a structured business plan: revenue, audience, milestones",
      "Maps how money actually flows in: streaming, shows, merch, sync, licensing",
      "Gives you a document investors, grantmakers, and partners take seriously",
    ],
    howItWorks: [
      "Answer guided questions about your goals, audience, and income streams",
      "The service drafts the full plan — revenue model, milestones, timelines",
      "Refine it with the agent until it reads like you, but sharper",
    ],
    courseSlug: "how-to-setup-an-llc",
  },
  {
    slug: "email-engine",
    name: "Email Engine",
    department: "Promotion & PR",
    tagline: "Newsletters and announcements fans actually open.",
    blurb:
      "Newsletters and announcements your fans actually open. Build the list, write the email, keep the relationship — on your terms, not an algorithm's.",
    pricing: { kind: "free-preview" },
    pricingLabel: "Free preview",
    skillRefs: ["e-milly"],
    whatItDoes: [
      "Drafts newsletters, release announcements, and tour updates fans open",
      "Pairs with the CRM course so your list grows with your career",
      "Templates and cadences tuned for independent artists",
    ],
    howItWorks: [
      "Tell it what you're announcing and who it's for",
      "Get a drafted email — subject lines included — in your voice",
      "Send through your provider and watch your list, not the algorithm, do the work",
    ],
    courseSlug: "how-to-setup-a-crm",
  },
];

export function getServices(): Service[] {
  return SERVICES;
}

export function getService(slug: string): Service | undefined {
  return SERVICES.find((s) => s.slug === slug);
}

export function getServiceSlugs(): string[] {
  return SERVICES.map((s) => s.slug);
}

export function getServicesByDepartment(dept: string): Service[] {
  return SERVICES.filter((s) => s.department === dept);
}

/* ------------------------------------------------------------------ */
/* Artist Shop — "Welcome to the Artist Shop"                                  */
/* ------------------------------------------------------------------ */
/* Source of truth: workspace/your_files/artispreneur-marketplace/     */
/* LABEL-SERVICES-MARKETPLACE.md (frozen 2026-09-12). 33 priced skills */
/* (the 34th, music-contract-agent, is TBD). One login, one wallet,    */
/* one dashboard — every skill is a bot-powered service.               */

export interface MarketplaceSkill {
  slug: string;
  name: string;
  group: string;
  price: string;
  blurb: string;
}

export const MARKETPLACE_GROUPS: { name: string; skills: MarketplaceSkill[] }[] = [
  {
    name: "Studio",
    skills: [
      { slug: "create-an-epk", name: "EPK Builder", group: "Studio", price: "$29", blurb: "Full media kit: bio, focus track + links, photos, tech rider stub, one-sheet." },
      { slug: "create-an-artist-bio", name: "Artist Bio Writer", group: "Studio", price: "$12", blurb: "50, 150, and 400-word bios — one story, every format." },
      { slug: "create-brand-logo", name: "Brand Logo", group: "Studio", price: "$19", blurb: "Wordmark and lockup brief for your artist brand." },
      { slug: "write-brand-guidelines", name: "Brand Guidelines", group: "Studio", price: "$29", blurb: "Voice, palette, type, and merch rules — your brand bible." },
    ],
  },
  {
    name: "Contracts",
    skills: [
      { slug: "create-split-sheet-agreement", name: "Split Sheet Agreement", group: "Contracts", price: "$19", blurb: "Writer and producer splits, documented right." },
      { slug: "license-music", name: "Music Licensing Brief", group: "Contracts", price: "$19", blurb: "Sync and license brief, ready to send." },
    ],
  },
  {
    name: "Legal entity",
    skills: [
      { slug: "get-ein", name: "EIN Registration", group: "Legal entity", price: "$19", blurb: "Federal employer ID — the IRS charges nothing, we do the paperwork with you." },
      { slug: "create-llc", name: "LLC Formation", group: "Legal entity", price: "$49", blurb: "Your LLC filing in motion, state fees only." },
      { slug: "create-c-corp", name: "C-Corp Formation", group: "Legal entity", price: "$79", blurb: "Incorporate as a C-corp, done right." },
    ],
  },
  {
    name: "Finance",
    skills: [
      { slug: "open-business-bank-account", name: "Business Bank Account", group: "Finance", price: "$12", blurb: "Bank-ready checklist and setup walkthrough." },
      { slug: "manage-business-expenses", name: "Expense Manager", group: "Finance", price: "$15", blurb: "Track every dollar your music business spends." },
      { slug: "file-business-taxes", name: "Business Tax Filing", group: "Finance", price: "$49", blurb: "File your business taxes without the headache." },
      { slug: "track-royalties-on-dsps", name: "Royalty Tracker", group: "Finance", price: "$25", blurb: "Track royalties across every streaming platform." },
      { slug: "write-a-business-plan", name: "Business Plan", group: "Finance", price: "$39", blurb: "A real plan for your music business." },
    ],
  },
  {
    name: "Publishing & PRO",
    skills: [
      { slug: "register-with-pro", name: "PRO Registration", group: "Publishing & PRO", price: "$15", blurb: "ASCAP, BMI, or SESAC — set up right the first time." },
      { slug: "register-tracks-with-pro", name: "Track Registration", group: "Publishing & PRO", price: "$19", blurb: "Register your works so royalties find you." },
      { slug: "claim-tracks-with-pro", name: "Unclaimed Royalties", group: "Publishing & PRO", price: "$15", blurb: "Claim the royalties already owed to you." },
    ],
  },
  {
    name: "Release & DSP",
    skills: [
      { slug: "set-up-dsp", name: "DSP Setup", group: "Release & DSP", price: "$15", blurb: "Get your artist profiles live everywhere." },
      { slug: "release-music-with-dsp", name: "Release Engine", group: "Release & DSP", price: "$29", blurb: "Rollout plan plus a drop-week checklist that actually ships." },
    ],
  },
  {
    name: "Catalogue",
    skills: [
      { slug: "extract-metadata-from-track", name: "Metadata Extractor", group: "Catalogue", price: "$9", blurb: "Pull clean metadata from any track." },
      { slug: "transcribe-lyrics", name: "Lyric Transcriber", group: "Catalogue", price: "$9", blurb: "Accurate lyric transcription from your audio." },
      { slug: "upload-track-to-catalogue", name: "Catalog Upload", group: "Catalogue", price: "$9", blurb: "Get your track into your catalog, properly tagged." },
    ],
  },
  {
    name: "Content & marketing",
    skills: [
      { slug: "create-content-calendar", name: "Content Calendar", group: "Content & marketing", price: "$15", blurb: "A posting plan that keeps you consistent." },
      { slug: "generate-social-media-content", name: "Social Content Pack", group: "Content & marketing", price: "$15", blurb: "Posts written in your voice, ready to publish." },
      { slug: "create-lyric-video", name: "Lyric Video", group: "Content & marketing", price: "$19", blurb: "A lyric video for your next release." },
      { slug: "write-music-video-treatment", name: "Video Treatment", group: "Content & marketing", price: "$25", blurb: "A shoot-ready treatment for your music video." },
      { slug: "upload-music-video-to-youtube", name: "YouTube Upload", group: "Content & marketing", price: "$12", blurb: "Your video live on YouTube, optimized." },
      { slug: "analyze-social-media-engagement", name: "Engagement Audit", group: "Content & marketing", price: "$19", blurb: "See what's working and what to fix." },
    ],
  },
  {
    name: "Merch",
    skills: [
      { slug: "create-merch-designs", name: "Merch Designs", group: "Merch", price: "$25", blurb: "Merch your fans actually want to wear." },
      { slug: "set-up-merch-drop-shipping", name: "Merch Fulfillment", group: "Merch", price: "$25", blurb: "Print-on-demand merch with zero inventory." },
    ],
  },
  {
    name: "Outreach",
    skills: [
      { slug: "add-music-to-collaborative-playlist", name: "Playlist Pitching", group: "Outreach", price: "$15", blurb: "Get your music onto collaborative playlists." },
    ],
  },
  {
    name: "Meta",
    skills: [
      { slug: "build-an-agent", name: "Build an Agent", group: "Meta", price: "$29", blurb: "Build your own AI agent on the platform." },
      { slug: "build-a-skill", name: "Build a Skill", group: "Meta", price: "$19", blurb: "Turn your workflow into a sellable skill." },
    ],
  },
];

export function getMarketplaceSkillCount(): number {
  return MARKETPLACE_GROUPS.reduce((n, g) => n + g.skills.length, 0);
}

/** GaTa promo video (Artispreneur YouTube). */
export const PROMO_VIDEO_ID = "fPre7sY1m2o";

/* ------------------------------------------------------------------ */
/* Free package — Business Registration Setup                         */
/* ------------------------------------------------------------------ */

export interface FreePackageStep {
  n: number;
  title: string;
  description: string;
  note?: string;
  courseSlug?: string;
}

export const FREE_PACKAGE_STEPS: FreePackageStep[] = [
  {
    n: 1,
    title: "EIN registration",
    description:
      "The agent drives the IRS EIN application at IRS.gov with you — you answer one question at a time, review every field, and submit. The IRS charges nothing for an EIN.",
    note: "IRS EIN applications run during IRS hours: Mon–Fri 6am–1am ET, Sat 6am–9pm ET, Sun 6pm–midnight ET.",
    courseSlug: "how-to-register-an-e-i-n",
  },
  {
    n: 2,
    title: "LLC setup",
    description:
      "File directly on your Secretary of State's website — no middleman admin or service fees, just the state filing fee. Guided entity choice first: LLC vs. sole prop, explained in plain English.",
    courseSlug: "how-to-setup-an-llc",
  },
  {
    n: 3,
    title: "Business bank account",
    description:
      "A guided checklist of what banks require — EIN, articles of organization, ID — plus appointment prep and exactly what to ask for when you walk in.",
    courseSlug: "how-to-setup-a-business-bank-account",
  },
  {
    n: 4,
    title: "P.R.O. setup",
    description:
      "ASCAP / BMI / SESAC registration walkthrough. Writer vs. publisher accounts explained so you register correctly the first time.",
    courseSlug: "how-to-register-with-a-p-r-o",
  },
  {
    n: 5,
    title: "Track registration & claiming",
    description:
      "Register your works with your P.R.O., then hunt down unclaimed royalties and unmatched works — money that's already yours, sitting in the system.",
    courseSlug: "how-to-add-songs-to-your-pro",
  },
];

/* ------------------------------------------------------------------ */
/* Shared copy                                                         */
/* ------------------------------------------------------------------ */

export const TAGLINE = "Art Means Business.";
export const HERO_HEADLINE = "Learn everything the industry never taught you.";
export const HERO_SUBHEAD =
  "Artispreneur is the academy + toolkit for independent artists who run their career like a business. Watch a course, find your people, then hand the busywork to an AI service that does it with you.";
export const FLYWHEEL_LINE =
  "Learn it in the Academy. Find who in the Directory. Automate it in Services. Run it all from your workspace.";
