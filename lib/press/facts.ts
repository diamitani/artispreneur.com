/**
 * Sourced sentences for the December 12, 2026 press release and Brief.
 * Counts, prices, and integration status come from the canonical modules.
 * Do not restate them as literals here.
 */
import { CONTRACT_COUNT } from "@/lib/contracts/library";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import {
  CHATGPT_PLUGIN_URL,
  CLAUDE_DIRECTORY_URL,
  PUBLIC_MCP_URL,
} from "@/lib/integrations";
import {
  ALL_ACCESS_MONTHLY_PRICE_CENTS,
  formatPriceCents,
  MARKETPLACE_SKILL_COUNT,
  PRO_MONTHLY_PRICE_CENTS,
} from "@/lib/products";
import { PROMPT_COUNT } from "@/lib/prompts";
import { getCourses } from "@/lib/content";
import { getSkillCategories } from "@/lib/skills/catalog";

export const PRESS_POSITIONING =
  "Artispreneur is the premier business platform for musicians";

export const PRESS_RELEASE_SLUG = "premier-business-platform-for-musicians";
export const PRESS_RELEASE_DATE = "2026-12-12";
export const PRESS_BRIEF_PATH = "/press/newsletter";

const ALL_ACCESS_PRICE = formatPriceCents(ALL_ACCESS_MONTHLY_PRICE_CENTS);
const PRO_PRICE = formatPriceCents(PRO_MONTHLY_PRICE_CENTS);
const COURSE_COUNT = getCourses().length;
const CATEGORY_COUNT = getSkillCategories().length;

export const PRESS_QUOTE =
  "Independent musicians are running a business whether they planned to or not, and most of them are doing the label's job alone. We built Artispreneur to be the premier business platform for musicians, so any artist can get their catalog organized, understand what they're signing, set up their business properly, and put together a press kit they're proud to send, with AI handling the legwork and the artist making every final call. The goal is simple: help artists become entrepreneurs.";

export const PRESS_QUOTE_ATTRIBUTION = "Patrick Diamitani, Founder of Artispreneur";

export const PRESS_LEAD =
  "CHICAGO, December 12, 2026. Artispreneur (https://www.artispreneur.com), the premier business platform for musicians and the AI operating system for music businesses, helps independent artists, producers, managers, and modern music teams run the business side of their careers in one place. The platform brings a musician's catalog, contracts, splits, business setup, and press kit together, with Artie, its AI music business manager, doing the legwork while artists review and approve every step before anything is sent or published.";

export const PRESS_WORKSPACE =
  "Built around the idea of a label's back office, as software you own, Artispreneur gives musicians the infrastructure to operate like full-fledged music businesses. Its Artist Vault keeps a musician's catalog, tracks, and metadata in one place, stores contracts and split sheets alongside the catalog, and saves business setup work and press kits to the same space. Artie reads contracts and explains them in plain English, drafts split sheets and agreements from the artist's terms, and flags missing track metadata.";

export const PRESS_PLAYBOOKS =
  `Around Artie, the platform offers ${MARKETPLACE_SKILL_COUNT} music business playbooks across ${CATEGORY_COUNT} categories, including EPK Builder, Artist Bio Writer, Split Sheet Agreement, Contract Explainer, EIN Registration, LLC Formation, PRO Registration, and Release Engine, along with ${PROMPT_COUNT} ready-to-use prompts.`;

export const PRESS_ACADEMY_AND_DIRECTORY =
  `The Artispreneur Academy offers ${COURSE_COUNT} short courses on topics such as branding, PRO registration, distribution, sync licensing, pitching, and taxes, with the first lesson of each course free to preview and free downloadable eBooks, including a 129-page collection. The Industry Directory lists ${DIRECTORY_TOTAL_LABEL} venues, studios, curators, press, radio, and blog contacts that musicians can search by category, genre, or city and save to a pitch list.`;

export const PRESS_PRICING =
  `Artispreneur is free to start. The Free plan includes a public artist profile, the business registration wizard, directory browsing, Academy previews, and every Artist Shop playbook. All-Access, at ${ALL_ACCESS_PRICE} per month, unlocks all seven team agents, the full Academy, ${CONTRACT_COUNT} contract templates, and directory CSV export. Pro, at ${PRO_PRICE} per month, adds higher AI usage limits.`;

export const PRESS_INTEGRATIONS =
  `In November 2026, Artispreneur announced that musicians can use it inside ChatGPT and find it in Claude's connector directory. The public MCP server at ${PUBLIC_MCP_URL} works with Claude, ChatGPT, Grok, Cursor, and other MCP-compatible tools. The Grok Bot and Cursor marketplace listing is still in review.`;

export const PRESS_RELEASE_LINKS: { label: string; href: string }[] = [
  { label: "Read this announcement in The Artispreneur Brief", href: PRESS_BRIEF_PATH },
  { label: "See plans and pricing", href: "/pricing" },
  { label: "Add Artispreneur in ChatGPT", href: CHATGPT_PLUGIN_URL },
  { label: "Find Artispreneur in Claude's connector directory", href: CLAUDE_DIRECTORY_URL },
  { label: "Browse the industry directory", href: "/directory" },
];
