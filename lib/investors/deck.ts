/**
 * Canonical facts for the public /investors presentation.
 *
 * Source of truth: Artispreneur 18-Month Pre-Seed Pitch Deck (December 2026).
 * Supporting allocation for the moderated Kickstarter bridge comes from the
 * AI Sales Rep Agent Army PRD (December 18, 2026). Do not add traction,
 * pipeline, or conversion figures that are not in those documents.
 *
 * Forward-looking ARR, artist counts, and channel ROI are planning targets
 * and must stay labeled as Target Projections on the page.
 */

import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";

export const INVESTOR_EMAIL = "pat@artispreneur.com";
export const LIVE_PLATFORM_URL = "https://www.artispreneur.com";
export const ARTIST_EPKS_URL = "https://artistepks.com";
export const INVESTOR_MAILTO = `mailto:${INVESTOR_EMAIL}?subject=${encodeURIComponent("Artispreneur Pre-Seed — intro / data room")}`;

export const RAISE_AMOUNT = 750_000;
export const RAISE_LABEL = "$750,000";
export const SAFE_LABEL = "YC Post-Money SAFE";
export const RUNWAY_MONTHS = 18;
export const TARGET_ARR_RANGE = "$1.8M–$2.4M";
export const ARTIST_EMAIL_LIST = "10,000";
export const KICKSTARTER_BRIDGE = "$10K–$25K";

export const ALL_ACCESS_PRICE_LABEL = "$20/mo";
export const PRO_PRICE_LABEL = "$200/mo";
export const LABEL_PRICE_LABEL = "$25/artist/mo";
export const LIBRARY_PRICE_LABEL = "$19.99";
export const DIRECTORY_CSV_PRICE_LABEL = "$19.99";

export type InvestorSlideMeta = {
  id: string;
  number: number;
  nav: string;
  eyebrow: string;
  title: string;
};

export const INVESTOR_SLIDES: InvestorSlideMeta[] = [
  { id: "cover", number: 1, nav: "Cover", eyebrow: "Pre-Seed Investment Presentation · December 2026", title: "Artispreneur" },
  { id: "problem", number: 2, nav: "Problem", eyebrow: "01 · The Problem", title: "Independent artists run label-level businesses alone" },
  { id: "solution", number: 3, nav: "Solution", eyebrow: "02 · The Solution (Live Today)", title: "The all-in-one AI music business back office" },
  { id: "market", number: 4, nav: "Market", eyebrow: "03 · Why Now & Market Opportunity", title: "Indie growth meets frontier AI" },
  { id: "model", number: 5, nav: "Model", eyebrow: "04 · Business Model & Pricing Ladder", title: "Recurring SaaS plus a $20–$100 acquisition ladder" },
  { id: "gtm", number: 6, nav: "GTM", eyebrow: "05 · Repeatable GTM & Cultural Growth Engine", title: "Artists follow other artists" },
  { id: "economics", number: 7, nav: "Economics", eyebrow: "06 · Unit Economics & Channel ROI", title: "Disciplined unit costs and 2-year SaaS LTV" },
  { id: "capital", number: 8, nav: "Capital", eyebrow: "07 · Capital Stack & Moderated Kickstarter Bridge", title: "A 3-step sequence that de-risks execution" },
  { id: "funds", number: 9, nav: "Use of Funds", eyebrow: "08 · 18-Month Pre-Seed Raise & Use of Funds", title: "$750,000 funds 18 months of team, tour, and AI scale" },
  { id: "trajectory", number: 10, nav: "Trajectory", eyebrow: "09 · 18-Month Milestones & Financial Trajectory", title: "Path to 7,500–10,000 paying artists" },
  { id: "team", number: 11, nav: "Team", eyebrow: "10 · Team & Operating Leverage", title: "Founder-market fit, scaled by 3 hires" },
  { id: "ask", number: 12, nav: "The Ask", eyebrow: "11 · The Ask", title: "A music business back office in every indie artist's hands" },
];

export const COVER_SNAPSHOT = [
  { value: RAISE_LABEL, label: "Pre-Seed Raise", detail: SAFE_LABEL },
  { value: "18 Months", label: "Full-Time Runway", detail: `${TARGET_ARR_RANGE} ARR Target` },
  { value: "Live Today", label: "AI Manager, 7 Agent Teams", detail: `${DIRECTORY_TOTAL_LABEL} Directory` },
  { value: ARTIST_EMAIL_LIST, label: "Real Artist Emails", detail: "Ready for outreach" },
  { value: KICKSTARTER_BRIDGE, label: "Moderated Kickstarter Bridge", detail: "Now" },
] as const;

export const PROBLEM_POINTS = [
  {
    n: "01",
    title: "Heavy Legal, Tax & Royalty Admin — Done Blind",
    body: "Artists must register with PROs (ASCAP/BMI), form LLCs & EINs, draft split sheets, clear samples, and track publishing & mechanicals — or forfeit royalties permanently.",
  },
  {
    n: "02",
    title: "Traditional Management Is Out of Reach",
    body: "Human managers charge 15%–20% of gross income and rarely sign developing artists before they already generate meaningful revenue. Entertainment attorneys cost $350–$600/hr.",
  },
  {
    n: "03",
    title: "Fragmented Tools & Zero Repeatable Playbook",
    body: "Artists juggle spreadsheets, generic AI chats, broken PDF press kits, cold DMs, and opaque booking contacts — burning out on admin instead of releasing and performing.",
  },
] as const;

export const SOLUTION_TILES = [
  { stat: "7 AI Teams", title: "Specialized Agent Teams", body: "Dedicated AI workflows for release ops, A&R/marketing, contracts, sync, touring, PR, and revenue strategy — no API key required for artists." },
  { stat: DIRECTORY_TOTAL_LABEL, title: "Industry Contact Directory", body: "Searchable database of labels, booking agents, curators, media outlets, and venues — available in-app and as a downloadable CSV." },
  { stat: "48 Playbooks", title: "Step-by-Step Music Playbooks", body: "Actionable execution guides covering release rollouts, playlist pitching, touring, monetization, and multi-platform artist growth." },
  { stat: "30 Templates", title: "Contracts & PRO/EIN Setup", body: "Ready-to-use split sheets, producer agreements, work-for-hire contracts, plus guided ASCAP/BMI registration and LLC/EIN business formation." },
  { stat: "17 Courses", title: "Artispreneur Academy", body: "Structured music-business curriculum teaching royalties, publishing, rights management, and independent label operations." },
  { stat: "ArtistEPKs", title: "Press-Ready Kits (artistepks.com)", body: "Built-in electronic press kit builder so artists pitch venues, press, and festivals with a professional, mobile-ready media kit." },
] as const;

export const MARKET_TAILWINDS = [
  { value: "$31.7B", label: "Global recorded music revenue in 2025 (+6.4% YoY; streaming 69.6%)", source: "IFPI Global Music Report 2026" },
  { value: "$3.23B", label: "Indie music publishing revenue (+10.4% YoY; +159% since 2018)", source: "IMPF Global Market View, Dec 2026" },
  { value: "76M+", label: "Global music creators (+12% growth); 43%–73% indie label share", source: "MIDiA Research (2023–Dec 2026)" },
  { value: ">33%", label: "Of artists earning $10K+ on Spotify in 2025 were DIY / started indie", source: "Spotify Loud & Clear, Mar 2026" },
] as const;

export const MARKET_SIZING = [
  { key: "TAM", value: "$18.2B", title: "Global Music Creator Software", body: "76M+ global music creators (MIDiA) × $240/yr ($20/mo All-Access) inside a $44.1B recorded + publishing music industry." },
  { key: "SAM", value: "$1.2B", title: "Active Self-Releasing Indie Artists", body: "~5M English-speaking independent artists actively releasing & distributing annually (DistroKid, TuneCore, CD Baby) × $240/yr." },
  { key: "SOM", value: "$1.2M–$2.4M", title: "18-Month Target ARR (<0.2% of SAM)", body: "5,000–10,000 paying artists across All-Access ($20/mo), Pro ($200/mo), Label ($25/artist), digital packs & credit top-ups." },
] as const;

export const PRICING_ROWS = [
  { product: "All-Access SaaS", price: ALL_ACCESS_PRICE_LABEL, value: "Artie AI, 7 agent teams, Vault, 48 playbooks, 17 courses, 30 contracts" },
  { product: "Pro Tier", price: PRO_PRICE_LABEL, value: "High-volume AI reasoning, priority workflows & active artist management" },
  { product: "Label / Roster (Planned)", price: LABEL_PRICE_LABEL, value: "Multi-artist dashboard for indie labels & human managers" },
  { product: "Complete AI Library", price: `${LIBRARY_PRICE_LABEL} one-time`, value: "Downloadable prompts & playbooks for Claude, ChatGPT, Cursor, Codex, Grok" },
  { product: "Industry Directory CSV", price: `${DIRECTORY_CSV_PRICE_LABEL} one-time`, value: `Full ${DIRECTORY_TOTAL_LABEL}-contact Artists & Industry Directory export` },
  { product: "ArtistEPKs Full Kit", price: "$19.99–$29", value: "Press-ready electronic press kit via artistepks.com" },
  { product: "AI Credit Top-Ups", price: "Usage-based", value: "Zero-friction token refills so artists never need their own API keys" },
] as const;

export const KICKSTARTER_LADDER = [
  { price: "$20", name: "Founding Artist Pass", body: "1 full year All-Access ($240 retail) + starter AI credits + PRO/EIN toolkit" },
  { price: "$40", name: "Creator's Library Bundle (Target Avg)", body: "Everything in $20 + Complete AI Library download (Claude, GPT, Grok, Cursor)" },
  { price: "$60", name: "Press-Ready Artist Bundle", body: "Everything in $40 + ArtistEPKs full electronic press kit" },
  { price: "$80", name: "Founder's Studio Bundle", body: "Everything in $60 + 2nd full year All-Access + extra AI credits" },
  { price: "$100", name: "All-In Industry Pack", body: `Everything in $80 + full ${DIRECTORY_TOTAL_LABEL}-contact Artists & Industry Directory CSV` },
] as const;

export const GTM_PILLARS = [
  {
    kicker: "Pillar 1 · Owned Data + AI Outreach",
    title: "AI-Labeled Sales Rep Agent Army (10,000 Artist Emails)",
    points: [
      "10,000 verified real artist emails already in hand — immediate day-1 distribution asset.",
      "Transparent, AI-labeled Artispreneur sales rep agents with dedicated secondary domains, mailboxes, and agent phone/email accounts.",
      "Personalized, value-first outreach to all 10,000 artists to establish real, measured CAC & ROAS before scaling paid spend.",
    ],
  },
  {
    kicker: "Pillar 2 · Peer Distribution",
    title: "Working-Artist Influencers ($250 Flat + 30% Rev Share)",
    points: [
      "Target serious working artists with real local scenes — not overpriced celebrity influencers.",
      "$250 flat fee buys bio tag + 1 post/story + 30% recurring affiliate rev share via unique referral link.",
      "Breaks even at ~9–10 conversions ($40 avg); delivers 1.46x–1.95x net cash ROI at 15–20 conversions.",
    ],
  },
  {
    kicker: "Pillar 3 · Cultural Moat & Media",
    title: "Artispreneur Presents: xlocal Pop-Up Parties",
    points: [
      "$2,500–$3,000 base/party ($1K venue, $1K for 5 paid performers @ $200, up to $1K host/DJ/door staff).",
      "Fan-voting campaigns to win paid slots drive pre-event viral sign-ups; free openers + great DJ keep it a real party.",
      "Launching in Chicago, NYC & Iowa — every stop is live-streamed & clipped into evergreen paid/organic ad creative.",
    ],
  },
  {
    kicker: "Pillar 4 · Community & Paid Flywheel",
    title: "Sponsorships, Scholarships, Libraries & Paid Media",
    points: [
      "$500 Meetup & Eventbrite sponsorships for on-site QR/stage promo + $500 Studio Scholarships at partner studios.",
      "Non-commercial Music Business Lab workshops at schools & city public libraries (Chicago, NYC, Des Moines).",
      "5-channel paid media (Meta, TikTok Spark Ads, YouTube pre-roll, Spotify audio, LinkedIn) retargeting engaged traffic.",
    ],
  },
] as const;

export const CHANNEL_ROWS = [
  { channel: "10K Email Agent Army", unitCost: "Low fixed stack", net: "$36.40–$38.80", breakEven: "Proves real CAC" },
  { channel: "Working-Artist Influencer", unitCost: "$250 + 30% rev", net: "$24.40–$26.80", breakEven: "~9–10 conv." },
  { channel: "Meetup / Eventbrite Spon.", unitCost: "$500 / event", net: "$36.40–$38.80", breakEven: "~13–14 conv." },
  { channel: "xlocal Showcase (Base)", unitCost: "$2,500–$3,000", net: "$36.40–$38.80", breakEven: "65–82 (+ media)" },
  { channel: "Paid Media (5 Channels)", unitCost: "Target CAC $25–$75", net: "$36.40–$38.80", breakEven: "Kill >1.5x CAC" },
] as const;

export const ECONOMICS_KPIS = [
  { value: "$27.88", label: "Target Blended Acq. CAC", detail: "Paid + working-artist engine" },
  { value: "1.46x–1.95x", label: "Influencer Year-1 Net ROI", detail: "At 15–20 backers / artist" },
  { value: "3% vs 9%", label: "Stripe Post-Launch Lift", detail: "Direct checkout saves 6% fees" },
] as const;

export const INFLUENCER_BARS = [
  { label: "Cost ($250)", value: 250, display: "$250" },
  { label: "10 Conv. (Break-Even)", value: 244, display: "$244" },
  { label: "15 Conv. (Base Case)", value: 366, display: "$366" },
  { label: "20 Conv. (Strong)", value: 488, display: "$488" },
] as const;

export const CAPITAL_STEPS = [
  {
    step: "Step 1 · Now (Days 1–30)",
    title: "Moderated Kickstarter Bridge",
    amount: "$10K Goal → $25K Target",
    tag: "Non-dilutive proof",
    points: [
      "All-or-nothing $10K official goal builds fast momentum; $25K target scales outreach.",
      "Funds AI-labeled Sales Rep Agent Army (dedicated mailboxes, agent phone/email, subscriptions) to reach all 10,000 real artist emails.",
      "Funds direct paid ads + first xlocal live shows so artists receive immediate real-world value.",
      "Output: Verified paying-artist demand, real measured CAC & ROAS.",
    ],
  },
  {
    step: "Step 2 · Days 1–14",
    title: "Free Startup Cloud & AI Credits",
    amount: "$17.7K–$37.7K Verified",
    tag: "Zero-dilution compute",
    points: [
      "Cloudflare for Startups ($10,000 bootstrapped tier — runs agent runtime, Workers, R2, Stream).",
      "AWS Activate Founders ($1K–$5K), ElevenLabs Grants (~$5.5K), Google Cloud Start ($2K).",
      "Microsoft Founders Hub ($200 start → up to $150K scale) + Together AI ($15K upside).",
      "Output: Directly offsets compute & AI burn, extending Pre-Seed runway.",
    ],
  },
  {
    step: "Step 3 · Months 1–18",
    title: "18-Month Pre-Seed Raise",
    amount: "$750,000 SAFE",
    tag: "Institutional scale",
    points: [
      "YC Post-Money SAFE funding full-time execution + 3 key founding hires (Months 6–9).",
      "Scales 18-city xlocal tour, 160+ working-artist influencers, 30 sponsorships & 30 studio scholarships.",
      "Funds full-retail frontier AI reasoning stack, artist credit pool & DE C-Corp/409A compliance.",
      "Output: Target 7.5K–10K paying artists ($1.8M–$2.4M ARR) → Series A or default-alive.",
    ],
  },
] as const;

/** Kickstarter bridge allocation from the Dec 18, 2026 Agent Army PRD. */
export const KICKSTARTER_ALLOCATION = [
  { bucket: "AI Sales Rep Agent Army", min: "$1,800", minShare: "18.0%", target: "$4,000", targetShare: "16.0%", unlocks: "90-day Lean ($1,194) or Scale ($3,343) stack + domains & enrichment buffer" },
  { bucket: "Paid Marketing & Ads", min: "$3,200", minShare: "32.0%", target: "$7,500", targetShare: "30.0%", unlocks: "Retargeting of the 10k artist list while AI reps email them + lookalikes" },
  { bucket: "First xlocal Live Shows", min: "$3,000", minShare: "30.0%", target: "$9,000", targetShare: "36.0%", unlocks: "1 Chicago show ($10k) or 3 shows: Chicago, NYC, Des Moines/Iowa ($25k)" },
  { bucket: "Fees (~9%) + Artist Credits / Buffer", min: "$2,000", minShare: "20.0%", target: "$4,500", targetShare: "18.0%", unlocks: "Platform/Stripe fees + PRO/EIN artist credits & contingency" },
] as const;

export const USE_OF_FUNDS = [
  {
    key: "team",
    label: "Founding Team",
    short: "Team",
    amount: 315_000,
    amountLabel: "$315,000",
    share: 42.0,
    shareLabel: "42.0%",
    color: "#c0272d",
    scope: "Founder lean 18 mos ($90K) + 3 staged hires Mos 6–9: Founding AI Eng ($105K), Head of Growth/Events ($70K), Creative/Community ($50K). 10–15% option pool.",
  },
  {
    key: "marketing",
    label: "Marketing & 18-City xlocal Tour",
    short: "Marketing & Tour",
    amount: 195_000,
    amountLabel: "$195,000",
    share: 26.0,
    shareLabel: "26.0%",
    color: "#f5c100",
    scope: "18-city xlocal tour ($54K), 160 artist influencers ($40K), 18-mo paid media ($66K), 30 sponsorships ($15K), 30 studio scholarships ($15K), schools/libraries ($5K).",
  },
  {
    key: "legal",
    label: "Legal, DE C-Corp, Compliance & Buffer",
    short: "Legal & Buffer",
    amount: 100_000,
    amountLabel: "$100,000",
    share: 13.3,
    shareLabel: "13.3%",
    color: "#1a1a1a",
    scope: "DE C-Corp conversion, cap table/409A, SAFE closing & music legal ($25K) + 10% operating contingency buffer ($75K).",
  },
  {
    key: "compute",
    label: "AI Compute & Artist Credits",
    short: "AI Compute & Pool",
    amount: 80_000,
    amountLabel: "$80,000",
    share: 10.7,
    shareLabel: "10.7%",
    color: "#8a6d00",
    scope: "Ultra subs 18 mos ($19.8K), highest-reasoning API tokens ($30.2K), Artist AI credit & PRO/EIN pool ($24K), Cloudflare/Supabase/CRM stack ($6K). Budgeted at 100% retail.",
  },
  {
    key: "media",
    label: "Media Production",
    short: "Media Production",
    amount: 60_000,
    amountLabel: "$60,000",
    share: 8.0,
    shareLabel: "8.0%",
    color: "#9a1f24",
    scope: "Videographers, live-stream ops, short-form clip editors & designers across 18 xlocal stops + studio sessions + OpenArt / ElevenLabs / video AI.",
  },
] as const;

export const ARR_TRAJECTORY = [
  { quarter: "Q1", months: "Mos 1–3", artists: "~750 Artists", arr: 180, arrLabel: "$180K" },
  { quarter: "Q2", months: "Mos 4–6", artists: "~1,800 Artists", arr: 432, arrLabel: "$432K" },
  { quarter: "Q3", months: "Mos 7–9", artists: "~3,500 Artists", arr: 840, arrLabel: "$840K" },
  { quarter: "Q4", months: "Mos 10–12", artists: "~5,500 Artists", arr: 1320, arrLabel: "$1,320K" },
  { quarter: "Q5", months: "Mos 13–15", artists: "~7,500 Artists", arr: 1800, arrLabel: "$1,800K" },
  { quarter: "Q6", months: "Mos 16–18", artists: "~9,000+ Artists", arr: 2160, arrLabel: "$2,160K" },
] as const;

export const TRAJECTORY_MILESTONES = [
  {
    when: "Q1 (Months 1–3)",
    title: "Proof & Foundation",
    points: ["Kickstarter $10K–$25K+ closed", "10K artist outreach → real CAC", "500–1,000 paying artists", "3–5 xlocal stops (CHI/NYC/IA)", "Startup cloud credits secured"],
  },
  {
    when: "Q2–Q3 (Months 4–9)",
    title: "Team & Channel Scale",
    points: ["Hire AI Eng & Growth/Events Lead", "60+ working-artist influencers", "10 cumulative xlocal tour stops", "Pro ($200) & Label ($25/art) live", "School & library workshops pilot"],
  },
  {
    when: "Q4 (Months 10–12)",
    title: "Cross $1M+ ARR",
    points: ["Hire Creative & Community Lead", "5,500 paying artists (~$1.32M)", "Year-2 retail renewals begin", "14 xlocal stops + studio grants", "Stripe checkout cuts fees to ~3%"],
  },
  {
    when: "Q5–Q6 (Months 13–18)",
    title: "Series A / Default-Alive",
    points: ["18-city xlocal tour complete", "160+ active artist affiliates", "7.5K–10K artists ($1.8M–$2.4M)", "National library & campus labs", "Series A ready or default-alive"],
  },
] as const;

export const FOUNDER_POINTS = [
  "GTM AI & Automation Manager at Atlas HXM — builds production AI revenue & GTM systems daily.",
  "Independent Recording Artist (Pat Dia) — lived the exact indie admin, royalty & booking pain firsthand.",
  "Creator of LiveBuildAI & Founder of LetsVibeAI — deep hands-on builder in agentic AI products.",
  "Built & Shipped Artispreneur Solo — full Next.js/Cloudflare platform, Artie AI, 53.6K directory & ArtistEPKs.",
  "Proven Live Event Producer — created xlocal Music Series (since 2018) & College Rap Battles.",
] as const;

export const FOUNDING_HIRES = [
  { role: "Founding Full-Stack / AI Engineer", when: "Month 6 · $105K budgeted", body: "Owns Artie reasoning pipelines, Cloudflare Workers agent runtime, Stripe billing, and Label/Pro tier product velocity." },
  { role: "Head of Growth & xlocal Events", when: "Month 7 · $70K budgeted", body: "Scales the 18-city xlocal tour, 160+ working-artist influencer roster, Meetup/Eventbrite sponsorships & studio partners." },
  { role: "Creative & Community Lead", when: "Month 9 · $50K budgeted", body: "Drives short-form media factory from live shows, studio scholarships, and national school & public library workshops." },
] as const;

export const ASK_CARDS = [
  { value: RAISE_LABEL, label: "Pre-Seed Raise", detail: `Standard ${SAFE_LABEL}. 18-month full-time runway to ${TARGET_ARR_RANGE} ARR target.` },
  { value: "$10K – $25K", label: "Minimum Angel Check", detail: "Open to strategic angels, music-tech operators & pre-seed VCs." },
  { value: "Live Proof Now", label: "Kickstarter + 10K List", detail: `${KICKSTARTER_BRIDGE} moderated bridge activating 10K artist emails & first xlocal shows.` },
] as const;

export function fundsTotal(): number {
  return USE_OF_FUNDS.reduce((sum, row) => sum + row.amount, 0);
}
