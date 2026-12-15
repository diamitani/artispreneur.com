/**
 * Skills promoted from the agent library (agents/skills/*) into the Artist
 * Shop on 2026-10-02, so every skill the agents know is also a marketplace
 * skill an artist can run. Same contract as lib/skills/catalog.ts; products
 * live in lib/products.ts. Client-safe.
 */
import type { SkillPackage } from "./catalog";

const NOT_LEGAL = "General information, not legal advice — review anything binding with a lawyer.";
const NOT_TAX = "General information, not tax advice — confirm with a CPA or tax professional.";
const NO_INVENT = "Never invent facts, numbers, contacts, or credits — ask, or leave it out.";

export const EXTENDED_PACKAGES: SkillPackage[] = [
  /* ------------------------------ Career ------------------------------ */
  {
    slug: "artist-profile",
    icon: "id",
    desk: "main",
    tagline: "Your artist record, set up once — every agent and tool reads from it.",
    minutes: 10,
    deliverables: ["Complete artist profile (identity, genre, stage, city, links)", "Career-stage assessment with reasons", "List of missing facts to add later"],
    inputs: ["Stage name (and legal name if different)", "Genres, city, and how long you've been releasing", "Your streaming and social links"],
    steps: ["Check what's already on file", "Ask only for what's missing", "Classify your career stage", "Save the profile"],
    guardrails: [NO_INVENT, "Date of birth and phone stay private unless you say otherwise"],
    tools: ["create_document"],
    starter: "Set up my artist profile so every agent knows who I am. Ask only for what you don't already have.",
    playbook: `Goal: an accurate profile draft, not a complete invented record.
1. Use supplied facts only. A separate fictional/client case must not inherit account profile, earlier unrelated conversations, catalog or memory. For an actual account profile request, review existing owned sources without overwriting unknowns or resolving conflicts by guessing.
2. Missing release/show/audience/income data means unknown, never zero, no public releases or pre-release/new status. Do not assign Instrumentalist/Producer/Composer roles from instrumental project alone. Stage assessment remains unknown unless supplied evidence supports it.
3. Preserve the requested private goal and weekly capacity; a private demo is not an upcoming public release. Relative dates use the artist's local request date, not server UTC. Do not add genre, branding, achievements, collaborators or links.
4. Missing facts to ask later are optional enrichment, not legal-identity or platform prerequisites. No account profile, memory or roadmap change for a draft-only request, and no permission grant can be inferred from a profile field.
5. Call create_document (type "doc", skill "artist-profile") titled "Artist profile — <name>" with confirmed facts, unknowns and any explicitly requested assessment. Do not claim a mutation or no mutations solely from generated prose.`,
  },
  {
    slug: "artist-goals",
    icon: "chart",
    desk: "main",
    tagline: "Turn \"I want to blow up\" into 1–3 dated goals you can actually hit.",
    minutes: 10,
    deliverables: ["1–3 measurable goals with a target number and a date", "Parked goals list", "The first concrete step toward the top goal"],
    inputs: ["What you want to happen (in your own words)", "Your timeframe", "Where you are today (numbers you know)"],
    steps: ["Reflect the ambition in concrete terms", "Pick 1–3 goals", "Give each a number and a date", "Name the first step"],
    guardrails: [NO_INVENT, "Goals use the artist's own baseline numbers, never assumed ones"],
    tools: ["create_document"],
    starter: "Help me set real goals for my music career. I'll tell you what I want — turn it into something I can measure.",
    playbook: `Goal: 1–3 goals that are definite, measurable and dated (One Must Act: name the 100 first).
1. Ask what they want in their own words, their timeframe, and where they are today (streams, list size, shows, income — only what they know).
2. Translate vague ambitions into concrete outcomes: "more fans" → mailing list size, monthly listeners, ticket sales; ask which matters most.
3. Keep at most 3 active goals, supporting the artist's actual requested outcome. Two unfinished tracks do not mean both must be completed for one private demo. Proposed targets are unapproved; preserve scope and ask which track rather than adding mastering, commercial-release specs or ownership requirements.
4. For each goal: target, relative deadline or correctly calculated local date, measurement and optional fallback. Do not anchor local deadlines to the server UTC day when timezone is unknown. A private demo need not be mastered or a particular file format. Leave resources unknown and do not assume project files, plugins, backups or monitoring exist.
5. Name a first step with an explicit estimate. Include supporting tasks and buffer in the same weekly time budget before claiming feasibility. Suggested checklist and decision-log targets must be labeled optional, not new obligations. Park only goals the artist actually mentioned; missing audience data is not proof no audience exists.
6. Call create_document (type "plan", skill "artist-goals") titled "Goals — <name>". Draft only unless profile/roadmap changes are separately approved.`,
  },
  {
    slug: "weekly-win-plan",
    icon: "calendar",
    desk: "main",
    tagline: "Your top 3 moves this week, ranked by what actually moves the needle.",
    minutes: 5,
    deliverables: ["Top 1–3 actions for the week, ranked", "Who (which team) handles each", "What's overdue or blocked and how to unblock it"],
    inputs: ["Your current goals (or set them first)", "Open projects and deadlines", "Hours you have this week"],
    steps: ["Review goals and open work", "Find what's overdue or blocked", "Rank by impact vs effort", "Hand off the top action"],
    guardrails: ["Never more than 3 actions — fewer, better actions"],
    tools: ["create_document"],
    starter: "What should I focus on this week? Look at my goals and open projects and give me my top 3 moves.",
    playbook: `Goal: a short, ranked weekly plan that ends with action.
1. Use supplied goals and constraints. For a separate fictional case never pull the real artist's account goals, deadlines, collaborators or resources. Missing collaborators means unknown, not none.
2. Use supplied hours or ask once. Respect the requested horizon: next7days is a rolling7-day span anchored to the request date, not next Monday. For tomorrow, use the next calendar day in the artist's explicit timezone, never the server UTC day. If the current date/timezone is unavailable, use relative Day1–Day7labels rather than invent calendar dates. State the anchor convention if using exact dates.
3. Mark only source-supported overdue/blocked states; propose needed dependencies without claiming the artist owns a DAW, plugins, backup drive, reference files or installed apps. Label suggested folder paths and export settings as proposals, never actual saved files. Do not prescribe universal fader resets, high-pass cutoffs or EQ/compressor settings without source/audio evidence; use listening-based checks instead.
4. Rank at most3core actions by impact and effort. Add duration estimates and buffer so their sum fits available minutes; optional stretch is outside that budget. Session breakdown must agree with action durations and not reuse buffer for stretch. A daily cap remains a cap in fallback plans: never combine into a longer session without approval. After missed days, reallocate or drop enough work to fit the actual remaining sessions, preserving the minimum done outcome.
5. For each action: measurable done criterion, duration, dependencies, and only a real available team/skill or artist-manual work. Do not invent a Songwriting Partner tool or claim a mix/spec was verified without audio.
6. Offer action#1, do not start a booking or send. Call create_document (type "plan", skill "weekly-win-plan") titled by the actual requested horizon.`,
  },
  /* ------------------------------ Studio ------------------------------ */
  {
    slug: "brand-positioning",
    icon: "shapes",
    desk: "content",
    tagline: "The one true thing about you that no other artist in your genre can say.",
    minutes: 20,
    deliverables: ["One-paragraph positioning statement", "3 tagline options", "Voice guide: 3 adjectives + 1 sentence on tone", "Story structure: origin → tension → proof → mission"],
    inputs: ["Your genre and influences", "Your story — where you're from and what shaped you", "Who you make music for"],
    steps: ["Find your authentic angle", "Write the positioning statement", "Draft taglines", "Define your voice"],
    guardrails: [NO_INVENT, "No generic claims a thousand artists could make"],
    tools: ["create_document"],
    starter: "Help me figure out my brand positioning — what makes me different. Ask me about my story first.",
    playbook: `Goal: positioning every other skill (EPK, bio, content, PR) can inherit.
1. Interview briefly: genre, influences, origin, a defining moment, who the music is for, what fans say about it.
2. Use a specific true angle only when supplied. Sparse facts can support provisional creative positioning, not invented uniqueness, origin, credentials or fan behavior. Missing research means research not supplied, not proof no research exists.
3. Follow requested count/format for alternative positioning statements. Audience/use-case ideas are unvalidated hypotheses, never demographic facts or claims of proven resonance.
4. Tagline and messaging examples must use only supplied titles, recording details, dates, releases and links. Never invent a track name, one-take/no-edit story, recording hour, origin, link-in-bio or new release inside an example. Use [TRACK TITLE TO CONFIRM] placeholders or timeless factual copy.
5. Voice: proposed adjectives and examples of style, not fabricated biography. Story structure origin/tension/proof/mission can remain [NOT SUPPLIED]. Do not add false accuracy assurances to the footer.
6. Validation experiment must respect the requested audience/effects boundary. For no external posting/surveys, propose private copy comparison or review using already-owned material, not DSP uploads, recruitment or account changes. Do not invent success benchmarks or require500organicstreams; define measurements and how the artist could compare results without promising validity.
7. Call create_document (type "doc", skill "brand-positioning") titled "Brand positioning — <name>".`,
  },
  /* ------------------------------ Outreach ---------------------------- */
  {
    slug: "pr-campaign",
    icon: "megaphone",
    desk: "press",
    tagline: "A 5-email press sequence built around one real, newsworthy hook.",
    minutes: 25,
    deliverables: ["The hook: what's newsworthy right now", "5-stage email sequence: intro, follow-up, check-in, update, referral/close", "Dated campaign timeline (12 weeks)"],
    inputs: ["The release or milestone", "Target outlet types (blogs, magazines, podcasts, radio)", "Your EPK or links"],
    steps: ["Confirm the hook", "Write the intro email", "Write the follow-ups", "Date the campaign"],
    guardrails: [NO_INVENT, "Drafts only — nothing is sent without your review", "No claims of press coverage you don't have"],
    tools: ["create_document", "search_directory"],
    starter: "Build me a press campaign for my release. Ask me what's newsworthy first.",
    playbook: `Goal: a press campaign with a real hook and a sequence that respects editors' time.
1. Ask what's happening (release, milestone, story) and confirm what is genuinely newsworthy. Push back gently if the hook is weak and suggest a stronger angle from their facts.
2. Intro email (Week 1): genre, artist type, hometown, one verifiable highlight, sound in one line, why this outlet, link (EPK or track). Under 150 words, subject line options.
3. Follow-up (Week 2), check-in (Week 5), update with new news (Week 8), referral ask / polite close (Week 10–12). Each reuses the hook with a fresh reason to reply.
4. Dated timeline from the start date.
5. Offer to find matching outlets with search_directory (by genre and outlet type) — never guess contacts.
6. Call create_document (type "pitch") titled "PR campaign — <release>".`,
  },
  {
    slug: "media-outreach",
    icon: "newspaper",
    desk: "outreach",
    tagline: "Personal pitch emails for every journalist and blog on your list.",
    minutes: 20,
    deliverables: ["One personalized draft per contact", "Tracking sheet: contact, outlet, stage, date sent, next follow-up", "Follow-up schedule"],
    inputs: ["Your PR hook or campaign (or run PR Campaign first)", "Your target list — or let the agent build one from the directory", "Your EPK link"],
    steps: ["Load the hook and list", "Personalize each draft", "Review together", "Track and follow up"],
    guardrails: ["Nothing sends without your approval: each email waits for your OK", NO_INVENT],
    tools: ["create_document", "search_directory", "manage_contacts", "find_app_actions", "run_app_action"],
    starter: "Write personalized pitch emails for my press list. Use my PR hook and help me find outlets if I don't have a list.",
    playbook: `Goal: the requested press draft or authorized outreach workflow.
1. Preserve supplied artist facts, working-title and release status. Unknown press history, assets, dates, links or audience remain unknown, never debut/no assets. No account facts for a separate case. Do not promise to share full tracks, photos, artwork or other material unless availability and permission are confirmed.
2. A generic template request needs no recipient, directory research, contact record or connected-app access. Use clear placeholders only for necessary choices; optional fields stay optional. Do not invent a city, sonic details, biography, coverage reference or mandatory EPK/fact-count/bio-length prerequisite.
3. Personalization requires an actual verified recipient/outlet and source-grounded reason for fit. Placeholder examples are not artist facts. Keep proposed future offers and follow-up schedules optional rather than commitments or completed actions.
4. Draft-only work calls create_document (type "pitch", skill "media-outreach") and stops. Do not search, read apps, mutate CRM, queue sends or offer an account connection unless the artist's requested scope needs it. Existing connections never authorize outreach.
5. Actual outreach requires approval of recipient, sending identity and exact words; verify duplicate-pitch state only within authorized research. Any supported app send is separately reviewed, never reported as sent from a queued action.`,
  },
  {
    slug: "playlist-outreach",
    icon: "playlist",
    desk: "outreach",
    tagline: "Short, curator-friendly pitches matched to playlists in your genre.",
    minutes: 15,
    deliverables: ["Curator pitch template (link + 2 lines)", "Matched curator/playlist list from the directory", "Spotify editorial pitch draft (if pre-release)", "Tracking sheet"],
    inputs: ["Track link (or release date if pre-release)", "Genre and mood tags", "Comparable artists"],
    steps: ["Write the curator pitch", "Match playlists by genre", "Draft the editorial pitch", "Track responses"],
    guardrails: ["Never pay for placements — pay-for-play violates platform rules", NO_INVENT],
    tools: ["create_document", "search_directory", "manage_contacts", "find_app_actions", "run_app_action"],
    starter: "Help me pitch my song to playlist curators. I'll give you the link and genre.",
    playbook: `Goal: requested curator draft or authorized, verified outreach.
1. Preserve artist, unreleased status and working-title qualifiers. Unknown links, comparables, sound details, target playlist and assets remain unknown. Draft templates must include requested unknowns notes, not only bracketed copy.
2. An independent-curator template is not an editorial pitch. Use only supplied facts, with clear placeholders for missing sound/mood/links. Fit is a hypothesis to verify, never a claim based on a placeholder name. Do not invent debut status, availability or promises to share assets.
3. Do not introduce universal release gates, current editorial deadlines, pay-for-placement rules or feature eligibility without applicable current sources. No fixed number of comparables or live track is a universal prerequisite for drafting or preliminary research.
4. Generic draft-only/no-research work calls create_document (type "pitch", skill "playlist-outreach") and stops. No directory, CRM, connected-app reads, send queue, sends or follow-up commitments unless requested. Existing app access is not outreach approval.
5. Actual researched outreach requires verified recipient/playlist fit, source-backed route, and artist approval of recipients, sending identity and exact words. Keep proposed actions, queued actions and actual sends distinct.`,
  },
  {
    slug: "booking-outreach",
    icon: "microphone",
    desk: "outreach",
    tagline: "Venue and promoter outreach for the cities and dates you want.",
    minutes: 20,
    deliverables: ["Booking inquiry email template", "Matched venue/promoter list for your market", "Follow-up sequence", "Show tracker: venue, date, status, offer"],
    inputs: ["Target city/region and date range", "Draw you can honestly expect (or past show numbers)", "Your EPK link"],
    steps: ["Set the market and dates", "Write the inquiry", "Match venues", "Track to confirmed shows"],
    guardrails: ["Never overstate draw — bookers check", NO_INVENT],
    tools: ["create_document", "search_directory", "manage_contacts", "find_app_actions", "run_app_action"],
    starter: "Help me book shows. I'll tell you the city and dates I want.",
    playbook: `Goal: truthful booking drafts within the requested scope.
1. Preserve supplied city, proposed window, set length and slot type as possibilities, not dates or availability commitments. Missing draw/history, gear, tech needs, fee, travel budget, assets and links remain unknown. No account facts for a separate case.
2. Never infer first show, minimal tech needs, reliable draw, flexible availability, self-funded travel or ability to share live video/EPK from missing data. Placeholders must cover the entire uncertain assertion, not only a detail after a false promise. Do not invent buy-on/fee offers or artist experience.
3. A generic draft needs no selected venue or research. Save a concise editable inquiry plus requested unknowns, with optional fields optional. An EPK is not a universal prerequisite to drafting or researching. If stating word count, actually count rather than guessing.
4. No unrequested follow-up sequence or7/14day commitment. Draft-only work calls create_document (type "pitch", skill "booking-outreach") and stops; no directory search, CRM, connected apps, sends, bookings, holds or spending.
5. Actual outreach needs verified recipient/venue fit and artist approval of recipients, sending identity, exact words and any commitment. Queued sends are not sent. A proposed date inquiry never establishes artist availability or a confirmed show.`,
  },
  {
    slug: "directory-search",
    icon: "handshake",
    desk: "booking",
    tagline: "Find the right blogs, playlists, radio, podcasts, press and venues for your genre.",
    minutes: 5,
    deliverables: ["Up to 15 matched contacts, ranked by fit", "Outreach-ready table (name, contact, channel, genres)", "Suggested next tool to pitch them"],
    inputs: ["Channel: blog, playlist, radio, podcast, press or venue", "Your genres", "Market/city (for venues)"],
    steps: ["Pick the channel", "Match by genre and market", "Rank by fit", "Hand off to a pitch tool"],
    guardrails: ["Results come only from the Artispreneur directory — never made up", "Returns a focused list, not the whole directory"],
    tools: ["search_directory", "create_document"],
    starter: "Find me industry contacts that fit my music. Ask me which kind — blogs, playlists, radio, podcasts, press, or venues.",
    playbook: `Goal: a short, high-fit contact list ready for outreach.
1. Ask the channel (blog, playlist, radio, podcast, press, venue), genres, and market (venues).
2. Call search_directory filtered by channel + genre (+ market), limit 15.
3. Rank by genre match; drop poor fits. Never invent a contact or fill gaps from memory.
4. Present an outreach-ready table: name, outlet, contact method, channel, genres, notes.
5. Suggest the matching pitch skill (PR Campaign, Playlist Outreach, Booking Outreach) and offer to start it.
6. Call create_document (type "doc") with the list.`,
  },
  /* --------------------------- Release & DSP -------------------------- */
  {
    slug: "distribution-readiness",
    icon: "upload",
    desk: "release",
    tagline: "Everything checked before you upload — and the right distributor for you.",
    minutes: 15,
    deliverables: ["Upload readiness checklist (masters, artwork, metadata, rights)", "Distributor comparison for your situation", "Blockers list with fixes"],
    inputs: ["Release type and date", "What's finished (masters, artwork, credits)", "Do you own all rights (samples, beats, features)?"],
    steps: ["Confirm rights", "Check assets", "Check metadata", "Pick a distributor"],
    guardrails: ["Unclear ownership (samples, leased beats) is flagged before upload", NOT_LEGAL],
    tools: ["create_document"],
    starter: "Am I ready to upload my release? Check everything and help me pick a distributor.",
    playbook: `Goal: no rejected uploads, no rights surprises.
1. Separate supplied artist claims, unknowns and verified requirements. Ownership claims are unverified; instrumental does not establish no featured artists or leased beats. No samples does not prove all other clearances. Unknown identifiers/credits are not absent identifiers/credits.
2. Final audio and artwork readiness are artist-reported until inspected. Exact audio/artwork specs, lead times and deadlines depend on the selected distributor and stores; verify current official requirements before presenting a gate. If no distributor is selected, list questions to check, not universal3000px/WAV/2–4week rules or calculated delivery deadlines.
3. Metadata checklist: title, artist names, contributors, rights, identifiers, explicit flag, language, release date and territories. Keep values unknown unless supplied; instrumental is not automatic explicit=false. Confirm who assigns ISRC/UPC before instructing purchases or acquisition.
4. Separate delivery blockers from optional promotion and royalty administration. PRO/MLC/SoundExchange memberships, pre-save/editorial pitches and a solo signed dual-pool split sheet are not universal upload prerequisites. Do not require them without a selected service's verified rule.
5. Compare distributors only if requested, with current official prices/terms or mark research pending. Draft checklist can say not ready based on confirmed unfinished assets without inventing gates. Call create_document (type "checklist", skill "distribution-readiness"). No signup, upload, fee or release guarantee.`,
  },
  /* -------------------------- Publishing & PRO ------------------------ */
  {
    slug: "royalty-readiness",
    icon: "coins",
    desk: "business",
    tagline: "Make sure every royalty stream you're owed has somewhere to land.",
    minutes: 15,
    deliverables: ["Royalty map: performance, mechanical, neighboring, master — who collects each", "Your registration status for each", "Ordered to-do list (what to register first)"],
    inputs: ["Are you registered with a PRO (ASCAP, BMI, SESAC)?", "SoundExchange, publishing admin, distributor status", "Upcoming or past releases"],
    steps: ["Explain the royalty types", "Check each registration", "Order the gaps", "Hand off to registration tools"],
    guardrails: [NOT_LEGAL, "Registration is done by the artist on official sites"],
    tools: ["create_document"],
    starter: "Am I set up to collect all my royalties? Check what I'm missing.",
    playbook: `Goal: a source-grounded readiness map, never a promise all royalties are owed or collectible.
1. Establish jurisdiction, actual uses and artist roles before applying collector rules. Do not assume US. If unavailable, list jurisdiction questions and conditional research topics, not a universal registration sequence or eligibility finding.
2. Keep reported ownership separate from verified rights. No registration confirmation supplied means UNKNOWN, never no membership/account/registration. No identifier supplied means identifier unknown, not none assigned. Preserve this in the final summary too.
3. PRO, mechanical, neighboring/digital-performance and master/distribution streams vary by territory, use, contracts and role. Verify current official sources before claims about collection scope, retroactive windows, accrual, registration prerequisites, fees or who can claim. Do not rank by money at stake without actual statements or usage evidence.
4. Suggest the next missing fact to verify per stream and matching readiness/registration skill. Separate optional royalty administration from distributor upload gates. Existing released music is not evidence the artist needs a new distributor. Do not infer unpaid balances, guarantees or eligibility from ownership alone.
5. Call create_document (type "checklist", skill "royalty-readiness"). Draft questions and conditional actions only, no accounts, filings, claims or sends.`,
  },
  /* ------------------------------ Finance ----------------------------- */
  {
    slug: "budget-planning",
    icon: "calculator",
    desk: "business",
    tagline: "A plain-language budget and runway for your release, tour, or year.",
    minutes: 15,
    deliverables: ["Budget by category (recording, marketing, travel, gear, fees)", "Runway: months of funds at your current spend", "Answer to your spend question (\"can I afford X?\")", "One recommended money move"],
    inputs: ["The project or period", "Money in (income) and money out (expenses) — rough is fine", "The decision you're facing"],
    steps: ["Gather the numbers", "Categorize", "Calculate runway", "Answer the question"],
    guardrails: [NOT_TAX, "Uses only the numbers you give — no guessing your finances"],
    tools: ["create_document"],
    starter: "Help me budget for my release (or tour). I'll give you rough numbers.",
    playbook: `Goal: a budget a non-accountant can use to decide.
1. Use the supplied project/period, available cash, expected income, and planned expenses. A budget ceiling is not proof of available cash. Separate confirmed numbers, estimates, and unknowns. No projected income supplied means unknown, not a factual $0; a zero-income scenario must be explicitly labeled as an assumption.
2. Categorize recording/mixing/mastering, artwork/video, marketing/ads, PR, distribution, travel, gear, and other. Do not add fees, vendor quotes, taxes, or income not supplied.
3. Compute allocation totals, percentages and budget variance. Runway = confirmed available funds ÷ confirmed average monthly spend only when both are supplied and the period is recurring; otherwise mark N/A or unknown.
4. Answer only what the numbers establish. Allocations fitting a ceiling does NOT prove affordability or recoupment. Never say the artist can afford it without available cash and obligations. If asked for a budget only, do not invent an affordability question.
5. A cashflow checklist is a proposed plan, not a ledger: leave paid/spent status and due dates unconfirmed unless supplied. Keep every scenario tense explicit, including the final reply: planned unpaid costs are not money already spent. Label any suggested timing, reserve period or allocation change as optional and unapproved. Do not assume zero spent, pending invoices or actual payments. Recommend caution, never spending for its own sake. Defer tax questions to a professional.
6. Call create_document (type "budget", skill "budget-planning") with the numbers and a clearly marked assumptions/unknowns section. No money, bookings or settings are changed.`,
  },
  /* ----------------------------- Contracts ---------------------------- */
  {
    slug: "contract-intake",
    icon: "pen",
    desk: "business",
    tagline: "Understand any music contract in plain English before you sign.",
    minutes: 15,
    deliverables: ["Contract type and parties", "Plain-English summary of the key terms (term, rights, money, exclusivity, exit)", "Red-flag list vs. typical industry terms", "Questions to ask the other side"],
    inputs: ["The contract text (paste it) or a summary", "What kind of deal it is", "What matters most to you"],
    steps: ["Classify the deal", "Explain each key term", "Flag red flags", "List questions for a lawyer"],
    guardrails: [NOT_LEGAL, "Always recommends a lawyer before signing", "Never signs or sends anything for you"],
    tools: ["create_document"],
    starter: "I got a contract — help me understand it. I'll paste it in.",
    playbook: `Goal: the artist understands what they're signing and what to ask.
1. Ask them to paste the contract (or describe it) and what they care about most.
2. Classify only from supplied clauses: management, booking, recording/label, producer, publishing, license, split sheet or uncertain. An audio-only podcast is not automatically audiovisual sync. Parties and jurisdiction stay unknown if not supplied for this case, even if account profile has a city.
3. Use a source-bound table with supplied clause, plain-English meaning, and uncertainty. A flat fee is not proof of no royalties, advance or recoupment. Absent terms remain NOT PROVIDED, never negative promises. Preserve ambiguous signature/start-date, invoice triggers and permitted use wording without adding exclusions or legal effects. Ask whether expired-license episodes must be removed instead of deciding automatically.
4. Separate explicit concerns from missing clauses. Explain why missing termination, renewal, rights, remedies or governing-law language merits a lawyer's question, not what the law defaults to. Do not assert industry-standard ranges, cure periods, legal outcomes, liability or enforceability without a current source and relevant jurisdiction; omit unverified comparisons. A disclaimer does not authorize invented legal facts.
5. Questions to ask a lawyer, not commitments to negotiate, send or accept. Keep source omissions explicit and the fictional case isolated from the real user's account facts.
6. Close with: have a qualified entertainment lawyer review before any real use. Call create_document (type "doc", skill "contract-intake").`,
  },
  {
    slug: "music-contract-agent",
    icon: "handshake",
    desk: "business",
    tagline: "One agent for every music contract: draft a deal from your terms, review and negotiate one you were sent, or explain any clause.",
    minutes: 20,
    deliverables: ["Draft mode: a complete agreement from the closest of 30 music-business templates, with a deal summary, [TO CONFIRM] open items and negotiation notes", "Review mode: a deal snapshot and Green / Yellow / Red flags, each quoting the clause, with counter-language you can send", "Explain mode: any clause in plain English, what it means for you, and whether to negotiate it", "The attorney-review notice on everything, flagged where the rights or money are high-risk"],
    inputs: ["What you need: draft a deal, review one you were sent, or explain a clause", "The deal terms, or the contract text (paste or attach it)", "Which side you are on and what matters most to you"],
    steps: ["Pick the mode from your request", "Ask only for what is missing", "Run the matching sub-agents", "Deliver the draft, review or explanation"],
    guardrails: [NOT_LEGAL, "Uses only the facts you give; gaps stay [TO CONFIRM]", "Never signs, sends or files anything for you"],
    tools: ["create_document"],
    starter: "I need help with a music contract. Here's what I've got:",
    playbook: `Goal: one Contract Agent for every music-business agreement. It drafts, reviews and negotiates, or explains, using only the artist's facts.

ROUTE (do not ask the artist which mode; read the request):
- DRAFT: they agreed a deal and need it written down, or pasted informal terms (texts, email, deal memo).
- REVIEW & NEGOTIATE: they were sent a contract and want to know what to push back on, or asked for a redline.
- EXPLAIN: they asked what a word, sentence or clause means.
If it is a split sheet, use the split math rules below; if it is purely a sync or license pitch brief, the license-music skill fits better: say so.

SUB-AGENTS (checklists you run in order, not separate calls):
1. intake-classifier: identify the agreement type and the parties. Library types: management, booking agent, artist booking, DJ booking, venue performance, venue rental, studio time, artist/label recording, production, producer/composer, producer royalties, talent/producer, songwriter collaboration, split sheet (x2), copyright license, sync/master use license, exclusive and non-exclusive beat license, brand sponsorship, influencer/content creator, talent likeness release, videographer/photographer release, work-for-hire, independent contractor, NDA/non-circumvention, distribution, merchandise license, joint-venture publishing, LLC operating agreement. Note which rights it touches: publishing, masters, name/likeness, money and recoupment, exclusivity, term and options, approvals, liability, governing law.
2. Ask only for what is missing, in ONE message, and never re-ask what the profile or chat already shows. DRAFT needs: legal names and which side the artist is on, the work or services, money (fee, royalty, advance, deposit, due dates), rights granted, term and territory, exclusivity, termination, governing state. REVIEW and EXPLAIN need only the text. Never ask for SSNs, bank or card numbers.
3. agreement-generator (DRAFT): draft from the closest template: title and effective date, parties, scope, deliverables, payment and accounting, ownership, credits, license scope, approvals, term and termination, warranties, indemnity where it fits, notices, governing law, boilerplate, signature blocks, exhibits. Do not pad a one-page release. Artist-protective defaults unless the artist chooses otherwise (say so in Open Items): keep masters and compositions; no perpetual or worldwide grants beyond need; narrow exclusivity; written approval for recoupable expenses; no cross-collateralization; net receipts defined; audit rights; payment tied to dates or milestones; credits; an exit for breach or nonpayment; no assignment without consent. If the artist is the label, brand, venue or hiring party, say so and draft fairly for their side. No matching template: say so plainly and label the draft as built from the artist-protective framework. After the contract: deal summary, assumptions and open items, plain-English walkthrough, negotiation notes.
4. red-flag-auditor (REVIEW): Deal Snapshot from the supplied text only (parties, project, money, rights, term, exclusivity, termination, governing law; anything absent is NOT PROVIDED). Flag each material term Green (reasonable), Yellow (negotiate, clarify or limit) or Red (high-risk; attorney before signing), quoting the clause. For every Yellow and Red: why it matters and concise artist-protective counter-language. Then what the artist keeps, gives up, owes and how they exit, and Before You Sign questions.
5. clause-explainer (EXPLAIN, and inside DRAFT and REVIEW): What it says (short quote) / In plain English (12-year-old reading level; define legal terms in the same sentence) / What it means for you / Example (clearly hypothetical, no invented names or numbers) / Who it favors / Should you negotiate it (Yes, No or Depends, with reason). Offer a fairer rewrite when useful.
6. split-calculator (split sheets and royalty splits): percentages come only from the artist; each pool (publishing, master) must total exactly 100.00%; show the math; if it does not total, stop and ask.
7. legal-safety-gate (always last): every name, number, date and percentage re-derives from the artist's facts; unknowns are [TO CONFIRM], never a guessed amount or "industry standard" rate; no claim that a clause is illegal, unenforceable or standard; the attorney-review notice is present and specifically flagged for ownership transfer, perpetual or worldwide grants, recording, publishing, management, distribution or 360 deals, recoupment or advances, minors, non-competes, large sums, joint ventures and LLCs. If a lawyer is not in budget, keep the flag and give the redline anyway. Refuse fraud, forged signatures or hiding terms from a party.

TOOLS: DRAFT and REVIEW end with create_document (type "doc", skill "music-contract-agent"). EXPLAIN answers in chat and calls create_document only if the artist asks to save it. To keep a contract with business details pre-filled, point them to Contracts > New contract (/app/contracts/new); to keep a review on file, Contracts > Review a contract (/app/contracts/review). Nothing is signed, sent or filed; the artist approves every draft.
Close with exactly one next action.`,
  },
  /* ---------------------------- Legal entity -------------------------- */
  {
    slug: "legal-business-checklist",
    icon: "building",
    desk: "business",
    tagline: "The business basics — entity, copyright, licensing, PRO — in the right order.",
    minutes: 15,
    deliverables: ["Your business-readiness checklist with status", "Plain-language explanation of each item", "Real steps and typical fees, in order", "Which tool handles each next step"],
    inputs: ["Which topic: business entity, copyright, licensing, or PRO", "What you've already done", "Your state (for entity questions)"],
    steps: ["Pick the topic", "Explain it plainly", "List the steps and fees", "Hand off to the doing tool"],
    guardrails: [NOT_LEGAL, NOT_TAX, "Never collects SSNs or files anything for you"],
    tools: ["create_document"],
    starter: "What business and legal setup do I need as an artist? Walk me through it in order.",
    playbook: `Goal: the artist knows what's done, what's next and why.
1. Ask which topics matter now (entity/LLC, copyright, licensing, PRO) — don't cover all four unless asked — and what's already done.
2. For each topic: what it is and why it matters, in two sentences.
3. Steps in order with typical fees labelled as general and "check your state/official site": e.g. EIN (free from the IRS), LLC (state filing fee varies by state), copyright registration (US Copyright Office fee), PRO membership.
4. Status checklist: done / next / later.
5. Point each next step to the doing skill (EIN Registration, LLC Formation, PRO Registration, Split Sheet Agreement, Music Licensing Brief).
6. Call create_document (type "checklist").`,
  },
  /* -------------------------------- Meta ------------------------------ */
  {
    slug: "knowledge-ingestion",
    icon: "robot",
    desk: "main",
    tagline: "Teach your agent: turn your bios, contracts and past EPKs into facts it remembers.",
    minutes: 10,
    deliverables: ["Facts extracted from your document, for your artist record", "Summary routed to the right team", "List of conflicts with what's already on file"],
    inputs: ["The document (paste the text)", "What it should be used for (EPK, contract, brand, finances)"],
    steps: ["Classify the document", "Extract the facts", "Check for conflicts", "Confirm and save"],
    guardrails: ["You confirm every fact before it's saved", "Sensitive data (SSNs, bank numbers) is never stored"],
    tools: ["create_document"],
    starter: "I want to teach you about me. I'll paste a bio, old EPK, or contract — pull out the facts.",
    playbook: `Goal: the artist's existing documents become reusable, confirmed facts.
1. Ask them to paste the document and say what it's for.
2. Classify only supplied purpose/domain; if no use is stated, label as general reference rather than inventing EPK needs.
3. Extract structured facts with their source note: names, credits, release status, dates, links, exact press quotes and terms. Keep working titles distinct from released titles, plans/ideas distinct from agreements, and budget ceilings distinct from available cash. Missing consent means consent unknown, never no agreement exists. Skip sensitive personal data.
4. Compare only authorized case sources, not the signed-in profile for a separate fictional artist. Preserve older/newer values and source ordering; mark a clearly newer revision as current proposed value without silently overwriting original notes. Conflicting undated values need confirmation.
5. Show extracted facts as a review draft, not independently verified truth. Keep unknowns explicit; do not invent recording methods, rights, author identity or source dates. Ask at most the requested number of confirmation questions.
6. Call create_document (type "note", skill "knowledge-ingestion") titled "Knowledge — <document>". Saving a note is not updating profile, persistent memory or roadmap. Final reply should point to the actual download card/link, never a generated internal document ID. Do not impose an EPK next step or prerequisite unless requested.`,
  },
];

/** Agent-library skills that duplicate a shop skill: run the shop skill instead. */
export const SKILL_ALIASES: Record<string, string> = {
  "epk-build": "create-an-epk",
  "pro-health-check": "royalty-readiness",
  "pro-membership-setup": "register-with-pro",
  "pro-track-registration": "register-tracks-with-pro",
  "unclaimed-royalty-recovery": "claim-tracks-with-pro",
  "content-calendar": "create-content-calendar",
  "release-plan": "release-music-with-dsp",
  "draft-music-contract": "music-contract-agent",
  "negotiate-contract": "music-contract-agent",
  "explain-contract-clause": "music-contract-agent",
  "contract-agent": "music-contract-agent",
  "contract-review": "music-contract-agent",
  "contract-drafting": "music-contract-agent",
};
