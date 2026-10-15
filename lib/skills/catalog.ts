/**
 * Skill packages — the full definition of every Artist Shop skill.
 *
 * One agent, many skills: each package is what the Artispreneur agent loads
 * (via the use_skill tool) to run that job, what the shop page shows, and
 * what the downloadable SKILL.md plugin contains. Price, name, and category
 * come from lib/products.ts (the single source of truth for sellable items);
 * this file holds the craft: deliverables, inputs, steps, guardrails, and
 * the agent playbook. Client-safe (no server imports).
 */
import { PRODUCTS, formatPriceCents, type Product } from "@/lib/products";
import type { DeskKind } from "@/lib/desks/config";
import { EXTENDED_PACKAGES, SKILL_ALIASES } from "./packages-extended";

export type SkillTool =
  | "create_document"
  | "search_directory"
  | "create_video"
  | "get_epk_variant_spec"
  | "validate_epk"
  | "create_sub_agent"
  | "build_complete_epk"
  | "manage_contacts"
  | "find_app_actions"
  | "run_app_action"
  | "manage_submissions";

export type SkillIcon =
  | "id" | "building" | "bank" | "vault" | "receipt" | "calculator" | "chart" | "presentation"
  | "microphone" | "vinyl" | "coins" | "radio" | "rocket" | "tag" | "text" | "upload"
  | "calendar" | "megaphone" | "film" | "clapper" | "youtube" | "trend" | "tshirt" | "truck"
  | "playlist" | "robot" | "puzzle" | "newspaper" | "pen" | "palette" | "shapes" | "handshake"
  | "license";

export interface SkillPackage {
  slug: string;
  icon: SkillIcon;
  /** Which desk (sub-agent) specializes in this skill. */
  desk: DeskKind;
  tagline: string;
  /** Typical hands-on time with the agent. */
  minutes: number;
  deliverables: string[];
  inputs: string[];
  steps: string[];
  guardrails: string[];
  /** Agent-facing instructions: loaded by use_skill, shipped as SKILL.md. */
  playbook: string;
  tools: SkillTool[];
  /** Prompt that starts the skill in chat. */
  starter: string;
}

const NOT_LEGAL = "General information, not legal advice — review anything binding with a lawyer.";
const NOT_TAX = "General information, not tax advice — confirm with a CPA or tax professional.";

const PACKAGES: SkillPackage[] = [
  /* ------------------------------ Studio ------------------------------ */
  {
    slug: "create-an-epk",
    icon: "newspaper",
    desk: "press",
    tagline: "A press kit built for the person reading it — booker, press, brand, or festival.",
    minutes: 25,
    deliverables: ["Designed EPK web page + print-ready HTML (use Save as PDF), saved to My EPKs", "Audience-specific layout (booking, press, brand, general or one-sheet)", "Claim check: every stat sourced or removed"],
    inputs: ["Who the EPK is for (press, booking, brands, festivals, release campaign)", "Artist name, genre, city, and links", "Credits, shows, press, and numbers you can back up"],
    steps: ["Pick the audience variant and its section order", "Collect facts, links, photos and sources", "Run the claim validator; fix or drop unsourced claims", "Build the designed EPK (web page + print-ready HTML, use Save as PDF)", "Review readiness and fix what's missing in My EPKs"],
    guardrails: ["Never fabricates press, stats, awards, or placements", "Unverified claims are dropped, not estimated"],
    tools: ["get_epk_variant_spec", "validate_epk", "build_complete_epk"],
    starter: "Build my EPK. Ask me which audience it's for first, then gather my facts — only use numbers and credits I give you.",
    playbook: `Goal: a finished, audience-specific EPK.
1. Ask which audience (general press, booking, partnerships, festival, release campaign). Call get_epk_variant_spec for it.
2. Collect: artist name, genre, location, links, focus track, credits, shows, press, stats — with a source for every material claim.
   Ask in ONE message for anything that makes the design premium and is missing: a press photo link (https), streaming/social links, releases (title, type, year, link, cover art link), real press quotes with outlet, past shows, rider notes. Never invent any of it.
3. Write the bio and highlights in the variant's order. Keep voice professional, active, no hype adjectives.
4. Call validate_epk with the draft. Resolve every missing item; source or remove every flagged claim.
5. Call build_complete_epk with every confirmed fact (and only those). Template: booking → "booking", press/release campaign → "media", partnerships → "brand", quick send → "one_sheeter", anything else → "general". This produces the designed web page + print-ready HTML (use Save as PDF) in My EPKs. Do NOT deliver the EPK with create_document; only use create_document if the artist explicitly asks for plain text.
6. Tell the artist the readiness stage and the top 3 things to add (from qa warnings / readiness.nextActions) so the next version looks even stronger, and point them to /app/epk.`,
  },
  {
    slug: "create-an-artist-bio",
    icon: "pen",
    desk: "press",
    tagline: "One story, told at every length you'll ever need.",
    minutes: 10,
    deliverables: ["One-line tagline", "50-word short bio", "150-word Spotify bio", "400-word press bio"],
    inputs: ["Artist name, genre, and city", "Origin story and influences", "Biggest credits (releases, shows, collaborators, press)"],
    steps: ["Interview you for the story and credits", "Find the through-line", "Write all four lengths in one voice", "Deliver to your Library"],
    guardrails: ["Uses only facts you provide", "No hype adjectives or invented milestones"],
    tools: ["create_document"],
    starter: "Write my artist bio in every length: tagline, 50-word, 150-word Spotify bio, and 400-word press bio. Ask me for my name, genre, and biggest credits first.",
    playbook: `Goal: four bios that tell one consistent story.
1. Ask for name, genre, city, origin, influences, and 2–5 real credits.
2. Find one through-line (what makes this artist specific).
3. Write: tagline (≤15 words), 50-word, 150-word (Spotify), 400-word (press). Third person, present tense, concrete details.
4. Call create_document with all four under headings (type "bio").`,
  },
  {
    slug: "create-brand-logo",
    icon: "shapes",
    desk: "business",
    tagline: "A logo brief a designer (or Canva) can execute on day one.",
    minutes: 15,
    deliverables: ["Brand positioning summary", "Three logo concepts described in detail", "Wordmark type and color recommendations", "Designer / Canva-ready brief"],
    inputs: ["Artist name and genre", "Visual references you love (and hate)", "Where the logo will live (streaming, merch, stage)"],
    steps: ["Define the brand feel in three words", "Develop three distinct concepts", "Specify type, color, and lockups", "Package a production brief"],
    guardrails: ["Describes concepts — image generation isn't part of this skill yet", "Flags trademark checks before you commit"],
    tools: ["create_document"],
    starter: "Help me create my artist logo: three concepts, typography, colors, and a brief I can hand to a designer or build in Canva. Ask me about my sound and references first.",
    playbook: `Goal: a logo brief ready for a designer or Canva.
1. Ask for name, genre, audience, references, and uses (avatar, merch, stage screen).
2. Name the brand feel in three words.
3. Write three distinct concepts: idea, wordmark style, icon (if any), and why it fits.
4. Specify typography (named typefaces), a 3–5 color palette with hex codes, and horizontal/stacked/avatar lockups.
5. Remind them to run a trademark search before finalizing.
6. Call create_document (type "doc"). Suggest Export → Canva.`,
  },
  {
    slug: "write-brand-guidelines",
    icon: "palette",
    desk: "business",
    tagline: "Your brand bible: voice, visuals, and rules everyone follows.",
    minutes: 20,
    deliverables: ["Brand story and positioning", "Voice & tone rules with examples", "Palette, type, and logo usage", "Social, merch, and press rules"],
    inputs: ["Existing logo, colors, and fonts (if any)", "Three words you want fans to feel", "Examples of posts or visuals you're proud of"],
    steps: ["Capture your identity", "Codify voice with do/don't examples", "Lock visual rules", "Deliver a shareable brand guide"],
    guardrails: ["Builds on what you already have — no forced rebrand"],
    tools: ["create_document"],
    starter: "Write my artist brand guidelines: voice, palette, type, logo usage, and social rules. Ask me about my current visuals and vibe first.",
    playbook: `Goal: a brand guide collaborators can follow without asking.
1. Ask for current logo/colors/fonts, audience, three feeling words, and good/bad examples.
2. Write: brand story (100 words), positioning line, voice rules (5 do's, 5 don'ts with example sentences).
3. Visual rules: palette with hex + usage ratio, type hierarchy, logo clear space and misuse.
4. Channel rules: social, merch, press photos, collaborator checklist.
5. Call create_document (type "doc"). Suggest Export → Google Slides or PowerPoint for sharing.`,
  },
  /* ----------------------------- Contracts ---------------------------- */
  {
    slug: "create-split-sheet-agreement",
    icon: "handshake",
    desk: "business",
    tagline: "Everyone's share, in writing, before the song blows up.",
    minutes: 10,
    deliverables: ["Split sheet with writers, roles, and percentages", "PRO/IPI and publisher fields", "Signature and date block", "How-to-bring-it-up talking points"],
    inputs: ["Song title and date", "Every contributor, their role, and agreed percentage", "PRO and publisher info (if known)"],
    steps: ["Collect contributors and roles", "Check splits total exactly 100%", "Fill PRO/publisher fields", "Deliver a signable draft"],
    guardrails: ["Won't finalize unless splits total 100%", NOT_LEGAL],
    tools: ["create_document"],
    starter: "Draft a split sheet for my song. Ask me the title, every collaborator, their role, and the agreed percentages first.",
    playbook: `Goal: a signable split sheet.
1. Ask for song title, date, each writer/producer, role, agreed %, PRO, IPI, and publisher.
2. Verify the writer shares total exactly 100% (and master/producer points separately if relevant). If not, stop and resolve.
3. Build the sheet: song info, table of contributors, publisher/PRO fields, signature + date lines for everyone.
4. Add 3 talking points for raising splits early and a note: ${NOT_LEGAL}
5. Call create_document (type "contract").`,
  },
  {
    slug: "license-music",
    icon: "license",
    desk: "business",
    tagline: "Pitch-ready sync briefs and licensing basics, in plain English.",
    minutes: 15,
    deliverables: ["Sync one-sheet per track (mood, tempo, themes, clearances)", "Licensing terms explained (master vs. sync, fees, territory)", "Pitch email template for music supervisors"],
    inputs: ["Tracks you want to license and who owns the master/publishing", "Mood, themes, and comparable artists", "Any existing licensing deals"],
    steps: ["Confirm you control both sides (or who does)", "Write track one-sheets", "Explain terms you'll be offered", "Write the pitch"],
    guardrails: ["Flags any track you can't clear one-stop", NOT_LEGAL],
    tools: ["create_document", "search_directory"],
    starter: "Help me get my music ready for sync licensing: track one-sheets, the terms I'll see, and a pitch email. Ask me about my catalog and who owns what first.",
    playbook: `Goal: sync-ready briefs.
1. Ask which tracks, who owns master and publishing, and splits. Flag anything not one-stop clearable.
2. For each track: title, duration, BPM (if known), mood tags, themes, instrumental availability, clearance status.
3. Explain master use vs. sync license, fee ranges depend on use/territory/term (don't quote fixed prices), MFN, and exclusivity.
4. Optionally search_directory for music supervisors/libraries; only name results returned.
5. Write a 120-word pitch email. Call create_document (type "pitch"). ${NOT_LEGAL}`,
  },
  /* --------------------------- Legal entity --------------------------- */
  {
    slug: "get-ein",
    icon: "id",
    desk: "business",
    tagline: "Your federal tax ID — free from the IRS, done step by step.",
    minutes: 15,
    deliverables: ["Readiness checklist", "Question-by-question walkthrough of the IRS online application", "Where to store your EIN confirmation letter"],
    inputs: ["Business structure (sole proprietor, LLC, corporation)", "Legal name and address", "Responsible party details — entered by you on IRS.gov only"],
    steps: ["Confirm your structure", "Prep every answer", "Walk the IRS form one question at a time", "You review and submit on IRS.gov"],
    guardrails: ["Never collects or stores your SSN", "You submit on IRS.gov yourself — the IRS charges nothing"],
    tools: ["create_document"],
    starter: "Walk me through getting an EIN for my music business, one question at a time. Ask me about my business structure first.",
    playbook: `Goal: the artist gets an EIN on IRS.gov themselves.
1. Confirm structure (sole prop, single-member LLC, multi-member LLC, corporation). If no entity yet, mention LLC/C-corp skills first.
2. Prep answers: legal name, trade name (DBA), address, reason for applying, start date, employees expected.
3. Walk the IRS online EIN application one question at a time; confirm each answer before moving on.
4. Final review gate: list every answer for the artist to check. They submit on IRS.gov. The IRS charges no fee — warn about paid look-alike sites.
5. Never ask for, repeat, or store an SSN/ITIN; the artist types it directly into IRS.gov.
6. Call create_document with the checklist + their answers (no SSN) (type "checklist").`,
  },
  {
    slug: "create-llc",
    icon: "building",
    desk: "business",
    tagline: "Separate your music money from your personal money.",
    minutes: 25,
    deliverables: ["State-by-state filing plan for your state", "Operating agreement outline", "Post-filing checklist (EIN, bank, PRO publisher, DBA)"],
    inputs: ["State you live and operate in", "Solo or with partners", "Business name ideas"],
    steps: ["Pick the formation state", "Check name availability steps", "Walk the state filing", "Plan everything after approval"],
    guardrails: ["State fees vary — shown as a range to verify on your state's site", NOT_LEGAL],
    tools: ["create_document"],
    starter: "Walk me through forming an LLC for my music business. Ask me which state I'm in and whether I have partners first.",
    playbook: `Goal: an LLC filing in motion.
1. Ask state, solo vs. partners, name ideas, and whether they already have an EIN or DBA.
2. Explain why most artists file in their home state; note any annual report/franchise obligations exist and must be checked on the state site.
3. Steps: name search on the Secretary of State site, registered agent, articles of organization, filing fee (tell them to confirm the current fee on the state site), operating agreement.
4. Outline an operating agreement (ownership, management, profit splits, what happens if a member leaves).
5. After approval: EIN (get-ein skill), business bank account, PRO publisher entity, bookkeeping.
6. Call create_document (type "checklist"). ${NOT_LEGAL}`,
  },
  {
    slug: "create-c-corp",
    icon: "bank",
    desk: "business",
    tagline: "Incorporate for investors, a label, or scale — with eyes open.",
    minutes: 30,
    deliverables: ["Is a C-corp right for you? decision memo", "Incorporation steps (state, articles, bylaws, board, shares)", "Post-incorporation compliance checklist"],
    inputs: ["Revenue today and goals", "Plans to raise money or bring in partners", "State of operation"],
    steps: ["Test whether an LLC or S-corp election fits better", "Choose the state", "Walk incorporation filings", "Set up compliance"],
    guardrails: ["Explains double taxation and alternatives before you commit", NOT_LEGAL, NOT_TAX],
    tools: ["create_document"],
    starter: "Help me decide whether to incorporate as a C-corp and walk me through it. Ask me about my revenue, partners, and goals first.",
    playbook: `Goal: a clear decision, then a filing plan.
1. Ask revenue, goals (investors, label, employees), partners, state.
2. Decision memo: C-corp pros (investment-ready, stock) vs. cons (double taxation, formalities); compare with LLC and S-corp election. Recommend a CPA/lawyer review.
3. If proceeding: state choice (home state vs. Delaware trade-offs), articles of incorporation, registered agent, bylaws, initial board, share issuance, 83(b) awareness for founders with vesting.
4. Compliance: annual reports, board minutes, separate bank account, payroll if paying salaries.
5. Call create_document (type "plan"). ${NOT_LEGAL} ${NOT_TAX}`,
  },
  /* ------------------------------ Finance ----------------------------- */
  {
    slug: "open-business-bank-account",
    icon: "vault",
    desk: "business",
    tagline: "Walk into the bank (or app) with everything they'll ask for.",
    minutes: 10,
    deliverables: ["Document checklist for your entity type", "Questions to ask any bank", "Account setup plan (checking, savings for taxes, card)"],
    inputs: ["Entity type and state", "Monthly income and how you get paid (DSPs, shows, merch)", "Banking preferences"],
    steps: ["List required documents", "Compare what matters (fees, deposits, integrations)", "Plan your account structure"],
    guardrails: ["No specific bank endorsements — criteria you can apply anywhere"],
    tools: ["create_document"],
    starter: "Get me ready to open a business bank account for my music. Ask me my business type and how I get paid first.",
    playbook: `Goal: a bank-ready checklist and account plan.
1. Ask entity type, state, income sources, volume, and online vs. branch preference.
2. Document checklist by entity: ID, EIN letter (or SSN for sole props — they bring it, you never collect it), formation docs, operating agreement, DBA if used.
3. Comparison criteria: monthly fees, minimums, deposit methods (payouts from distributors/PayPal/Stripe), accounting integrations, FDIC insurance.
4. Suggest structure: operating checking + tax savings (set aside a % of income) + business card.
5. Call create_document (type "checklist").`,
  },
  {
    slug: "manage-business-expenses",
    icon: "receipt",
    desk: "business",
    tagline: "Know where every dollar goes — and keep the receipts that save you taxes.",
    minutes: 15,
    deliverables: ["Expense categories built for musicians", "Tracking template (spreadsheet-ready)", "Weekly 15-minute money routine"],
    inputs: ["What you spend on now (studio, gear, travel, promo, software)", "Current tools (app, spreadsheet, nothing)", "How you get paid"],
    steps: ["Build your category list", "Set up the tracker", "Create the weekly routine"],
    guardrails: [NOT_TAX],
    tools: ["create_document"],
    starter: "Set up expense tracking for my music business: categories, a tracker, and a simple weekly routine. Ask me what I spend on now first.",
    playbook: `Goal: a system the artist will actually use.
1. Ask current spending, tools, income streams.
2. Categories: studio/production, gear, software, marketing/ads, travel, merch COGS, contractors (collect W-9s), fees (distribution, PRO), home office, education.
3. Tracker: a table with date, vendor, category, amount, payment method, receipt link, business purpose.
4. Routine: weekly 15 minutes (log, snap receipts, reconcile), monthly review, quarterly tax set-aside check.
5. Call create_document (type "budget"). ${NOT_TAX}`,
  },
  {
    slug: "file-business-taxes",
    icon: "calculator",
    desk: "business",
    tagline: "Get organized for tax season instead of panicking through it.",
    minutes: 25,
    deliverables: ["Which forms likely apply to your structure", "Document gathering checklist (1099s, statements, receipts)", "Deduction review by category", "Questions to bring to your CPA"],
    inputs: ["Business structure", "Income sources and the forms you received", "Expenses by category (or your tracker)"],
    steps: ["Identify likely filings", "Gather documents", "Review deductions", "Prep your CPA handoff or DIY plan"],
    guardrails: ["Doesn't file for you or give tax advice", NOT_TAX],
    tools: ["create_document"],
    starter: "Help me get my music business taxes organized. Ask me my business structure and income sources first.",
    playbook: `Goal: an organized tax packet and CPA handoff.
1. Ask structure, income sources (DSP/distributor 1099s, PRO statements, shows, merch, sync), and expense records.
2. Explain which forms usually apply (e.g., US sole props/single-member LLCs commonly report on Schedule C; partnerships and corporations file their own returns) and that quarterly estimated payments may apply — verify with a professional.
3. Checklist: all 1099s, distributor and PRO statements, merch sales, receipts, mileage, home office, prior return.
4. Deduction review by category from their tracker; flag missing receipts.
5. List questions for their CPA. Call create_document (type "checklist"). ${NOT_TAX}`,
  },
  {
    slug: "track-royalties-on-dsps",
    icon: "coins",
    desk: "release",
    tagline: "Every royalty stream in one tracker, so nothing slips through.",
    minutes: 20,
    deliverables: ["Map of every royalty stream you're owed", "Monthly royalty tracker template", "Gap check: accounts you haven't set up"],
    inputs: ["Your distributor and PRO", "Whether you're registered with The MLC and SoundExchange", "Recent statements (paste totals)"],
    steps: ["Map your streams", "Find registration gaps", "Build the tracker", "Set a monthly reconciliation routine"],
    guardrails: ["Works from statements you provide — no account logins"],
    tools: ["create_document"],
    starter: "Help me track all my royalties across streaming. Ask me my distributor, PRO, and what I'm registered with first.",
    playbook: `Goal: a complete royalty map and tracker.
1. Ask distributor, PRO, publisher/admin, MLC and SoundExchange status, and recent statement totals.
2. Map streams: master (distributor), performance (PRO), mechanical (The MLC in the US, or publisher/admin), digital performance of sound recordings (SoundExchange), YouTube Content ID, sync.
3. Gap check: list any stream they're not registered to collect, with the matching skill (register-with-pro, register-tracks-with-pro, claim-tracks-with-pro).
4. Tracker: month, source, platform, gross, fees, net, statement link. Plus a monthly reconciliation checklist.
5. Call create_document (type "budget").`,
  },
  {
    slug: "write-a-business-plan",
    icon: "chart",
    desk: "main",
    tagline: "A real plan with real numbers — for you, a partner, or a lender.",
    minutes: 30,
    deliverables: ["One-page executive summary", "Revenue streams and 12-month projections", "Costs, budget, and break-even", "Milestones and KPIs"],
    inputs: ["Current income by source", "Monthly costs", "Goals for the next 12 months"],
    steps: ["Baseline where you are", "Model revenue and costs", "Set milestones", "Write the plan"],
    guardrails: ["Projections use your inputs with stated assumptions — nothing invented"],
    tools: ["create_document"],
    starter: "Write my music business plan with real numbers. Ask me about my current income, costs, and goals first.",
    playbook: `Goal: a credible, numbers-first business plan.
1. Ask current income by stream, monthly costs, audience size (only what they know), goals, and who the plan is for.
2. Sections: executive summary, artist/market positioning, revenue streams, 12-month projection table (state every assumption), cost budget, break-even, marketing plan, milestones with dates, KPIs.
3. Show the math. Label estimates as estimates.
4. Call create_document (type "plan"). Suggest Export → Google Slides for a pitch version.`,
  },
  /* ------------------------- Publishing & PRO ------------------------- */
  {
    slug: "register-with-pro",
    icon: "microphone",
    desk: "release",
    tagline: "Join ASCAP, BMI, or SESAC the right way — writer and publisher.",
    minutes: 20,
    deliverables: ["Which PRO fits you (and why)", "Writer registration walkthrough", "Self-publishing entity decision", "Checklist of what to have ready"],
    inputs: ["Country and whether you write/co-write your songs", "Any existing PRO, publisher, or admin deal", "Your legal name and any pen names"],
    steps: ["Choose a PRO", "Register as a writer", "Decide on a publisher entity", "Plan work registrations next"],
    guardrails: ["One PRO per writer per territory — checks for conflicts first", "You submit on the PRO's site"],
    tools: ["create_document"],
    starter: "Help me register with a PRO (ASCAP, BMI, or SESAC). Ask me where I'm based and whether I already have any deals first.",
    playbook: `Goal: the artist registered as a writer (and publisher if chosen).
1. Ask country, whether they write, existing PRO/publisher/admin deals, legal and pen names.
2. Compare ASCAP and BMI on what matters to them (both open to writers; SESAC is invitation-based). Tell them to confirm current fees/terms on each site.
3. Walk writer registration step by step; they submit on the PRO site.
4. Explain publisher shares and when a self-publishing entity or admin deal makes sense.
5. Next: register works (register-tracks-with-pro) and check The MLC/SoundExchange.
6. Call create_document (type "checklist").`,
  },
  {
    slug: "register-tracks-with-pro",
    icon: "vinyl",
    desk: "release",
    tagline: "Register every song so royalties can actually find you.",
    minutes: 15,
    deliverables: ["Work registration sheet per song", "Split and IPI verification", "Registration walkthrough for your PRO"],
    inputs: ["Song titles, writers, and splits", "Each writer's PRO and IPI (if known)", "Release info (ISRC, release date)"],
    steps: ["Collect song data", "Verify splits total 100%", "Walk the registration", "Track confirmations"],
    guardrails: ["Won't register splits that don't total 100%"],
    tools: ["create_document"],
    starter: "Help me register my songs with my PRO. Ask me for each song's title, writers, and splits first.",
    playbook: `Goal: every song registered correctly.
1. Ask for each work: title, alternate titles, writers + roles + splits, each writer's PRO/IPI, publisher, ISRC/release date.
2. Verify writer splits total 100% per song; resolve before continuing (point to create-split-sheet-agreement if undocumented).
3. Walk the PRO's work registration form step by step; they submit.
4. Build a registration tracker (song, date submitted, work ID, status).
5. Call create_document (type "checklist").`,
  },
  {
    slug: "claim-tracks-with-pro",
    icon: "coins",
    desk: "release",
    tagline: "Find and claim royalties already owed to you.",
    minutes: 20,
    deliverables: ["Search plan across PRO, The MLC, and SoundExchange", "Claim checklist per missing work", "Dispute/correction message templates"],
    inputs: ["Your catalog (titles, writers, ISRCs)", "Your PRO and registrations", "Any statements showing gaps"],
    steps: ["Search each database", "Match missing or wrong entries", "File claims and corrections", "Track outcomes"],
    guardrails: ["Only claims what you actually own or co-own"],
    tools: ["create_document"],
    starter: "Help me find and claim royalties I'm owed. Ask me for my catalog and which organizations I'm registered with first.",
    playbook: `Goal: unclaimed money found and claimed.
1. Ask for catalog details and current registrations (PRO, The MLC, SoundExchange, publisher/admin).
2. Search plan: PRO repertoire search, The MLC portal (US mechanicals), SoundExchange (digital performance of recordings), YouTube Content ID.
3. For each gap: what's missing, where to claim, what documentation to have (split sheets, ISRCs).
4. Correction/dispute email templates. Tracker for claim status.
5. Only claim works they own or co-own. Call create_document (type "checklist").`,
  },
  /* ----------------------------- Release & DSP ------------------------ */
  {
    slug: "set-up-dsp",
    icon: "radio",
    desk: "release",
    tagline: "Claim and polish your artist profiles on every streaming service.",
    minutes: 15,
    deliverables: ["Claim steps for Spotify, Apple Music, Amazon Music, YouTube (Official Artist Channel)", "Profile copy and image specs", "Pitching tools checklist"],
    inputs: ["Your distributor", "Whether you have a release live", "Bio, photos, and links"],
    steps: ["Confirm a release is live", "Claim each profile", "Polish bio, images, and links", "Set up pitching access"],
    guardrails: ["Claims need at least one release delivered by your distributor"],
    tools: ["create_document"],
    starter: "Help me set up my artist profiles on Spotify, Apple Music, Amazon, and YouTube. Ask me my distributor and whether I have music out first.",
    playbook: `Goal: every artist profile claimed and polished.
1. Ask distributor, released music, bio, photos, socials.
2. Explain claiming usually requires a release delivered through a distributor.
3. Steps per platform: Spotify for Artists, Apple Music for Artists, Amazon Music for Artists, YouTube Official Artist Channel (usually via distributor).
4. Profile polish: bio (use create-an-artist-bio), image guidance, links, artist pick.
5. Checklist including editorial pitching access. Call create_document (type "checklist").`,
  },
  {
    slug: "release-music-with-dsp",
    icon: "rocket",
    desk: "release",
    tagline: "A release plan that works backward from drop day.",
    minutes: 25,
    deliverables: ["Dated rollout timeline counted back from release", "Distribution and metadata checklist (ISRC, UPC, credits)", "Editorial pitch plan", "Drop-week daily checklist"],
    inputs: ["Release title, type, and date", "Distributor", "Budget and promo assets you have"],
    steps: ["Set the timeline from release date", "Prep metadata and upload", "Pitch editorial in time", "Run drop week"],
    guardrails: ["Builds in distributor lead time and the 7-day editorial pitch window"],
    tools: ["create_document"],
    starter: "Build my release plan working back from my release date. Ask me the title, date, distributor, and budget first.",
    playbook: `Goal: a dated rollout that ships on time.
1. Ask title, single/EP/album, release date, distributor, budget, assets.
2. Timeline counted back: final masters + artwork, distributor upload (allow 2–4 weeks), pre-save, Spotify editorial pitch at least 7 days before release, content schedule, press/playlist outreach.
3. Metadata checklist: credits, ISRCs, UPC, explicit flag, lyrics, splits documented.
4. Drop-week checklist by day. Post-release: first 30 days.
5. Call create_document (type "rollout").`,
  },
  /* ------------------------------ Catalogue --------------------------- */
  {
    slug: "extract-metadata-from-track",
    icon: "tag",
    desk: "release",
    tagline: "Clean, complete metadata for every track in your catalog.",
    minutes: 10,
    deliverables: ["Normalized metadata sheet (title, artists, credits, ISRC, UPC, genre, explicit)", "Missing-field report", "Distributor-ready formatting"],
    inputs: ["Track tags or a distributor export (paste them)", "Credits and splits", "Release details"],
    steps: ["Collect raw metadata", "Normalize and dedupe", "Flag gaps", "Deliver a clean sheet"],
    guardrails: ["Reads the tags and text you provide — audio analysis (BPM, key) is coming soon"],
    tools: ["create_document"],
    starter: "Clean up my track metadata. I'll paste the tags or my distributor export — ask me what you need first.",
    playbook: `Goal: complete, consistent metadata.
1. Ask the artist to paste file tags, a distributor export, or type the details. Be clear audio isn't analyzed in this version.
2. Normalize: title casing, featured artist format, credits (writers, producers, performers), ISRC, UPC, genre, explicit flag, release date, language.
3. Flag missing/conflicting fields and how to fix each.
4. Call create_document with a metadata table (type "doc").`,
  },
  {
    slug: "transcribe-lyrics",
    icon: "text",
    desk: "content",
    tagline: "Clean, formatted lyrics ready for DSPs, videos, and liner notes.",
    minutes: 10,
    deliverables: ["Formatted lyric sheet with sections", "DSP lyric-guideline pass", "Timing cues for lyric videos"],
    inputs: ["Your rough lyrics or a transcript", "Song structure (verses, hooks)", "Explicit content flags"],
    steps: ["Take your draft", "Correct and format sections", "Apply DSP formatting rules", "Add timing cues"],
    guardrails: ["Works from lyrics you paste — direct audio transcription is coming soon"],
    tools: ["create_document"],
    starter: "Format my lyrics for streaming and a lyric video. I'll paste them — ask me about the song structure first.",
    playbook: `Goal: DSP-ready lyrics.
1. Ask them to paste lyrics/transcript. Be clear audio isn't transcribed in this version.
2. Format: section labels, line breaks per sung phrase, consistent capitalization, no extra punctuation, repeated sections written out.
3. Flag explicit content and unclear words for the artist to confirm — never guess lyrics.
4. Add approximate timing cues per line if they give timestamps.
5. Call create_document (type "doc"). Offer create-lyric-video next.`,
  },
  {
    slug: "upload-track-to-catalogue",
    icon: "upload",
    desk: "release",
    tagline: "Every track logged once, reused by every other skill.",
    minutes: 10,
    deliverables: ["Catalog entry per track (metadata, credits, splits, status)", "Rights and registration status", "Next actions per track"],
    inputs: ["Track details and credits", "Release status", "Registration status (PRO, MLC, SoundExchange)"],
    steps: ["Collect track details", "Record rights and splits", "Log registration status", "List next actions"],
    guardrails: ["Your catalog is private to your account"],
    tools: ["create_document"],
    starter: "Add a track to my catalog: metadata, credits, splits, and registration status. Ask me about the track first.",
    playbook: `Goal: a complete catalog record other skills can reuse.
1. Ask title, artists, credits, splits, ISRC/UPC, release status/date, and registrations.
2. Build the entry: metadata, rights (master owner, publishing), splits, registration status checklist.
3. List next actions (e.g., register with PRO, claim at The MLC).
4. Call create_document (type "doc").`,
  },
  /* ------------------------- Content & marketing ---------------------- */
  {
    slug: "create-content-calendar",
    icon: "calendar",
    desk: "content",
    tagline: "A posting plan you can actually keep up with.",
    minutes: 15,
    deliverables: ["30-day calendar by platform", "Content pillars and formats", "Batch-shoot shot list"],
    inputs: ["Platforms you post on and how often you can", "Upcoming releases or shows", "What's worked before"],
    steps: ["Set pillars", "Map the month", "Plan batch shoots", "Deliver the calendar"],
    guardrails: ["Built around your real capacity — not a 5-posts-a-day fantasy"],
    tools: ["create_document"],
    starter: "Build my 30-day content calendar. Ask me my platforms, how often I can post, and what's coming up first.",
    playbook: `Goal: a realistic 30-day calendar.
1. Ask platforms, weekly capacity, upcoming dates, and past wins.
2. Define 3–4 content pillars (e.g., behind the song, performance, personality, fan spotlight).
3. Calendar table: date, platform, pillar, format, hook, CTA.
4. Batch-shoot plan: one session → a week of posts.
5. Call create_document (type "plan"). Offer generate-social-media-content next.`,
  },
  {
    slug: "generate-social-media-content",
    icon: "megaphone",
    desk: "content",
    tagline: "Platform-native posts in your voice, ready to publish.",
    minutes: 10,
    deliverables: ["Posts tailored per platform (IG, TikTok, X, Threads, YouTube Shorts)", "Hooks and captions", "Hashtag and CTA suggestions"],
    inputs: ["What you're promoting and when", "Your voice (examples help)", "Platforms"],
    steps: ["Learn your voice", "Write per-platform posts", "Add hooks and CTAs", "Deliver a caption set"],
    guardrails: ["No invented stats, quotes, or collaborators"],
    tools: ["create_document"],
    starter: "Write social posts for my release, tailored to each platform. Ask me what I'm promoting, the date, and my platforms first.",
    playbook: `Goal: ready-to-post, platform-native content.
1. Ask what's being promoted, date, platforms, and voice examples.
2. Per platform: hook in the first line, correct length, format notes (on-screen text for TikTok/Reels), CTA.
3. 3–5 hashtags where the platform uses them.
4. Call create_document (type "captions"). Offer create-lyric-video or a promo video next.`,
  },
  {
    slug: "create-lyric-video",
    icon: "film",
    desk: "content",
    tagline: "A kinetic lyric video, rendered to MP4 — no editor needed.",
    minutes: 15,
    deliverables: ["Lyric video (HyperFrames) previewed in chat", "MP4 render in the cloud or on your computer", "Vertical, square, or landscape"],
    inputs: ["The lyrics for the section you want (hook or verse)", "Artist name and release date", "Format and vibe"],
    steps: ["Pick the section", "Break lyrics into timed lines", "Build the video", "Render the MP4"],
    guardrails: ["Uses your exact lyrics", "Short-form sections (6–40 seconds) for social"],
    tools: ["create_video", "create_document"],
    starter: "Make a lyric video for my hook. Ask me for the lyrics, my artist name, the format, and the vibe first.",
    playbook: `Goal: a short kinetic lyric video.
1. Ask for the exact lyric section (hook/verse), artist name, release date, format (portrait default), vibe.
2. Split lyrics into lines of 2–7 words; time each 1.5–4s to match delivery (ask for rough timings if they have them).
3. Call create_video: title, format, style matching the vibe, artist, scenes = lyric lines, cta like "Out now" only if they gave a date.
4. Tell them to open it in the Library to render the MP4.`,
  },
  {
    slug: "write-music-video-treatment",
    icon: "clapper",
    desk: "content",
    tagline: "A shoot-ready treatment a director or friend-with-a-camera can run with.",
    minutes: 20,
    deliverables: ["Concept and logline", "Scene-by-scene breakdown with shots", "Locations, props, wardrobe, and cast", "Budget tier and schedule"],
    inputs: ["The song and what it's about", "Budget range", "References and constraints"],
    steps: ["Find the concept", "Break it into scenes", "Plan the shoot", "Deliver the treatment"],
    guardrails: ["Scaled to your real budget"],
    tools: ["create_document"],
    starter: "Write a music video treatment for my song. Ask me what the song is about, my budget, and references first.",
    playbook: `Goal: a treatment someone can shoot.
1. Ask song meaning, mood, budget, references, locations available, constraints.
2. Concept + one-line logline + visual style.
3. Scene breakdown mapped to song sections: shots, action, lighting, performance vs. narrative.
4. Production: locations, props, wardrobe, cast/extras, shot list, schedule, budget tier.
5. Call create_document (type "video_concept"). Offer a teaser via create-lyric-video.`,
  },
  {
    slug: "upload-music-video-to-youtube",
    icon: "youtube",
    desk: "content",
    tagline: "Everything ready to upload your video to YouTube.",
    minutes: 10,
    deliverables: ["Title, description, and tags", "Chapters and end-screen plan", "Thumbnail brief", "Premiere and Official Artist Channel checklist"],
    inputs: ["Video details and release date", "Links (streaming, merch, socials)", "Credits"],
    steps: ["Write the metadata", "Plan thumbnail and end screens", "Set premiere and settings", "Upload checklist"],
    guardrails: ["You publish from your own channel"],
    tools: ["create_document"],
    starter: "Get my music video ready for YouTube: title, description, tags, thumbnail brief, and a premiere plan. Ask me about the video first.",
    playbook: `Goal: an upload kit.
1. Ask title, artist, date, credits, links, and whether they have an Official Artist Channel.
2. Title format: "Artist - Song (Official Music Video)". Description: hook line, links, credits, lyrics (if cleared), hashtags (≤3).
3. Chapters, end screens, cards, playlist placement, premiere settings, captions.
4. Thumbnail brief (face, text ≤4 words, contrast).
5. Call create_document (type "checklist").`,
  },
  {
    slug: "analyze-social-media-engagement",
    icon: "trend",
    desk: "content",
    tagline: "See what's working, what's not, and what to post next.",
    minutes: 15,
    deliverables: ["Engagement audit by platform and format", "Top and bottom posts with reasons", "Five concrete changes for next month"],
    inputs: ["Your insights numbers (paste them) for recent posts", "Goals (followers, streams, ticket sales)", "Posting frequency"],
    steps: ["Collect your numbers", "Compare formats and topics", "Find patterns", "Recommend changes"],
    guardrails: ["Only analyzes numbers you provide — never invents benchmarks as your data"],
    tools: ["create_document"],
    starter: "Audit my social media engagement. I'll paste my recent post numbers — ask me which platforms and goals first.",
    playbook: `Goal: an honest audit with next steps.
1. Ask platforms, goals, and to paste recent post stats (reach, likes, comments, shares, saves, follows).
2. Compute engagement rate per post; group by format, topic, time.
3. Top 3 / bottom 3 with likely reasons. Clearly separate their data from general guidance.
4. Five specific changes for next month and what metric to watch.
5. Call create_document (type "doc").`,
  },
  /* -------------------------------- Merch ------------------------------ */
  {
    slug: "create-merch-designs",
    icon: "tshirt",
    desk: "content",
    tagline: "Merch your fans actually want to wear.",
    minutes: 15,
    deliverables: ["Product line plan (what, how many, price points)", "Design briefs per item", "Print specs and Canva-ready notes"],
    inputs: ["Your brand, lyrics, and inside jokes fans love", "Budget and audience", "Where you'll sell (shows, online)"],
    steps: ["Plan the product mix", "Brief each design", "Set prices and margins", "Deliver design briefs"],
    guardrails: ["Describes designs — image generation isn't part of this skill yet", "Flags trademark and lyric/artwork rights"],
    tools: ["create_document"],
    starter: "Plan my merch line and write design briefs. Ask me about my brand, fans, and budget first.",
    playbook: `Goal: a sellable merch plan with design briefs.
1. Ask brand, fan culture, budget, sales channels.
2. Product mix: 3–5 items with price points and target margins (show the math).
3. Brief per item: concept, placement, colors, typography, print method.
4. Rights check: lyrics/artwork ownership, trademarks.
5. Call create_document (type "plan"). Suggest Export → Canva; offer set-up-merch-drop-shipping next.`,
  },
  {
    slug: "set-up-merch-drop-shipping",
    icon: "truck",
    desk: "business",
    tagline: "Print-on-demand merch with zero inventory risk.",
    minutes: 20,
    deliverables: ["Print-on-demand platform comparison criteria", "Store setup steps", "Pricing and margin calculator", "Launch checklist"],
    inputs: ["Your designs (or design briefs)", "Where you want to sell (your site, Shopify, Bandcamp)", "Target price points"],
    steps: ["Choose a POD approach", "Connect it to your store", "Price for margin", "Launch the drop"],
    guardrails: ["Shows margin math before you set prices"],
    tools: ["create_document"],
    starter: "Set up print-on-demand merch for me. Ask me where I want to sell and my target prices first.",
    playbook: `Goal: a POD store ready to launch.
1. Ask storefront, designs, price targets, regions.
2. Compare POD options on criteria (product catalog, print quality, base cost, shipping regions, store integrations) — tell them to verify current pricing.
3. Setup steps: create account, upload designs/mockups, connect storefront, shipping and tax settings, test order.
4. Margin table: base cost, shipping, platform fees, retail, profit.
5. Launch checklist + announcement posts. Call create_document (type "checklist").`,
  },
  /* ------------------------------ Outreach ---------------------------- */
  {
    slug: "add-music-to-collaborative-playlist",
    icon: "playlist",
    desk: "booking",
    tagline: "Real playlist curators, honest pitches, no pay-for-play.",
    minutes: 15,
    deliverables: ["Target list of curators from the live directory", "Pitch messages per curator type", "Follow-up and tracking sheet"],
    inputs: ["The track, genre, and mood", "Release date and links", "Comparable artists"],
    steps: ["Search the directory for fitting curators", "Qualify each target", "Write the pitches", "Track responses"],
    guardrails: ["Only real curators from the directory", "Steers you away from pay-for-play and bot playlists"],
    tools: ["search_directory", "create_document"],
    starter: "Help me pitch my song to playlists. Ask me the genre, mood, and release date, then search the directory for curators.",
    playbook: `Goal: a qualified curator list and pitches.
1. Ask genre, mood, comparables, release date, link.
2. search_directory for playlist curators in the genre; name only returned results.
3. Qualify: fit, activity, submission method. Warn against paid placements/bot playlists (DSP terms risk).
4. Short personalized pitch templates + follow-up cadence + tracking table.
5. Call create_document (type "target_list").`,
  },
  /* -------------------------------- Meta ------------------------------- */
  {
    slug: "build-an-agent",
    icon: "robot",
    desk: "main",
    tagline: "Spin up your own sub-agent for a project — with its own skills and memory.",
    minutes: 10,
    deliverables: ["Agent spec: mission, skills, guardrails", "A new team (sub-agent) in your workspace", "Starter prompts for the new agent"],
    inputs: ["The project (tour, album, brand deal, label)", "What success looks like", "Which skills it should lean on"],
    steps: ["Define the mission", "Choose its skill set", "Create the team", "Hand off starter prompts"],
    guardrails: ["Sub-agents only use skills your account has unlocked"],
    tools: ["create_sub_agent", "create_document"],
    starter: "Build me a sub-agent for a specific project. Ask me what the project is and what success looks like first.",
    playbook: `Goal: a working project sub-agent (team).
1. Ask the project, deadline, success criteria, and which areas it covers.
2. Pick the base team style that fits (main, business, press, release, booking, content) and the skills it should use.
3. Write a 1–2 sentence mission (it becomes the team tagline and guides the agent).
4. Call create_sub_agent with name, mission, base_kind.
5. Give 3 starter prompts for the new desk. Optionally create_document with the agent spec (type "plan").`,
  },
  {
    slug: "build-a-skill",
    icon: "puzzle",
    desk: "main",
    tagline: "Turn your workflow into a skill you can reuse, share, or sell.",
    minutes: 20,
    deliverables: ["A complete SKILL.md (name, description, playbook)", "Inputs, steps, and guardrails", "Packaging notes for Claude and other AI harnesses"],
    inputs: ["The workflow you repeat (step by step)", "What a great result looks like", "Mistakes to avoid"],
    steps: ["Interview you on the workflow", "Structure it into a playbook", "Add guardrails", "Deliver a SKILL.md"],
    guardrails: ["Keeps your private data out of the published skill"],
    tools: ["create_document"],
    starter: "Help me turn one of my workflows into a reusable AI skill. Ask me what the workflow is and what a great result looks like first.",
    playbook: `Goal: a portable SKILL.md.
1. Ask the workflow step by step, inputs, output, quality bar, and failure modes.
2. Write a SKILL.md: YAML frontmatter (name: lowercase-hyphenated, description: when to use it in one sentence), then Goal, Ask first, Steps, Deliverable, Never.
3. Strip personal data/secrets.
4. Explain packaging: a folder with SKILL.md works in Claude Code (skills/<name>/SKILL.md) and similar harnesses.
5. Call create_document with the SKILL.md (type "doc").`,
  },
];

export const SKILL_PACKAGES: Record<string, SkillPackage> = Object.fromEntries(
  [...PACKAGES, ...EXTENDED_PACKAGES].map((p) => [p.slug, p]),
);

export interface Skill extends SkillPackage {
  name: string;
  category: string;
  blurb: string;
  price: string;
  amountCents: number;
}

function toSkill(p: Product, pkg: SkillPackage): Skill {
  return { ...pkg, name: p.name, category: p.group, blurb: p.blurb, price: formatPriceCents(p.amountCents), amountCents: p.amountCents };
}

/** All shop skills, in catalog order. Only products with a package appear. */
export function getSkills(): Skill[] {
  return PRODUCTS.filter((p) => p.billingModel === "one-time" && SKILL_PACKAGES[p.slug]).map((p) =>
    toSkill(p, SKILL_PACKAGES[p.slug]),
  );
}

export function getSkill(slug: string): Skill | undefined {
  // Agent-library aliases (e.g. "epk-build") load the shop skill they duplicate.
  slug = SKILL_ALIASES[slug] ?? slug;
  const p = PRODUCTS.find((x) => x.slug === slug);
  const pkg = SKILL_PACKAGES[slug];
  return p && pkg ? toSkill(p, pkg) : undefined;
}

export function getSkillCategories(): string[] {
  return Array.from(new Set(getSkills().map((s) => s.category)));
}

/** Skills a desk (sub-agent) specializes in. */
export function skillsForDesk(kind: string): Skill[] {
  return getSkills().filter((s) => s.desk === kind);
}

/** The strict YAML frontmatter + ROSTR runtime SKILL.md shipped in downloadable packages. */
export function skillMarkdown(s: Skill): string {
  const yamlList = (xs: string[]) => xs.map((x) => `  - "${x.replace(/"/g, '\\"')}"`).join("\n");
  const bullet = (xs: string[]) => xs.map((x) => `- ${x}`).join("\n");
  return `---
name: "${s.slug}"
version: "2.0.0"
title: "${s.name}"
description: "${s.tagline.replace(/"/g, '\\"')}"
desk: "${s.desk}"
category: "${s.category}"
author: "Artispreneur / ROSTR Runtime"
license: "Personal & Commercial Use License for Artists"
execution_mode: "autonomous_with_review"
inputs:
${yamlList(s.inputs)}
deliverables:
${yamlList(s.deliverables)}
tools:
${yamlList(s.tools)}
guardrails:
${yamlList(s.guardrails)}
compatibility:
  - "Artispreneur Artie Orchestrator"
  - "ROSTR Runtime v2"
  - "Claude Code & Claude Desktop (.claude/skills)"
  - "Cursor & Windsurf (.agents/skills)"
  - "OpenAI Agents & LangChain"
---

# ${s.name}

${s.blurb}

## System Overview
- **Desk Specialization:** \`${s.desk}\`
- **Typical Runtime:** ~${s.minutes} minutes
- **Execution Engine:** ROSTR Runtime / Artie Multi-Agent Ecosystem

## Verified Deliverables
${bullet(s.deliverables)}

## Required Inputs
${bullet(s.inputs)}

## Autonomous Playbook
${s.playbook}

## Quality Guardrails & Security
${bullet(s.guardrails)}
- Never invent facts about the artist (names, credits, numbers, links).
- Never collect, store, or output SSNs, EINs, or sensitive banking credentials in prompts.
- All split sheets, contracts, and filings require verified artist approval.

---
*Artispreneur Skill Specification · https://artispreneur.com/services/${s.slug} · Art Means Business.*
`;
}

