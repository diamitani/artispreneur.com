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

/**
 * Purchase availability. "planned" products stay in the catalog for
 * waitlist interest only and must never reach checkout. Products that
 * omit this field are available.
 */
export type ProductAvailability = "available" | "planned";

/** Billing period for a subscription product. Kept for schema compat: no current product offers an annual variant (ladder tiers are monthly only). */
export type BillingCadence = "monthly" | "annual";

/**
 * One billing period variant of a canonical product. Display and
 * checkout must both read amountCents from this entry so the price a
 * visitor sees is always the price Stripe charges for that cadence.
 */
export interface BillingCadencePrice {
  cadence: BillingCadence;
  amountCents: number;
  stripePriceId: string | null;
  /** Optional reference amount for a variant. Not used for ladder tiers: no savings framing is shown against a removed plan. */
  compareAtAnnualAmountCents?: number;
  availability?: ProductAvailability;
}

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
  /** Purchase availability; omit means "available". See ProductAvailability. */
  availability?: ProductAvailability;
  /**
   * Optional billing period variants (monthly vs annual) that share
   * this canonical product slug. See BillingCadencePrice.
   */
  billingCadencePrices?: BillingCadencePrice[];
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
/* Subscriptions — Patrick's pricing ladder (2026-10-28 tap)           */
/* ------------------------------------------------------------------ */
/* Free $0 (artist ID: profile, business-reg wizard, directory,        */
/* Academy previews) needs no product row. The subscription tiers,     */
/* ALL billed monthly, cancel anytime (Patrick, 2026-10-28 — this      */
/* supersedes every prior All-Access price, none of which may ever    */
/* be charged again):                                                 */
/*   Free $0 forever.                                                  */
/*   All-Access $9.99/mo, billed monthly.                                */
/*   Pro (NEW) $200/mo, billed monthly.                                */
/*   Label $25/seat/mo, billed monthly — PLANNED / waitlist only,      */
/*   NOT purchasable. Its price point is for a future roster           */
/*   dashboard, team seats, and consolidated royalty analytics.        */
/*   It stays in the catalog with availability "planned" so no         */
/*   checkout path can sell it until Patrick flips it live.            */
/* There is NO annual variant of any tier. The annual-only constants   */
/* were REMOVED in the 2026-10-28 ladder change, not renamed: any      */
/* caller still importing them fails loudly at build time instead of   */
/* silently resolving an annual price.                                 */
/* "Label Pass" is DEAD — it appears in no official doc and must not  */
/* reappear in code, copy, or Stripe.                                 */

import { AI_PLANS } from "./ai/plans";

export const ALL_ACCESS_SLUG = "all-access";
/**
 * $9.99 per month for artists, billed monthly, cancel anytime.
 * Patrick, 2026-12-07: this is the platform upkeep. It includes every skill
 * and every download while subscribed; AI usage is bring-your-own-key (free)
 * or Artispreneur credits billed at model cost plus 30%.
 * Canonical price set by Patrick's 2026-10-28 ladder tap. This
 * supersedes every prior All-Access price: All-Access has exactly one
 * canonical price and it is monthly. There is no annual price.
 */
export const ALL_ACCESS_PRICE_CENTS = 999;
/** Alias for the canonical monthly price, for cadence aware callers. Same value as ALL_ACCESS_PRICE_CENTS. */
export const ALL_ACCESS_MONTHLY_PRICE_CENTS = ALL_ACCESS_PRICE_CENTS;

export const PER_RELEASE_SLUG = "per-release-campaign";

export const PRO_SLUG = "pro";
/**
 * $200 per month, billed monthly, cancel anytime.
 * NEW tier in Patrick's 2026-10-28 ladder. Available for purchase
 * (unlike Label); its entitlement mapping is owned by WS3 — see
 * WS4-report.md, "remaining risks".
 */
export const PRO_PRICE_CENTS = 20000;
/** Alias for the canonical monthly price, for cadence aware callers. Same value as PRO_PRICE_CENTS. */
export const PRO_MONTHLY_PRICE_CENTS = PRO_PRICE_CENTS;

export const LABEL_SLUG = "label";
/**
 * Planned price point only ($25/month per artist seat). Label is NOT
 * purchasable; this constant documents the planned price and is not a
 * live checkout price.
 */
export const LABEL_PRICE_CENTS = 2500;
/** Alias for the planned monthly price, for cadence aware callers. Same value as LABEL_PRICE_CENTS. */
export const LABEL_MONTHLY_PRICE_CENTS = LABEL_PRICE_CENTS;

/** One-time full directory CSV / verified contact export (founder: $19.99). */
export const DIRECTORY_DOWNLOAD_SLUG = "directory-download";
/** $5.99 refresh of an already-built EPK — purchasable, but not a shop skill. */
export const EPK_UPDATE_SLUG = "epk-update";
export const DIRECTORY_DOWNLOAD_PRICE_CENTS = 1999;

const ALL_ACCESS: Product = {
  slug: ALL_ACCESS_SLUG,
  name: "All-Access",
  group: "Subscriptions",
  department: "Subscriptions",
  blurb:
    "All-Access: $9.99/month, billed monthly, cancel anytime. Every skill and every download included, all 7 team agents, directory CSV export and the full Academy. AI usage is your own key (free) or credits at model cost plus 30%. Free includes 20 assistant messages/day on free models.",
  billingModel: "subscription",
  amountCents: ALL_ACCESS_PRICE_CENTS,
  currency: "usd",
  // Monthly Stripe price only. The retired annual env var is
  // deliberately NOT read here: an annual price ID must never be
  // charged on a monthly plan. See WS4-report.md.
  stripePriceId: process.env.STRIPE_PRICE_ALL_ACCESS_MONTHLY ?? null,
  availability: "available",
  billingCadencePrices: [
    {
      cadence: "monthly",
      amountCents: ALL_ACCESS_MONTHLY_PRICE_CENTS,
      stripePriceId: process.env.STRIPE_PRICE_ALL_ACCESS_MONTHLY ?? null,
    },
  ],
};

const PRO: Product = {
  slug: PRO_SLUG,
  name: "Pro",
  group: "Subscriptions",
  department: "Subscriptions",
  blurb:
    "Pro: $200/month, billed monthly, cancel anytime.",
  billingModel: "subscription",
  amountCents: PRO_PRICE_CENTS,
  currency: "usd",
  stripePriceId: process.env.STRIPE_PRICE_PRO_MONTHLY ?? null,
  availability: "available",
  billingCadencePrices: [
    {
      cadence: "monthly",
      amountCents: PRO_MONTHLY_PRICE_CENTS,
      stripePriceId: process.env.STRIPE_PRICE_PRO_MONTHLY ?? null,
    },
  ],
};

const PER_RELEASE: Product = {
  slug: PER_RELEASE_SLUG,
  name: "Per-release campaign",
  group: "Release & DSP",
  department: "Release & DSP",
  blurb:
    "Scoped drop support: checklist, rollout, paid and earned reach. Waitlist only until pricing is finalized.",
  billingModel: "one-time",
  // Proposed launch price only, not a live price: $29 one time (2900 cents).
  // Anchor reasoning: category alternatives for release support and distro
  // add ons cluster around $19.99 to $59.99 per year, and $29 sits inside
  // that range as a one time per release charge. Do not set amountCents to
  // the proposed price and do not expose checkout until Patrick approves
  // the price point and a Stripe price ID exists in STRIPE_PRICE_PER_RELEASE.
  amountCents: 0,
  currency: "usd",
  stripePriceId: process.env.STRIPE_PRICE_PER_RELEASE ?? null,
  availability: "planned",
};

const LABEL: Product = {
  slug: LABEL_SLUG,
  name: "Label",
  group: "Subscriptions",
  department: "Subscriptions",
  blurb:
    "Planned and waitlist only, not available for purchase. For indie labels, management companies, and producers: a multi-artist roster dashboard, team seats, and consolidated royalty analytics are planned for Label. Planned price: $25/seat/month, billed monthly, when it launches.",
  billingModel: "subscription",
  amountCents: LABEL_PRICE_CENTS,
  currency: "usd",
  // Deliberately null while planned: even if a caller ignored the
  // availability gate, there is no price ID to charge with.
  stripePriceId: null,
  availability: "planned",
  billingCadencePrices: [
    {
      cadence: "monthly",
      amountCents: LABEL_MONTHLY_PRICE_CENTS,
      stripePriceId: null,
      availability: "planned",
    },
  ],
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
  { slug: "create-an-epk", name: "EPK Builder", group: "Studio", department: "Studio", blurb: "Full media kit: bio, focus track + links, photos, tech rider stub, one-sheet.", billingModel: "one-time", amountCents: 1999, currency: "usd", stripePriceId: null },
  { slug: EPK_UPDATE_SLUG, name: "EPK Update", group: "Studio", department: "Studio", blurb: "Refresh an EPK you already built — new photos, stats, dates, links. The $19.99 builder includes your first kit; each update after that is $5.99.", billingModel: "one-time", amountCents: 599, currency: "usd", stripePriceId: null },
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
  PER_RELEASE,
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
  PRO,
  LABEL,
];

/** Look up a canonical product by slug. */
export function getProduct(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

/** True for Artist Shop marketplace skills (excludes directory one-time export). */
export function isMarketplaceSkillProduct(p: Product): boolean {
  // A "planned" product (WS4 per-release scaffold) is in the catalog for
  // pricing architecture only: it has no skill package and is not a
  // marketplace skill until Patrick launches it. Excluding planned keeps
  // the products <-> skills 1:1 the catalog join enforces.
  return p.billingModel === "one-time" && p.slug !== DIRECTORY_DOWNLOAD_SLUG && p.slug !== EPK_UPDATE_SLUG && p.availability !== "planned";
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

/**
 * Subscription products only (All-Access, Pro, Label), for catalog and
 * pricing display. Includes planned products; use
 * getPurchasableSubscriptionProducts() for anything checkout related.
 */
export function getSubscriptionProducts(): Product[] {
  return PRODUCTS.filter((p) => p.billingModel === "subscription");
}

/** True when a product may be sent to checkout. Planned products never qualify. */
export function isPurchasableProduct(p: Product): boolean {
  return p.availability !== "planned";
}

/** Subscription products that can be purchased now (excludes planned Label). */
export function getPurchasableSubscriptionProducts(): Product[] {
  return getSubscriptionProducts().filter(isPurchasableProduct);
}

/**
 * Every billing period variant for a product, for display. Subscription
 * products without explicit variants synthesize a single monthly variant
 * from the canonical product fields. Ladder tiers (All-Access, Pro,
 * Label) carry an explicit monthly variant each; no product carries an
 * annual variant. One-time products have no cadences.
 */
export function getBillingCadencePrices(product: Product): BillingCadencePrice[] {
  if (product.billingCadencePrices) return product.billingCadencePrices;
  if (product.billingModel !== "subscription") return [];
  return [
    {
      cadence: "monthly",
      amountCents: product.amountCents,
      stripePriceId: product.stripePriceId,
      availability: product.availability,
    },
  ];
}

/** One billing period variant by cadence, or undefined when the product has none. */
export function getBillingCadencePrice(
  product: Product,
  cadence: BillingCadence,
): BillingCadencePrice | undefined {
  return getBillingCadencePrices(product).find((v) => v.cadence === cadence);
}

/**
 * Billing period variants that can be checked out through an explicit
 * Stripe price ID. A variant counts only when the product and the
 * variant are both available and a Stripe price ID is configured in
 * env. When the env ID for a cadence is unset, that cadence is not in
 * this list, so callers can disable its checkout honestly instead of
 * starting a broken Stripe call. Note: the checkout route additionally
 * resolves ladder tiers (All-Access, Pro) by Stripe lookup key
 * (lib/stripe-prices.ts) when the env ID is unset, and refuses the
 * checkout with a clear 503 when neither exists — it never falls back
 * to inline price data for a ladder tier (see WS4-report.md).
 */
export function getPurchasableBillingCadencePrices(product: Product): BillingCadencePrice[] {
  const baseAvailability: ProductAvailability = product.availability ?? "available";
  if (baseAvailability === "planned") return [];

  return getBillingCadencePrices(product).filter((variant) => {
    const availability = variant.availability ?? baseAvailability;
    return availability !== "planned" && Boolean(variant.stripePriceId);
  });
}

/**
 * Floor for any discounted All-Access checkout, in cents.
 * WS4b (points discount and referral) applies discounts on top of the
 * canonical monthly price and must never resolve below this floor:
 * half of the $9.99/mo price is $5.00 (500 cents). The old floor (half
 * of the retired annual price) must never be used again.
 */
export const ALL_ACCESS_MINIMUM_CHECKOUT_CENTS = 500;

/** The single resolved price a checkout session must charge for a product. */
export interface CheckoutPriceResolution {
  amountCents: number;
  stripePriceId: string | null;
  cadence: BillingCadence | null;
  /** Recurring interval for inline price data, or null for one time products. */
  interval: "month" | "year" | null;
}

/**
 * THE checkout amount resolution for the whole app. The checkout route
 * charges exactly what this helper returns, and display surfaces read
 * the same canonical fields, so display and checkout can never drift.
 * WS4b wraps this helper to apply discounts: discount the returned
 * amountCents, never the constants directly, and never below
 * ALL_ACCESS_MINIMUM_CHECKOUT_CENTS for All-Access.
 * Returns null when the product is not purchasable or the requested
 * cadence does not exist for the product. Ladder tiers offer monthly
 * only: an "annual" cadence request returns null for All-Access, Pro,
 * and every other subscription product, so an annual request can never
 * resolve to a chargeable amount.
 */
export function resolveCheckoutPrice(
  product: Product,
  cadence?: BillingCadence,
): CheckoutPriceResolution | null {
  if (!isPurchasableProduct(product)) return null;
  if (product.billingCadencePrices && product.billingCadencePrices.length > 0) {
    const variant = cadence
      ? getBillingCadencePrice(product, cadence)
      : product.billingCadencePrices[0];
    if (!variant) return null;
    const variantAvailability = variant.availability ?? product.availability ?? "available";
    if (variantAvailability === "planned") return null;
    return {
      amountCents: variant.amountCents,
      stripePriceId: variant.stripePriceId,
      cadence: variant.cadence,
      interval: variant.cadence === "annual" ? "year" : "month",
    };
  }
  if (product.billingModel === "subscription") {
    if (cadence && cadence !== "monthly") return null;
    return {
      amountCents: product.amountCents,
      stripePriceId: product.stripePriceId,
      cadence: "monthly",
      interval: "month",
    };
  }
  return {
    amountCents: product.amountCents,
    stripePriceId: product.stripePriceId,
    cadence: null,
    interval: null,
  };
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
  // EPK Builder (marketing page) === the create-an-epk skill ($19.99 one-time).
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
