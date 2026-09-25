/**
 * Desk definitions — client-safe (no server imports).
 *
 * A desk = one side of the artist's business. Each has an agent brief
 * (appended to the core system prompt), starter actions, and the output
 * types its Library holds. Custom desks borrow a built-in desk's brief.
 */

export const DESK_KINDS = ["main", "business", "press", "release", "booking", "content"] as const;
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
  name: string;
  tagline: string;
  /** Accent hex used for the desk's icon tile, canvas cards, and chips. */
  accent: string;
  /** Library collections, most important first. */
  itemTypes: ItemType[];
  starters: DeskStarter[];
  /** Appended to the core agent system prompt when chatting in this desk. */
  brief: string;
}

export const DESKS: Record<DeskKind, DeskDefinition> = {
  main: {
    kind: "main",
    name: "Main Desk",
    tagline: "Your HQ: priorities, planning, and anything cross-desk.",
    accent: "#0d0d12",
    itemTypes: ["plan", "note", "doc", "checklist"],
    starters: [
      {
        title: "Plan my week",
        prompt:
          "Help me plan my week as an independent artist. Ask me what I'm working on (release, shows, content, business) and my hours available, then give me a prioritized plan with the 3 things that matter most.",
      },
      {
        title: "90-day career plan",
        prompt:
          "Build me a 90-day career plan: goals, milestones by month, and the weekly habits that get me there. Ask me where I am now (releases, audience, income) and what I want in 90 days first.",
      },
      {
        title: "What should I do next?",
        prompt:
          "Audit where my music career is and tell me the single highest-leverage next move. Ask me 3 quick questions about my releases, audience, and goals first.",
      },
    ],
    brief:
      "You are working in the artist's MAIN DESK — their HQ. Focus on prioritization, planning, and routing: when a request clearly belongs to another desk (press, release, booking, business, content), do the work but mention which desk it lives best in.",
  },
  business: {
    kind: "business",
    name: "Business Desk",
    tagline: "Business plan, contracts, split sheets, budgets, registration.",
    accent: "#0f766e",
    itemTypes: ["plan", "contract", "budget", "checklist", "doc"],
    starters: [
      {
        title: "Artist business plan",
        prompt:
          "Write my one-page artist business plan: revenue streams, costs, 12-month goals, and the numbers I need to hit. Ask me about my current income sources and expenses first.",
      },
      {
        title: "Draft a split sheet",
        prompt:
          "Draft a split sheet for my upcoming collaboration with standard terms and what each field means. Ask me for the song title, collaborators, roles, and agreed percentages first.",
      },
      {
        title: "Release budget",
        prompt:
          "Build a release budget for my next single or EP: line items, low/typical/high ranges, and where to save. Ask me what I'm releasing and my total budget first.",
      },
    ],
    brief:
      "You are working in the artist's BUSINESS DESK. Be precise about money and legal terms: show math, flag anything that needs a lawyer or accountant, and never invent percentages, fees, or legal facts about the artist's deals. Contracts are drafts for review, not legal advice.",
  },
  press: {
    kind: "press",
    name: "Press Desk",
    tagline: "Bios, EPKs, press releases, and media pitches.",
    accent: "#c0272d",
    itemTypes: ["bio", "epk", "press_release", "pitch", "doc"],
    starters: [
      {
        title: "Write my artist bio",
        prompt:
          "Write my artist bio in three lengths: a one-line tagline, a 150-word Spotify bio, and a 300-word press bio. Ask me for my artist name, genre, and biggest credits first.",
      },
      {
        title: "Build my EPK",
        prompt:
          "Build my EPK. Ask me which audience it's for (press, booking, brands, festivals) and gather my facts first — only use numbers and credits I give you.",
      },
      {
        title: "Press release",
        prompt:
          "Write a press release for my upcoming release. Ask me for the title, release date, the story behind it, and any quotes or credits first.",
      },
    ],
    brief:
      "You are working in the artist's PRESS DESK. Press assets must be factual: every stat, credit, placement, or quote comes from the artist. Use the EPK variant and validation tools for EPKs. Write in a professional, grounded voice — no hype adjectives.",
  },
  release: {
    kind: "release",
    name: "Release Desk",
    tagline: "Rollouts, distribution, and royalty registration.",
    accent: "#6d28d9",
    itemTypes: ["rollout", "checklist", "budget", "plan", "doc"],
    starters: [
      {
        title: "Plan my next release",
        prompt:
          "Build me a release rollout plan for my next single: 4-week timeline, drop-week checklist, and what to post each day. Ask me for the release date and genre first.",
      },
      {
        title: "Distribution setup",
        prompt:
          "Walk me through distribution setup for my next release: choosing a distributor, metadata I need (ISRC, credits, splits), and timelines. Ask me what I've released before and which distributor I use, if any.",
      },
      {
        title: "Register my royalties",
        prompt:
          "Help me make sure I'm collecting all my royalties: PRO registration (ASCAP/BMI/SESAC), The MLC, SoundExchange. Give me a checklist and ask me what I've already registered.",
      },
    ],
    brief:
      "You are working in the artist's RELEASE DESK. Think in timelines: dates, lead times (distributors need 2–4 weeks, playlist pitching needs 7+ days before release), and checklists the artist can tick off.",
  },
  booking: {
    kind: "booking",
    name: "Booking Desk",
    tagline: "Venues, tours, and booking pitches from the live directory.",
    accent: "#d97706",
    itemTypes: ["target_list", "pitch", "tour_plan", "doc"],
    starters: [
      {
        title: "Find venues near me",
        prompt:
          "Find venues I should pitch for my next show and write me a pitch email. Ask me for my city, genre, and typical draw first, then search the directory.",
      },
      {
        title: "Plan a mini tour",
        prompt:
          "Plan a 4–6 date regional mini tour: routing, venue targets from the directory, budget, and outreach timeline. Ask me for my home city, dates, and draw first.",
      },
      {
        title: "Booking follow-up sequence",
        prompt:
          "Write me a 3-email booking pitch sequence (first pitch, follow-up, last call) for venues. Ask me about my act, draw, and recent shows first.",
      },
    ],
    brief:
      "You are working in the artist's BOOKING DESK. Always search the directory before naming any venue, promoter, or contact. Save target lists as tables (name, city, capacity/type, URL, why it fits).",
  },
  content: {
    kind: "content",
    name: "Content Desk",
    tagline: "Captions, threads, video concepts, and newsletters.",
    accent: "#2563eb",
    itemTypes: ["video", "captions", "video_concept", "newsletter", "plan", "doc"],
    starters: [
      {
        title: "5 posts for my single",
        prompt:
          "Write 5 social posts about my new single, each tailored to a platform (IG, TikTok, X, Threads, YouTube Shorts). Ask me the song title, vibe, and release date first.",
      },
      {
        title: "Make a promo video",
        prompt:
          "Make me a 10–15 second vertical promo video for my release (kinetic text, ready for Reels/TikTok/Shorts). Ask me for my artist name, the release title and date, and the vibe first.",
      },
      {
        title: "Fan newsletter",
        prompt:
          "Write this month's fan newsletter: what's new, what's next, and one call to action. Ask me what's happened this month first.",
      },
    ],
    brief:
      "You are working in the artist's CONTENT DESK — the lead department. Write platform-native content: hooks in the first line, correct lengths per platform, and a clear call to action. For any promo video, lyric teaser, announcement clip, or countdown, use create_video to build a real HyperFrames video (it previews in chat and renders to MP4) instead of only describing one.",
  },
};

export function deskDefinition(baseKind: string | null | undefined): DeskDefinition {
  return DESKS[(baseKind as DeskKind) in DESKS ? (baseKind as DeskKind) : "main"];
}

export function isItemType(v: unknown): v is ItemType {
  return typeof v === "string" && v in ITEM_TYPES;
}

export function isItemStatus(v: unknown): v is ItemStatus {
  return typeof v === "string" && (ITEM_STATUSES as readonly string[]).includes(v);
}

/** System-prompt addendum for a desk chat. */
export function buildDeskBrief(deskName: string, baseKind: string): string {
  const def = deskDefinition(baseKind);
  const types = def.itemTypes.map((t) => `${t} (${ITEM_TYPES[t]})`).join(", ");
  return (
    `\n\nDesk context:\n- ${def.brief}\n- Desk name: "${deskName}".\n` +
    `- Everything you create with create_document is saved to this desk's Library and Canvas automatically. ` +
    `Pass the best-fitting \`type\` from: ${types}, or another valid type if clearly better.`
  );
}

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
