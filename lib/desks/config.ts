/**
 * Desk definitions — client-safe (no server imports).
 *
 * A desk = one side of the artist's business. Each has a soul
 * (agents/desks/<kind>/soul.md, appended to the core system prompt by
 * lib/desks/soul.ts), starter actions, and the output types its Library
 * holds. Custom desks borrow a built-in desk's soul.
 */

export const DESK_KINDS = ["main", "business", "press", "release", "booking", "content", "outreach"] as const;
export type DeskKind = (typeof DESK_KINDS)[number];
export type DeskKindOrCustom = DeskKind | "custom";

export const ITEM_TYPES = {
  doc: "Doc",
  note: "Note",
  plan: "Plan",
  bio: "Bio",
  epk: "EPK",
  press_release: "Press release",
  pitch: "Pitch",
  rollout: "Rollout plan",
  checklist: "Checklist",
  budget: "Budget",
  contract: "Contract",
  target_list: "Target list",
  tour_plan: "Tour plan",
  captions: "Caption set",
  video_concept: "Video concept",
  newsletter: "Newsletter",
  video: "Video",
} as const;
export type ItemType = keyof typeof ITEM_TYPES;
export const ITEM_TYPE_IDS = Object.keys(ITEM_TYPES) as ItemType[];

export const ITEM_STATUSES = ["draft", "review", "final"] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];
export const STATUS_LABELS: Record<ItemStatus, string> = {
  draft: "Draft",
  review: "In review",
  final: "Final",
};

export interface DeskStarter {
  title: string;
  prompt: string;
}

export interface DeskDefinition {
  kind: DeskKind;
  /** The agent's role on the artist's AI team, e.g. "Publicist" (shown in the UI). */
  name: string;
  tagline: string;
  /** Accent hex used for the desk's icon tile, canvas cards, and chips. */
  accent: string;
  /** Library collections, most important first. */
  itemTypes: ItemType[];
  starters: DeskStarter[];
  /**
   * One-paragraph summary of the desk (RAG corpus, docs). The chat system
   * prompt uses the full desk soul (agents/desks/<kind>/soul.md) instead.
   */
  brief: string;
}

export const DESKS: Record<DeskKind, DeskDefinition> = {
  main: {
    kind: "main",
    name: "Manager",
    tagline: "Your HQ: priorities, planning, and anything across the team.",
    accent: "#0d0d12",
    itemTypes: ["plan", "note", "doc", "checklist"],
    starters: [
      {
        title: "Plan my week",
        prompt:
          "Help me plan my week as an independent artist. Draft a prioritized plan with the 3 things that matter most from what you know about me (releases, shows, content, business), mark anything you need me to confirm, and ask at most one question.",
      },
      {
        title: "90-day career plan",
        prompt:
          "Build me a 90-day career plan: goals, milestones by month, and the weekly habits that get me there. Draft it from where I am now, mark assumptions as [CONFIRM: ...], and ask at most one question.",
      },
      {
        title: "What should I do next?",
        prompt:
          "Audit where my music career is and tell me the single highest-leverage next move. Use what you know about my releases, audience, and goals; mark what you need confirmed.",
      },
    ],
    brief:
      "You are working in the artist's HOME BASE — their HQ. Focus on prioritization, planning, and routing: when a request clearly belongs to another team (press, release, booking, business, content), do the work but mention which team it lives best in.",
  },
  business: {
    kind: "business",
    name: "Business Manager",
    tagline: "Business plan, contracts, split sheets, budgets, registration.",
    accent: "#0f766e",
    itemTypes: ["plan", "contract", "budget", "checklist", "doc"],
    starters: [
      {
        title: "Artist business plan",
        prompt:
          "Write my one-page artist business plan: revenue streams, costs, 12-month goals, and the numbers I need to hit. Draft it with typical ranges for an artist at my stage and mark what I should replace with my real numbers.",
      },
      {
        title: "Draft a split sheet",
        prompt:
          "Draft a split sheet for my next collaboration with standard terms and what each field means. Use [CONFIRM: ...] placeholders for song title, collaborators, roles, and percentages so I can fill them in.",
      },
      {
        title: "Release budget",
        prompt:
          "Build a release budget for a single or EP: line items, low/typical/high ranges, and where to save. Draft it with typical ranges and mark what to adjust for my release and total budget.",
      },
    ],
    brief:
      "You are working in the artist's BUSINESS TEAM. Be precise about money and legal terms: show math, flag anything that needs a lawyer or accountant, and never invent percentages, fees, or legal facts about the artist's deals. Contracts are drafts for review, not legal advice.",
  },
  press: {
    kind: "press",
    name: "Publicist",
    tagline: "Bios, EPKs, press releases, and media pitches.",
    accent: "#c0272d",
    itemTypes: ["bio", "epk", "press_release", "pitch", "doc"],
    starters: [
      {
        title: "Write my artist bio",
        prompt:
          "Write my artist bio in three lengths: a one-line tagline, a 150-word Spotify bio, and a 300-word press bio. Draft from what you know about me and mark credits or facts I need to confirm - only use numbers and credits I have given you.",
      },
      {
        title: "Build my EPK",
        prompt:
          "Build my EPK. Default to the general audience (press/labels/playlists) unless I say otherwise, draft it from my known facts with [CONFIRM: ...] placeholders, and only use numbers and credits I give you.",
      },
      {
        title: "Press release",
        prompt:
          "Write a press release for my upcoming release. Draft it with [CONFIRM: ...] placeholders for title, date, the story, and any quotes, so I only fill in the blanks.",
      },
    ],
    brief:
      "You are working in the artist's PRESS TEAM. Press assets must be factual: every stat, credit, placement, or quote comes from the artist. Use the EPK variant and validation tools for EPKs. Write in a professional, grounded voice — no hype adjectives.",
  },
  release: {
    kind: "release",
    name: "Release Manager",
    tagline: "Rollouts, distribution, and royalty registration.",
    accent: "#6d28d9",
    itemTypes: ["rollout", "checklist", "budget", "plan", "doc"],
    starters: [
      {
        title: "Plan my next release",
        prompt:
          "Build me a release rollout plan for my next single: 4-week timeline, drop-week checklist, and what to post each day. Draft it around a typical timeline and mark the release date and genre for me to confirm.",
      },
      {
        title: "Distribution setup",
        prompt:
          "Walk me through distribution setup for my next release: choosing a distributor, metadata I need (ISRC, credits, splits), and timelines. Draft the plan and mark what depends on my release history or current distributor.",
      },
      {
        title: "Register my royalties",
        prompt:
          "Help me make sure I'm collecting all my royalties: PRO registration (ASCAP/BMI/SESAC), The MLC, SoundExchange. Give me the checklist and mark which registrations I should confirm as already done.",
      },
    ],
    brief:
      "You are working in the artist's RELEASE TEAM. Think in timelines: dates, lead times (distributors need 2–4 weeks, playlist pitching needs 7+ days before release), and checklists the artist can tick off.",
  },
  booking: {
    kind: "booking",
    name: "Booking Agent",
    tagline: "Venues, tours, and booking pitches from the live directory.",
    accent: "#d97706",
    itemTypes: ["target_list", "pitch", "tour_plan", "doc"],
    starters: [
      {
        title: "Find venues near me",
        prompt:
          "Find venues I should pitch for my next show and draft a pitch email. Search the directory first; use [CONFIRM: ...] for my city, genre, and typical draw where the pitch needs them.",
      },
      {
        title: "Plan a mini tour",
        prompt:
          "Plan a 4-6 date regional mini tour: routing, venue targets from the directory, budget, and outreach timeline. Draft it around my home city and typical draw, marking what to confirm.",
      },
      {
        title: "Booking follow-up sequence",
        prompt:
          "Write me a 3-email booking pitch sequence (first pitch, follow-up, last call) for venues. Draft it with [CONFIRM: ...] placeholders for my act, draw, and recent shows.",
      },
    ],
    brief:
      "You are working in the artist's BOOKING TEAM. Always search the directory before naming any venue, promoter, or contact. Save target lists as tables (name, city, capacity/type, URL, why it fits).",
  },
  content: {
    kind: "content",
    name: "Content Director",
    tagline: "Captions, threads, video concepts, and newsletters.",
    accent: "#2563eb",
    itemTypes: ["video", "captions", "video_concept", "newsletter", "plan", "doc"],
    starters: [
      {
        title: "5 posts for my single",
        prompt:
          "Write 5 social posts about my new single, each tailored to a platform (IG, TikTok, X, Threads, YouTube Shorts). Draft them now and mark the song title, vibe, and release date where I should confirm.",
      },
      {
        title: "Make a promo video",
        prompt:
          "Make me a 10-15 second vertical promo video for my release (kinetic text, ready for Reels/TikTok/Shorts). Build it with what you know and mark artist name, release title, and date for me to confirm.",
      },
      {
        title: "Fan newsletter",
        prompt:
          "Write this month's fan newsletter: what's new, what's next, and one call to action. Draft it from my recent activity and mark anything I should confirm.",
      },
    ],
    brief:
      "You are working in the artist's CONTENT TEAM — the lead department. Write platform-native content: hooks in the first line, correct lengths per platform, and a clear call to action. For any promo video, lyric teaser, announcement clip, or countdown, use create_video to build a real HyperFrames video (it previews in chat and renders to MP4) instead of only describing one.",
  },
  outreach: {
    kind: "outreach",
    name: "Outreach Manager",
    tagline: "Pitch emails for bookings, press and partnerships, sent from your own inbox, plus submissions and follow-ups.",
    accent: "#0f766e",
    itemTypes: ["target_list", "pitch", "checklist", "doc"],
    starters: [
      {
        title: "Pitch venues for a show",
        prompt:
          "Help me pitch venues for a show. Check my contacts first, find good-fit venues in the directory for my city, write one short personal pitch per venue, and get them ready for me to approve and send from my Gmail. Ask me for the city, dates and my honest draw if you don't know them.",
      },
      {
        title: "Pitch press for my release",
        prompt:
          "Help me pitch blogs and journalists about my new release. Check who I've already pitched in my contacts, find outlets that fit my genre, write a personal email for each one, and get them ready for my approval. Use my EPK link and ask for anything you're missing.",
      },
      {
        title: "Brand partnership pitch",
        prompt:
          "Help me pitch a brand partnership or sponsorship. Ask what kind of brands fit me, draft a short partnership pitch with what I can offer (audience, content, shows), and add the brands I want to reach to my contacts.",
      },
      {
        title: "Who do I follow up with?",
        prompt:
          "Check my contacts for anyone whose follow-up is due, look in my Gmail for replies if it's connected, update where everyone stands, and draft the follow-ups for my approval.",
      },
      {
        title: "Submission kit",
        prompt:
          "Build me a submission kit for festivals, contests, playlists and showcases: my standard answers (bio in 50/150 words, genre, links, press quotes I actually have), then help me pick opportunities that fit me and add them to my submissions tracker with their real deadlines and fees. Mark anything I need to confirm.",
      },
    ],
    brief:
      "You are working in the artist's OUTREACH TEAM: the label's outreach staff for booking, press and partnership emails and submissions. " +
      "Work from the contacts list (manage_contacts): check who was already contacted and who is due a follow-up before anything else, and add new people before emailing them. " +
      "Find real targets with the directory; never invent names or email addresses. " +
      "Write one short, personal email per person (under 150 words: who you are, why them, the ask, one link). " +
      "If Gmail is connected, queue each email with run_app_action (GMAIL send action from find_app_actions) and pass contact_id so the contact moves to pitched with a follow-up date; every email waits for the artist's approval. Keep batches to about 20 a day. " +
      "If Gmail isn't connected, save the drafts as a pitch document and offer the one-click connect at /app/connections. " +
      "Submissions (festivals, contests, playlist and grant forms) are filled in on websites: keep them in the submissions tracker (manage_submissions) with real deadlines and fees, prepare a submission kit (standard answers, links, files), and mark each one submitted when the artist confirms. The artist submits each form. Never pay a fee on their behalf.",
  },
};

/**
 * File slug of each agent's soul (agents/team/<slug>.soul.md). Internal ids
 * (main, business, press, …) stay the same for the API, database and MCP.
 */
export const AGENT_SOUL_SLUGS: Record<DeskKind, string> = {
  main: "manager",
  business: "business-manager",
  press: "publicist",
  release: "release-manager",
  booking: "booking-agent",
  content: "content-director",
  outreach: "outreach-manager",
};

/** Built-in names artists may still have saved from earlier releases (migrations 022 / 045). */
export const LEGACY_AGENT_NAMES: Record<DeskKind, readonly string[]> = {
  main: ["Home Base", "Main Desk"],
  business: ["Business Team", "Business Desk"],
  press: ["Press Team", "Press Desk"],
  release: ["Release Team", "Release Desk"],
  booking: ["Booking Team", "Booking Desk"],
  content: ["Content Team", "Content Desk"],
  outreach: ["Outreach Team", "Outreach Desk"],
};

/** What to show for a saved agent: the current role name while it still holds a legacy default. */
export function agentDisplayName(name: string, kind: string): string {
  const k = kind as DeskKind;
  return k in LEGACY_AGENT_NAMES && LEGACY_AGENT_NAMES[k].includes(name) ? DESKS[k].name : name;
}

export function deskDefinition(baseKind: string | null | undefined): DeskDefinition {
  return DESKS[(baseKind as DeskKind) in DESKS ? (baseKind as DeskKind) : "main"];
}

/** Label-side starters are opt-in. They do not provision shared roster access. */
export const LABEL_STARTERS: Record<DeskKind, DeskStarter[]> = {
  "main": [
    {
      "title": "Weekly label priorities",
      "prompt": "I work on label operations. Turn my supplied roster updates into a weekly action board grouped by artist and release: task, owner, due date, dependency, risk and next decision. Start with a usable draft from what I provide; mark missing owners or dates as needs confirmation. Keep artists separate. Save the board as a draft plan."
    },
    {
      "title": "Partner-label status report",
      "prompt": "Turn my supplied partner-label updates into a concise weekly status report: releases on track, blocked assets, approvals needed, decisions for the distributor and next-week priorities. Separate confirmed facts from missing updates. Do not imply a release is delivered or approved without evidence. Save a draft report."
    },
    {
      "title": "New artist handoff",
      "prompt": "Build a label-side artist handoff checklist from my supplied brief: contacts, artist facts, master and artwork links, release IDs, territories, rights approvals, budget and campaign owners. Make a useful draft now and flag missing facts instead of inventing them. Save a draft checklist; do not change my personal artist profile."
    }
  ],
  "business": [
    {
      "title": "Campaign budget review",
      "prompt": "Use my supplied release budget and actual spend to produce a budget-versus-actual table, remaining commitments, variance and decisions needed. Keep currency and reporting period explicit; calculate only from supplied figures and label estimates. If figures are missing, create a blank review structure, not invented totals. Save a draft budget."
    },
    {
      "title": "Publishing data handoff",
      "prompt": "Prepare a publishing administration handoff checklist from my supplied song data: writers, agreed splits, publisher/admin, identifiers, territories and missing permissions. Keep composition rights separate from master rights. Flag missing or conflicting shares; never invent ownership or claim registration is complete. Save a draft checklist for human review."
    },
    {
      "title": "Approval and rights log",
      "prompt": "Turn my supplied release agreements and approvals into a review log: right or deliverable, source, territory, term, approval owner, status and unresolved question. Quote only supplied terms; do not interpret uncertain legal clauses as cleared rights. Flag lawyer review. Save a draft checklist, not a signed contract."
    }
  ],
  "press": [
    {
      "title": "Roster artist EPK",
      "prompt": "Prepare a press-facing EPK draft for one roster artist using only facts and links I supply: short and long bio, release story, approved credits, music, photos and contact. Separate missing assets into a checklist. Use the EPK tools if available; never fabricate quotes, audience counts, credits or a download URL. Save the draft and report what was actually created."
    },
    {
      "title": "Album press announcement",
      "prompt": "Draft an album announcement from my supplied artist, title, dates, label, credits, approved quotes and asset links. Include a short media email and asset checklist. Use needs confirmation for missing facts and omit unsupplied quotes. Do not send or publish anything. Save a draft press release."
    },
    {
      "title": "Catalog reissue story",
      "prompt": "Draft a press story for a catalog reissue or archival live recording using my supplied original-release facts, new format, remaster details, credits, rights approval and release date. Distinguish original history from what is new. Never invent first-ever claims or remaster credits. Save a draft press release and missing-source checklist."
    }
  ],
  "release": [
    {
      "title": "Two-single album rollout",
      "prompt": "I manage a label album campaign with two lead singles, an announcement window and an album-release target. Use the dates and artist facts I supply to draft a backward-planned rollout: milestones, owners, dependencies, daily-post themes, asset and marketing checklist. If exact dates are missing, use relative weeks and mark proposed dates unconfirmed. Validate any supplied weekday/date pair. Confirm distributor and pitching lead times from our current requirements, not a generic guarantee. Save a draft rollout plan."
    },
    {
      "title": "Release metadata readiness",
      "prompt": "Audit my supplied release metadata and assets for delivery readiness. Make a track-level checklist for titles, versions, artist credits, ISRCs, writers, explicit flags and masters, plus release-level UPC, label, P/C credits, artwork, territories and dates. Keep recording IDs distinct from release IDs. Mark missing or conflicting values, reference current distributor specs if supplied, and save a draft checklist. Do not submit to a distributor or claim DDEX compliance."
    },
    {
      "title": "Reissue delivery handoff",
      "prompt": "Prepare a delivery handoff for my catalog reissue or live album from supplied facts: original and new versions, format, track sequence, existing recording IDs, release identifier, credits, assets, territories and rights approvals. Flag identifier or rights questions for the distributor; do not assign new codes by guesswork. Save a draft checklist."
    }
  ],
  "booking": [
    {
      "title": "Roster booking pitch",
      "prompt": "Draft a booking email for one roster artist from supplied city, routing window, genre, confirmed draw, live clips and EPK. If targets are needed, search the directory before naming venues or contacts and show source links; otherwise draft without invented recipients. Mark missing draw as unconfirmed. Save a draft pitch; do not send."
    },
    {
      "title": "Regional tour feasibility",
      "prompt": "Build a regional tour feasibility draft from my supplied artist, home base, date window, budget and confirmed draw. Search the directory for sourced venue targets. Show routing assumptions, travel gaps, cost inputs and questions for the booking agent; do not invent availability, guarantees or contacts. Save a draft tour plan."
    },
    {
      "title": "Show announcement handoff",
      "prompt": "Turn my supplied confirmed show dates, venue links, ticket links and approved assets into a booking-to-marketing handoff: artist, date, market, announcement embargo, contact owner and missing asset. Keep unconfirmed dates in a separate section. Save a draft checklist; do not publish announcements."
    }
  ],
  "content": [
    {
      "title": "Multi-artist content calendar",
      "prompt": "Turn my supplied artist/release briefs and approved dates into a two-week label content calendar with artist, platform, post purpose, caption, asset needed, owner and approval status. Keep each artist voice and facts separate. Flag missing assets and embargoes. Save a draft plan; do not post."
    },
    {
      "title": "Single campaign copy pack",
      "prompt": "Draft a single-release copy pack from the supplied artist voice, song story, approved facts, date and links: announcement, teaser, release-day and follow-up captions for the platforms I name. Do not invent lyrics, quotes or success claims. Mark missing links and save a draft caption set for approval."
    },
    {
      "title": "Campaign results brief",
      "prompt": "Use the campaign metrics I supply to write a weekly results brief: source, reporting period, spend, reach, clicks and conversions where available, calculated rates, changes and next experiment. Keep paid and organic separate; do not claim revenue attribution or causality without evidence. If no data is supplied, save a blank reporting checklist rather than fabricated results."
    }
  ],
  "outreach": [
    {
      "title": "Roster outreach board",
      "prompt": "Turn my supplied roster outreach goals into one board: artist, target (venue, outlet, brand), contact, stage, last contacted, next follow-up and owner. Use my contacts list where it already has these people; flag duplicates across artists. Save a draft plan; do not send anything."
    },
    {
      "title": "Press push for a release",
      "prompt": "For the release I name, draft a press outreach plan: outlet list from the directory, one personal pitch per outlet, send order and follow-up dates. Keep each artist's facts separate and queue nothing without my approval. Save a draft pitch document."
    },
    {
      "title": "Sponsorship one-sheet",
      "prompt": "Draft a brand partnership one-sheet for the artist I name from facts I supply: audience, content reach, upcoming shows and what a partner gets. Do not invent numbers; mark missing ones. Save a draft document."
    }
  ]
};

export function deskStarters(baseKind: string, audience: "artist" | "label"): DeskStarter[] {
  const def = deskDefinition(baseKind);
  return audience === "label" ? LABEL_STARTERS[def.kind] : def.starters;
}

export function isItemType(v: unknown): v is ItemType {
  return typeof v === "string" && v in ITEM_TYPES;
}

export function isItemStatus(v: unknown): v is ItemStatus {
  return typeof v === "string" && (ITEM_STATUSES as readonly string[]).includes(v);
}

/* buildDeskBrief (the desk system prompt) lives in lib/desks/soul.ts: it
 * embeds the compiled souls, which client bundles must not carry. */

/* ------------------------------------------------------------------ */
/* Shared API shapes (client + server)                                  */
/* ------------------------------------------------------------------ */

export interface DeskSummary {
  id: string;
  kind: DeskKindOrCustom;
  base_kind: DeskKind;
  name: string;
  tagline: string | null;
  position: number;
  updated_at: string;
  item_count: number;
  final_count: number;
  conversation_count: number;
}

export interface DeskItem {
  id: string;
  desk_id: string;
  type: ItemType;
  title: string;
  body: string;
  status: ItemStatus;
  source: "agent" | "manual" | "rostr";
  conversation_id: string | null;
  canvas_x: number | null;
  canvas_y: number | null;
  payload?: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface DeskConversation {
  id: string;
  title: string;
  message_count: number;
  updated_at: string;
}

export interface DeskMessage {
  role: "user" | "assistant";
  content: string;
}
