/**
 * Press room content: company announcements and product updates.
 * Typed, in-repo, original content only. Every fact here must be verifiable
 * from the repo, the live product, or the platform that published us.
 * No quotes, user counts, metrics or testimonials unless they are real and sourced.
 * Integration statuses come from lib/integrations.ts; do not restate them loosely.
 */
import {
  CHATGPT_PLUGIN_URL,
  CLAUDE_CODE_COMMAND,
  CLAUDE_DIRECTORY_URL,
  MCP_DEMO_VIDEO_URL,
  PUBLIC_MCP_URL,
  PUBLIC_MCP_VERSION,
} from "@/lib/integrations";
import {
  PRESS_ACADEMY_AND_DIRECTORY,
  PRESS_INTEGRATIONS,
  PRESS_LEAD,
  PRESS_PLAYBOOKS,
  PRESS_PRICING,
  PRESS_QUOTE,
  PRESS_QUOTE_ATTRIBUTION,
  PRESS_RELEASE_DATE,
  PRESS_RELEASE_LINKS,
  PRESS_RELEASE_SLUG,
  PRESS_WORKSPACE,
} from "@/lib/press/facts";

export type PressBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "code"; text: string }
  | { type: "quote"; text: string; attribution: string };

export interface PressArticle {
  slug: string;
  title: string;
  /** Meta description, under ~160 characters. */
  description: string;
  kind: "Announcement" | "Product update";
  /** ISO date, America/Chicago editorial date. */
  date: string;
  /** 40 to 60 word direct answer block (AEO layer). */
  summary: string;
  blocks: PressBlock[];
  links: { label: string; href: string }[];
}

export const PRESS_CONTACT_EMAIL = "pat@artispreneur.com";
export const PRESS_LOGO_PATH = "/artispreneur_logo_primary.png";

export const PRESS_BOILERPLATE =
  "Artispreneur is the premier business platform for musicians, independent artists, producers, and songwriters: contracts, press kits, industry contacts, short business lessons, and AI assistants that write first drafts the artist reviews and approves. Artispreneur is the Agent of Record for independent artists, labels, and managers: one place where the business of music is organized, executed, and owned. Artispreneur, Inc. is an Iowa corporation founded by Patrick Diamitani.";

export const PRESS_ARTICLES: PressArticle[] = [
  {
    slug: PRESS_RELEASE_SLUG,
    title: "Artispreneur is the premier business platform for musicians",
    description:
      "Artispreneur is the premier business platform for musicians. One workspace for catalog, contracts, press kits, and Artie. Free to start.",
    kind: "Announcement",
    date: PRESS_RELEASE_DATE,
    summary:
      "As of December 12, 2026, Artispreneur is the premier business platform for musicians. Independent artists, producers, managers, and music teams run catalog, contracts, splits, business setup, and press kits in one workspace. Artie, the AI music business manager, drafts the work. The artist reviews and approves every step before anything is sent or published. It is free to start.",
    blocks: [
      { type: "p", text: PRESS_LEAD },
      { type: "h2", text: "One workspace for the business of music" },
      { type: "p", text: PRESS_WORKSPACE },
      { type: "h2", text: "Playbooks, the Academy, and the directory" },
      { type: "p", text: PRESS_PLAYBOOKS },
      { type: "p", text: PRESS_ACADEMY_AND_DIRECTORY },
      { type: "h2", text: "Free to start" },
      { type: "p", text: PRESS_PRICING },
      { type: "h2", text: "In ChatGPT, Claude, and other AI assistants" },
      { type: "p", text: PRESS_INTEGRATIONS },
      { type: "quote", text: PRESS_QUOTE, attribution: PRESS_QUOTE_ATTRIBUTION },
    ],
    links: PRESS_RELEASE_LINKS,
  },
  {
    slug: "artispreneur-now-in-chatgpt-plugin-directory",
    title: "Artispreneur is now in ChatGPT",
    description:
      "Independent artists can now add Artispreneur in ChatGPT and get release plans, playbooks and EPK outlines right in the chat. Free, no sign-in.",
    kind: "Announcement",
    date: "2026-11-12",
    summary:
      "As of November 12, 2026, Artispreneur is published in ChatGPT’s plugin directory. Artists using ChatGPT can add it and ask for release plans, business playbooks, press kit outlines and pricing. The plugin is free, needs no Artispreneur account, and is read-only: it never saves, posts, sends or charges anything.",
    blocks: [
      {
        type: "p",
        text: "A lot of independent artists already talk through their business with an AI assistant. The problem is that a general assistant does not know the music business the way a manager does: when to pitch editorial, how far ahead your distributor needs the files, what a booking EPK has to include. Starting today, ChatGPT can ask Artispreneur.",
      },
      {
        type: "p",
        text: "Artispreneur went live in ChatGPT’s plugin directory on November 12, 2026. Artists can add it from the listing and start asking in plain language, with no Artispreneur account needed for the public tools.",
      },
      { type: "h2", text: "What you can ask for" },
      {
        type: "ul",
        items: [
          "“My single comes out on March 20. What do I need to do and by when?” Artispreneur returns a dated release checklist counted back from your date and flags anything that is already tight.",
          "“Is my release ready?” A quick check of what is missing or unconfirmed, with the next step for each.",
          "“I need to set up an LLC.” Artispreneur finds the right playbook and shows its steps, inputs and guardrails.",
          "“Help me build a press kit for booking.” You get the EPK structure built for venues and promoters: the sections, what each needs, and the call to action, ready to fill in with your own facts.",
          "“What does Artispreneur cost?” Current plans and prices, straight from the source.",
        ],
      },
      { type: "h2", text: "Free, no sign-in, and read-only" },
      {
        type: "p",
        text: "The plugin uses Artispreneur’s public MCP server. It has nine tools and 23 starter prompts, and every tool is read-only. It returns plans, checklists, playbooks, EPK outlines and pricing. It never saves, posts, sends, charges or touches anyone’s account, and it does not ask for your name, audio or contracts.",
      },
      {
        type: "p",
        text: "Your drafts stay drafts. Everything Artispreneur hands ChatGPT is a structure to fill in with facts you supply. Nothing is sent anywhere until you decide.",
      },
      { type: "h2", text: "How to add it" },
      {
        type: "ul",
        items: [
          "Add Artispreneur from its ChatGPT plugin listing (link below), then ask in plain language.",
          "Or connect it manually: in ChatGPT, go to Settings, Apps, Developer mode, Create app, and add the MCP server URL from our developers page.",
          "The same public server also works in Claude, Cursor, Codex, and any app that supports remote MCP servers.",
        ],
      },
      {
        type: "p",
        text: "Artists who want their own catalog, contacts and saved work in the chat can connect the separate sign-in server at /mcp/account instead; setup for both is on our developers page.",
      },
      { type: "h2", text: "What’s next" },
      {
        type: "p",
        text: "Artispreneur is already listed in Claude’s connector directory. The Grok Bot and Cursor marketplace listing is still in review. We will post here when it is approved.",
      },
    ],
    links: [
      { label: "Add Artispreneur in ChatGPT", href: CHATGPT_PLUGIN_URL },
      { label: "Setup steps for ChatGPT, Claude and other MCP apps", href: "/developers" },
      { label: "Read: Artispreneur is now in Claude’s connector directory", href: "/press/artispreneur-now-in-claude-connector-directory" },
    ],
  },
  {
    slug: "artispreneur-now-in-claude-connector-directory",
    title: "Artispreneur is now in Claude’s connector directory",
    description:
      "Independent artists can now find Artispreneur in Claude’s connector directory and get release plans, playbooks and EPK outlines right in the chat. Free, no sign-in.",
    kind: "Announcement",
    date: "2026-11-10",
    summary:
      "As of November 10, 2026, Artispreneur is published in Claude’s connector directory. Artists using Claude can add it in a few clicks and ask for release plans, business playbooks, press kit outlines and pricing. The connector is free, needs no Artispreneur account, and is read-only: it never saves, posts, sends or charges anything.",
    blocks: [
      {
        type: "p",
        text: "A lot of independent artists already talk through their business with an AI assistant. The problem is that a general assistant does not know the music business the way a manager does: when to pitch editorial, how far ahead your distributor needs the files, what a booking EPK has to include. Starting today, Claude can ask Artispreneur.",
      },
      {
        type: "p",
        text: "Claude reviewed and approved the Artispreneur connector, and it went live in Claude’s connector directory on November 10, 2026, listed under Media & Entertainment, Creative and Productivity.",
      },
      { type: "h2", text: "What you can ask for" },
      {
        type: "ul",
        items: [
          "“My single comes out on March 20. What do I need to do and by when?” Artispreneur returns a dated release checklist counted back from your date and flags anything that is already tight.",
          "“Is my release ready?” A quick check of what is missing or unconfirmed, with the next step for each.",
          "“I need to set up an LLC.” Artispreneur finds the right playbook and shows its steps, inputs and guardrails.",
          "“Help me build a press kit for booking.” You get the EPK structure built for venues and promoters: the sections, what each needs, and the call to action, ready to fill in with your own facts.",
          "“What does Artispreneur cost?” Current plans and prices, straight from the source.",
        ],
      },
      { type: "h2", text: "Free, no sign-in, and read-only" },
      {
        type: "p",
        text: "The connector uses Artispreneur’s public MCP server. It has nine tools and 23 starter prompts, and every tool is read-only. It returns plans, checklists, playbooks, EPK outlines and pricing. It never saves, posts, sends, charges or touches anyone’s account, and it does not ask for your name, audio or contracts. Claude shows that read-only label so you know it is safe to try.",
      },
      {
        type: "p",
        text: "Your drafts stay drafts. Everything Artispreneur hands Claude is a structure to fill in with facts you supply. Nothing is sent anywhere until you decide.",
      },
      { type: "h2", text: "How to add it" },
      {
        type: "ul",
        items: [
          "In Claude, open the connector directory and search for Artispreneur, then connect it.",
          `Or add it as a custom connector: Settings → Connectors → Add custom connector, then paste ${PUBLIC_MCP_URL}. No Artispreneur account is required.`,
          "In Claude Code, run the command below.",
        ],
      },
      { type: "code", text: CLAUDE_CODE_COMMAND },
      {
        type: "p",
        text: "The same URL works in any app that supports remote MCP servers, including Cursor and Codex. Artists who want their own catalog, contacts and saved work in the chat can connect the separate sign-in server at /mcp/account instead; setup for both is on our developers page.",
      },
      { type: "h2", text: "What’s next" },
      {
        type: "p",
        text: "Artispreneur also went live in the ChatGPT plugin directory on November 12, 2026. The Grok Bot and Cursor marketplace listing is still in review. We will post here when it is approved.",
      },
    ],
    links: [
      { label: "Find Artispreneur in Claude’s connector directory", href: CLAUDE_DIRECTORY_URL },
      { label: "Setup steps for Claude, Claude Code and other MCP apps", href: "/developers" },
      { label: "Watch the demo: Artispreneur MCP Server", href: MCP_DEMO_VIDEO_URL },
    ],
  },
  {
    slug: "whats-new-release-planning-skill-finder-epk-outlines",
    title: "What’s new: release planning, a skill finder and EPK outlines for AI assistants",
    description:
      "Artispreneur’s public MCP server adds three tools for independent artists: plan_release, find_skills and get_epk_outline, plus clearer setup for Claude and a smoother sign-in.",
    kind: "Product update",
    date: "2026-11-10",
    summary:
      `Artispreneur’s free public MCP server (version ${PUBLIC_MCP_VERSION}) now plans your release backward from your date, finds the right business playbook from a plain-language request, and outlines a press kit for a specific audience. We also tidied tool names for AI directories, simplified Claude setup, and fixed sign-in so you land where you meant to go.`,
    blocks: [
      {
        type: "p",
        text: "This month’s updates are about meeting artists where they already work. If you plan your career in Claude or another AI assistant, Artispreneur can now do more of the music-business thinking inside that chat, for free and without an account.",
      },
      { type: "h2", text: "Plan a release from the date backward" },
      {
        type: "p",
        text: "Give the plan_release tool your release date and it builds a dated checklist: lock your assets, finish metadata and splits, upload to your distributor, pitch Spotify editorial, set up a pre-save, line up content and outreach, register for royalties, then release day and the first 30 days. It flags dates that miss the usual 2 to 4 week distributor lead time or the 7-day editorial pitch window, so you find out while there is still time to move. You only send dates. Nothing is scheduled or submitted for you.",
      },
      { type: "h2", text: "Describe what you need, get the right playbook" },
      {
        type: "p",
        text: "Artispreneur has playbooks for registering songs, pitching playlists, forming a business and more. You should not need to know their names. The find_skills tool takes a plain request like “set up an LLC” or “pitch playlists”, ranks the matching playbooks, and hands back a starter prompt. Ask for “set up an LLC” and it points you to LLC Formation.",
      },
      { type: "h2", text: "Press kit outlines built for who will read them" },
      {
        type: "p",
        text: "A booking agent and a brand partner want different things from your EPK. The get_epk_outline tool returns the structure for one audience at a time: general (press, labels, playlists), booking, partnerships, festival, or a full release campaign. Each outline lists the sections in order, what each one needs, the call to action, bio length targets, and which claims need a source. A booking outline, for example, has ten sections and ends with “Send the offer.” Facts come only from you, so nothing gets invented about your streams, shows or press.",
      },
      { type: "h2", text: "Also shipped" },
      {
        type: "ul",
        items: [
          "Every public tool now returns structured results, and the server offers starter prompts for each artist desk.",
          `Every tool carries a clear title for AI directories (version ${PUBLIC_MCP_VERSION}), the way Claude’s connector directory review expects.`,
          "Our developers page now points Claude users at the free public server, with no sign-in, and keeps the separate account server as its own option.",
          "Signing in now takes you back to the page you were on, and the homepage’s Start free buttons all lead to the same quick intake for your artist plan.",
        ],
      },
      { type: "h2", text: "Still read-only, still yours" },
      {
        type: "p",
        text: "All nine public tools are read-only. They return plans, checklists, playbooks, outlines and pricing, and never save, post, send, charge or access an account. Drafts stay drafts until you approve them.",
      },
    ],
    links: [
      { label: "Read: Artispreneur is now in Claude’s connector directory", href: "/press/artispreneur-now-in-claude-connector-directory" },
      { label: "Connect the public MCP server", href: "/developers" },
      { label: "Watch the demo: Artispreneur MCP Server", href: MCP_DEMO_VIDEO_URL },
    ],
  },
];

export function getPressArticle(slug: string): PressArticle | undefined {
  return PRESS_ARTICLES.find((a) => a.slug === slug);
}

/** Newest first. */
export function pressArticlesByDate(): PressArticle[] {
  return [...PRESS_ARTICLES].sort((a, b) => b.date.localeCompare(a.date));
}

export function formatPressDate(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "America/Chicago",
  });
}
