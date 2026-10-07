/**
 * Canonical product catalog — THE single source of truth for every sellable
 * product on Artispreneur.com (Phase 1 "Real money").
 *
 * Anti-drift rule: nothing else in the repo may hand-maintain the product
 * list. `lib/content.ts` derives MARKETPLACE_GROUPS from PRODUCTS (mechanical
 * transform, plus a dev-time assertion), so there is exactly one editable
 * list and it lives here.
 *
 * There is ONE canonical "EPK Builder" product: marketplace slug
 * `create-an-epk` ($29). The marketing page slug `epk-builder` is marketing
 * copy only and resolves to `create-an-epk` via MARKETING_SLUG_MAP — it is
 * NOT a second product.
 */

/** One-time purchase vs. recurring subscription. */
export type BillingModel = "one-time" | "subscription";

export interface Product {
  /** Canonical identifier used by the run gate, purchases, and Stripe. */
  slug: string;
  name: string;
  /** Marketplace group (e.g. "Studio", "Contracts", "Subscriptions"). */
  group: string;
  /**
   * Department label. For marketplace skills this is the group name (the
   * original skills predate the label-department model); subscriptions use their
   * own group.
   */
  department: string;
  blurb: string;
  billingModel: BillingModel;
  /** Price in cents, e.g. 2900 = $29.00. */
  amountCents: number;
  currency: string;
  /** Stripe Price ID — null until the pricing/Stripe worker wires it up. */
  stripePriceId: string | null;
}

/**
 * Format cents as a display price ("$29", "$9.50").
 * Exported for the pricing page worker and content.ts.
 */
export function formatPriceCents(amountCents: number): string {
  if (amountCents === 0) return "Free";
  if (amountCents % 100 === 0) return `$${amountCents / 100}`;
  return `$${(amountCents / 100).toFixed(2)}`;
}

/* ------------------------------------------------------------------ */
/* Subscriptions — Patrick's pricing (updated 2026-10-03)              */
/* ------------------------------------------------------------------ */
/* Free $0 (artist ID: profile, business-reg wizard, directory,        */
/* Academy previews) needs no product row. The two paid tiers:         */
/*   All-Access $9.99/mo — every skill + AI manager, unlimited runs.   */
/*   Label $99/mo PER ARTIST SEAT — roster dashboard, team seats,      */
/*   consolidated royalty analytics. Seat count syncs the Stripe       */
/*   subscription quantity (see Phase 3 workspaces).                   */
/* "Label Pass" is DEAD — it appears in no official doc and must not  */
/* reappear in code, copy, or Stripe.                                 */

import { AI_PLANS } from "./ai/plans";

export const ALL_ACCESS_SLUG = "all-access";
/** $9.99 per month for artists — monthly, cancel anytime (set by Patrick, 2026-10-03). */
export const ALL_ACCESS_PRICE_CENTS = 999;

export const LABEL_SLUG = "label";
/** $99/month per artist seat. */
export const LABEL_PRICE_CENTS = 9900;

/** One-time full directory CSV / verified contact export (founder: $19.99). */
export const DIRECTORY_DOWNLOAD_SLUG = "directory-download";
export const DIRECTORY_DOWNLOAD_PRICE_CENTS = 1999;

const ALL_ACCESS: Product = {
  slug: ALL_ACCESS_SLUG,
  name: "All-Access",
  group: "Subscriptions",
  department: "Subscriptions",
  blurb:
    "Full Agent Access — $9.99/month, cancel anytime. All 7 team agents, 5× token capacity, directory CSV export, and the full Academy. Every Artist Shop skill is free for signed-in members. Token usage billed separately.",
  billingModel: "subscription",
  amountCents: ALL_ACCESS_PRICE_CENTS,
  currency: "usd",
  stripePriceId: null,
};

const LABEL: Product = {
  slug: LABEL_SLUG,
  name: "Label",
  group: "Subscriptions",
  department: "Subscriptions",
  blurb:
    "For indie labels, management companies, and producers: multi-artist roster dashboard, team seats, consolidated royalty analytics. $99/mo per artist seat. Token usage billed separately.",
  billingModel: "subscription",
  amountCents: LABEL_PRICE_CENTS,
  currency: "usd",
  stripePriceId: null,
};

const DIRECTORY_DOWNLOAD: Product = {
  slug: DIRECTORY_DOWNLOAD_SLUG,
  name: "Directory download",
  group: "Directory",
  department: "Directory",
  blurb:
    "One-time CSV / verified contact export of the industry directory. Unlock contacts and bulk export without a subscription.",
  billingModel: "one-time",
  amountCents: DIRECTORY_DOWNLOAD_PRICE_CENTS,
  currency: "usd",
  stripePriceId: null,
};

/* ------------------------------------------------------------------ */
/* The marketplace skills (one-time purchases)                         */
/* ------------------------------------------------------------------ */
/* Slugs, names, prices, and blurbs match the frozen marketplace       */
/* source (LABEL-SERVICES-MARKETPLACE.md, 2026-09-12). DO NOT reprice  */
/* here — price changes are a Stripe + Patrick decision, not a code    */
/* edit. NOTE: the three $9 Catalogue skills (metadata extractor,     */
/* lyric transcriber, catalog upload) are intentionally below-COGS;    */
/* they stay $9 until Patrick says otherwise.                          */

export const PRODUCTS: Product[] = [
  ...Object.entries(process.env.ARTISPRENEUR_AI_PLANS_ENABLED === "true" ? AI_PLANS : {}).map(([slug, plan]) => ({ slug, name: plan.name, group: "Subscriptions", department: "Subscriptions", blurb: slug === "ai-unlimited" ? "Unlimited AI for personal interactive use, subject to disclosed fair-use safeguards." : "Regular AI with Artispreneur credits.", billingModel: "subscription" as const, amountCents: plan.amountCents, currency: "usd", stripePriceId: null })),
  // Studio
  { slug: "create-an-epk", name: "EPK Builder", group: "Studio", department: "Studio", blurb: "Full media kit: bio, focus track + links, photos, tech rider stub, one-sheet.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "create-an-artist-bio", name: "Artist Bio Writer", group: "Studio", department: "Studio", blurb: "50, 150, and 400-word bios — one story, every format.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "create-brand-logo", name: "Brand Logo", group: "Studio", department: "Studio", blurb: "Wordmark and lockup brief for your artist brand.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "write-brand-guidelines", name: "Brand Guidelines", group: "Studio", department: "Studio", blurb: "Voice, palette, type, and merch rules — your brand bible.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  // Contracts
  { slug: "create-split-sheet-agreement", name: "Split Sheet Agreement", group: "Contracts", department: "Contracts", blurb: "Writer and producer splits, documented right.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "license-music", name: "Music Licensing Brief", group: "Contracts", department: "Contracts", blurb: "Sync and license brief, ready to send.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  // Legal entity
  { slug: "get-ein", name: "EIN Registration", group: "Legal entity", department: "Legal entity", blurb: "Federal employer ID — the IRS charges nothing, we do the paperwork with you.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "create-llc", name: "LLC Formation", group: "Legal entity", department: "Legal entity", blurb: "Your LLC filing in motion, state fees only.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "create-c-corp", name: "C-Corp Formation", group: "Legal entity", department: "Legal entity", blurb: "Incorporate as a C-corp, done right.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  // Finance
  { slug: "open-business-bank-account", name: "Business Bank Account", group: "Finance", department: "Finance", blurb: "Bank-ready checklist and setup walkthrough.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "manage-business-expenses", name: "Expense Manager", group: "Finance", department: "Finance", blurb: "Track every dollar your music business spends.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "file-business-taxes", name: "Business Tax Filing", group: "Finance", department: "Finance", blurb: "File your business taxes without the headache.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "track-royalties-on-dsps", name: "Royalty Tracker", group: "Finance", department: "Finance", blurb: "Track royalties across every streaming platform.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "write-a-business-plan", name: "Business Plan", group: "Finance", department: "Finance", blurb: "A real plan for your music business.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  // Publishing & PRO
  { slug: "register-with-pro", name: "PRO Registration", group: "Publishing & PRO", department: "Publishing & PRO", blurb: "ASCAP, BMI, or SESAC — set up right the first time.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "register-tracks-with-pro", name: "Track Registration", group: "Publishing & PRO", department: "Publishing & PRO", blurb: "Register your works so royalties find you.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "claim-tracks-with-pro", name: "Unclaimed Royalties", group: "Publishing & PRO", department: "Publishing & PRO", blurb: "Claim the royalties already owed to you.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  // Release & DSP
  { slug: "set-up-dsp", name: "DSP Setup", group: "Release & DSP", department: "Release & DSP", blurb: "Get your artist profiles live everywhere.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "release-music-with-dsp", name: "Release Engine", group: "Release & DSP", department: "Release & DSP", blurb: "Rollout plan plus a drop-week checklist that actually ships.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  // Catalogue — NOTE: $9 is the below-COGS tier, intentionally left as-is.
  { slug: "extract-metadata-from-track", name: "Metadata Extractor", group: "Catalogue", department: "Catalogue", blurb: "Pull clean metadata from any track.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "transcribe-lyrics", name: "Lyric Transcriber", group: "Catalogue", department: "Catalogue", blurb: "Accurate lyric transcription from your audio.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "upload-track-to-catalogue", name: "Catalog Upload", group: "Catalogue", department: "Catalogue", blurb: "Get your track into your catalog, properly tagged.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  // Content & marketing
  { slug: "create-content-calendar", name: "Content Calendar", group: "Content & marketing", department: "Content & marketing", blurb: "A posting plan that keeps you consistent.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "generate-social-media-content", name: "Social Content Pack", group: "Content & marketing", department: "Content & marketing", blurb: "Posts written in your voice, ready to publish.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "create-lyric-video", name: "Lyric Video", group: "Content & marketing", department: "Content & marketing", blurb: "A lyric video for your next release.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "write-music-video-treatment", name: "Video Treatment", group: "Content & marketing", department: "Content & marketing", blurb: "A shoot-ready treatment for your music video.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "upload-music-video-to-youtube", name: "YouTube Upload", group: "Content & marketing", department: "Content & marketing", blurb: "Your video live on YouTube, optimized.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "analyze-social-media-engagement", name: "Engagement Audit", group: "Content & marketing", department: "Content & marketing", blurb: "See what's working and what to fix.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  // Merch
  { slug: "create-merch-designs", name: "Merch Designs", group: "Merch", department: "Merch", blurb: "Merch your fans actually want to wear.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "set-up-merch-drop-shipping", name: "Merch Fulfillment", group: "Merch", department: "Merch", blurb: "Print-on-demand merch with zero inventory.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  // Outreach
  { slug: "add-music-to-collaborative-playlist", name: "Playlist Pitching", group: "Outreach", department: "Outreach", blurb: "Get your music onto collaborative playlists.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  // Meta
  /* Promoted from the agent library (agents/skills) on 2026-10-02 */
  { slug: "artist-profile", name: "Artist Profile", group: "Career", department: "Career", blurb: "Your artist record, set up once for every agent and skill.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "artist-goals", name: "Goal Setting", group: "Career", department: "Career", blurb: "Turn big ambitions into 1–3 dated, measurable goals.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "weekly-win-plan", name: "Weekly Win Plan", group: "Career", department: "Career", blurb: "Your top 3 moves this week, ranked by impact.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "brand-positioning", name: "Brand Positioning", group: "Studio", department: "Studio", blurb: "The one true thing about you no one else can say.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "pr-campaign", name: "PR Campaign", group: "Outreach", department: "Outreach", blurb: "A 5-email press sequence built on a real hook.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "media-outreach", name: "Media Pitching", group: "Outreach", department: "Outreach", blurb: "Personal pitch emails for every outlet on your list.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "playlist-outreach", name: "Playlist Curator Pitching", group: "Outreach", department: "Outreach", blurb: "Short pitches matched to curators in your genre.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "booking-outreach", name: "Booking Outreach", group: "Outreach", department: "Outreach", blurb: "Venue and promoter outreach for your cities and dates.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "directory-search", name: "Industry Contact Finder", group: "Outreach", department: "Outreach", blurb: "The right blogs, playlists, press and venues for your sound.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "distribution-readiness", name: "Distribution Readiness", group: "Release & DSP", department: "Release & DSP", blurb: "Everything checked before you upload, plus the right distributor.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "royalty-readiness", name: "Royalty Readiness", group: "Publishing & PRO", department: "Publishing & PRO", blurb: "Make sure every royalty you're owed can find you.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "budget-planning", name: "Budget & Runway", group: "Finance", department: "Finance", blurb: "A plain-language budget for your release, tour, or year.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "contract-intake", name: "Contract Explainer", group: "Contracts", department: "Contracts", blurb: "Understand any music contract before you sign.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "legal-business-checklist", name: "Business Setup Checklist", group: "Legal entity", department: "Legal entity", blurb: "Entity, copyright, licensing and PRO basics, in order.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "knowledge-ingestion", name: "Teach Your Agent", group: "Meta", department: "Meta", blurb: "Turn your bios, contracts and old EPKs into facts your agent remembers.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "build-an-agent", name: "Build an Agent", group: "Meta", department: "Meta", blurb: "Build your own AI agent on the platform.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  { slug: "build-a-skill", name: "Build a Skill", group: "Meta", department: "Meta", blurb: "Turn your workflow into a sellable skill.", billingModel: "one-time", amountCents: 0, currency: "usd", stripePriceId: null },
  // Directory — one-time export (not an Artist Shop skill; shown on /pricing + /directory).
  DIRECTORY_DOWNLOAD,
  // Subscription(s) — kept LAST so group order in derived views is stable.
  ALL_ACCESS,
  LABEL,
];

/** Look up a canonical product by slug. */
export function getProduct(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

/** True for Artist Shop marketplace skills (excludes directory one-time export). */
export function isMarketplaceSkillProduct(p: Product): boolean {
  return p.billingModel === "one-time" && p.slug !== DIRECTORY_DOWNLOAD_SLUG;
}

/** True when a marketplace skill costs nothing — free for signed-in members. */
export function isFreeSkillProduct(p: Product): boolean {
  return isMarketplaceSkillProduct(p) && p.amountCents === 0;
}

/** All one-time products (skills + directory download). */
export function getOneTimeProducts(): Product[] {
  return PRODUCTS.filter((p) => p.billingModel === "one-time");
}

/** Every marketplace skill — Artist Shop + pricing skills grid. */
export function getMarketplaceSkillProducts(): Product[] {
  return PRODUCTS.filter(isMarketplaceSkillProduct);
}

/** Subscription products only (All-Access, Label) — for the pricing page. */
export function getSubscriptionProducts(): Product[] {
  return PRODUCTS.filter((p) => p.billingModel === "subscription");
}

/* ------------------------------------------------------------------ */
/* Marketing slug → canonical product slug                             */
/* ------------------------------------------------------------------ */
/**
 * The 12 marketing services in lib/content.ts are marketing pages, NOT
 * products. When a marketing slug clearly names the same deliverable as a
 * marketplace product, it maps to that ONE canonical product — no duplicate
 * "EPK Builder" products.
 *
 * Only mapped where the correspondence is exact (same name / same deliverable
 * / skillRefs overlap). Unmapped marketing slugs resolve to themselves.
 */
export const MARKETING_SLUG_MAP: Record<string, string> = {
  // EPK Builder (marketing $29 one-time) === the $29 marketplace skill.
  "epk-builder": "create-an-epk",
  // Release Engine === "Release Engine" ($29 marketplace skill).
  "release-engine": "release-music-with-dsp",
  // Bio Writer === "Artist Bio Writer" ($12 marketplace skill).
  "bio-writer": "create-an-artist-bio",
  // Agent-library duplicates (lib/skills/packages-extended.ts SKILL_ALIASES).
  "epk-build": "create-an-epk",
  "content-calendar": "create-content-calendar",
  "release-plan": "release-music-with-dsp",
  // Artist Business Plan === "Business Plan" ($39 marketplace skill).
  "business-plan": "write-a-business-plan",
  // Royalty Registration walkthrough === "PRO Registration" ($15 skill).
  "royalty-registration": "register-with-pro",
};

/** Canonicalize a slug: marketing slug → product slug, else unchanged. */
export function resolveProductSlug(slug: string): string {
  return MARKETING_SLUG_MAP[slug] ?? slug;
}

/** Free preview runs granted per product per user before a purchase is needed. */
export const DEFAULT_PREVIEW_QUOTA = 1;

/** Number of Artist Shop skills — use this instead of hard-coding a count in copy. */
export const MARKETPLACE_SKILL_COUNT = getMarketplaceSkillProducts().length;
