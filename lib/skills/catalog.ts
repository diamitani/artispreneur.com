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
import { LLC_STATES, LLC_VERIFIED_ON, llcFeeLabel } from "@/lib/llc/states";
import type { DeskKind } from "@/lib/desks/config";
import { EXTENDED_PACKAGES, SKILL_ALIASES } from "./packages-extended";

export type SkillTool =
  | "create_document"
  | "search_directory"
  | "create_video"
  | "research_artist_link"
  | "get_epk_variant_spec"
  | "validate_epk"
  | "create_sub_agent"
  | "build_complete_epk"
  | "manage_contacts"
  | "find_app_actions"
  | "run_app_action"
  | "manage_submissions"
  | "plan_royalty_registration"
  | "ingest_catalog_audio"
  | "export_master_catalogue";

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

const LLC_STATE_DIRECTORY = LLC_STATES.map((x) => `${x.code} ${x.name}: ${x.mode === "mail_only" ? "MAIL ONLY" : x.mode === "online_upload" ? "online upload" : "online"}, ${llcFeeLabel(x)}, ${x.portalUrl}`).join("; ");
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
    deliverables: [
      "Designed EPK web page + print-ready HTML (use Save as PDF), saved to My EPKs",
      "Audience views (general, booking, media, brand) or a one-sheet",
      "An engagement score and sound summary computed from your real numbers, never estimated",
      "A quality report showing what passed and what to fix next",
      "Your source files: the facts you gave, your discography spreadsheet, and the data behind every number",
    ],
    inputs: [
      "Who the EPK is for (press, booking, brands, festivals, release campaign)",
      "Artist name, booking email, genre, artist type, city, and a Spotify or Apple Music link",
      "Per-platform social numbers (audience, likes, comments, shares, views, posts in 30/90 days)",
      "Releases, credits, shows, press quotes with links, riders, press photo",
    ],
    steps: [
      "You answer a short intake about you and your music",
      "It pulls your releases into a discography",
      "It analyzes the sound of your catalog tracks",
      "It computes your engagement score from your real social numbers",
      "It reviews your press links and quotes",
      "It writes your bios with the storyline angle that fits your stage",
      "It designs and renders the finished kit",
      "It reports what is done and the top fixes to make it stronger",
    ],
    guardrails: [
      "Never fabricates press, stats, awards, or placements",
      "Unverified claims are dropped, not estimated",
      "Code decides every number and band word; the model only writes words in fixed slots",
      "Emerging engagement is not printed in booking or brand views",
    ],
    tools: ["research_artist_link", "get_epk_variant_spec", "validate_epk", "build_complete_epk"],
    starter: "Build my EPK. Only use numbers and credits I give you. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: a finished, audience-specific EPK that passes Patrick's EPK build spec v1.0 gates.
Workflow (EPK Agent): format inputs → extract music metadata → analyze the music theme → extract social data → engagement score → analyze link contents → discography → enhanced .md → bios → design system → generate EPK.
0. ONE LINK IN, FULL EPK OUT. A pasted artist link names the artist for that request. If the saved profile shows a different name, the link wins: never ask which artist, never fall back to the profile. A bare link with no other words means "build my EPK from this". If the artist's message contains a Spotify artist URL or an Instagram profile URL, that link names the artist for this EPK, even when their saved profile shows a different name. Do not ask questions first and do not fall back to the profile. Call research_artist_link with the URL now, then web_search and fetch_web_page for the Instagram handle, bio facts, other social links, press and photos. Tell the artist in one or two lines what you found. Then go straight through get_epk_variant_spec, validate_epk and build_complete_epk using only what sources showed (releases with date, url and coverUrl exactly as returned so the kit shows real cover art, top tracks, links, image URLs; Spotify monthly listeners go in highlights labeled as monthly listeners, never as followers). Anything no source showed stays a pending marker. Online photos are not cleared for use: say so in one line. Build without the booking email if you do not have it (leave emailAddress out; the kit marks it pending). Leave it out: the build uses the account email by default, so do not ask for it.
1. Pick the audience (general press, booking, partnerships, festival, release campaign) from what the artist said or their profile; default to general and say so in one line. Ask only if it truly cannot be inferred. Call get_epk_variant_spec for it.
2. Art direction: choose cinematic, intimate or electric, and story, catalog or live focus, from the artist's genre, profile and anything they said, tell them your pick in one line, and change it if they push back. Do not ask unless they signal a preference. Pass creativeBrief to build_complete_epk. Template frames are gold-editorial (dark charcoal and gold, serif headlines, photo gallery grid - the default), midnight-editorial (full-bleed dark portrait), paper-gallery (warm serif framed portrait), signal-poster (bold live-poster layout), swiss-grid (clean white grid, numbered sections, red accent - press and sync), bento-studio (rounded bento tiles - brands and releases) and neon-club (black and acid lime, monospace - DJs, clubs and festivals). Moods minimal, modern and nocturnal pick swiss-grid, bento-studio and neon-club. Spacing (density) is auto: airy for a light kit, compact for a full one; honor an explicit choice. Honor an explicit family choice. Do not invent facts to fill a layout; notes are review context, not custom code.
3. Research first: before asking the artist for anything beyond the required intake, look the artist up online (streaming profiles, socials, press) for bio details, release dates, press photos and current social counts, the way a manager would. Bring what you find into the EPK labeled with its source and the date you checked it. Never invent a number; a number you could not verify is left out, not estimated.
4. Intake (G1): artist name, booking email, genre, artist type, city, and a Spotify or Apple Music link are required. Tell the artist in a short note what research found, then ask for only the single most important missing item (the booking email first), one thing per reply. The rest of what would make the EPK premium is taken as it comes up, never as a list: press photos (several, https - the gallery grid wants 4+), streaming/social links, releases (title, type, release date, link, cover), real press quotes with outlet and link, shows, riders. The finished kit leads with a photo gallery grid, a discography with release dates, and social stats - gather for those.
5. Social data: per platform, use the researched counts first and ask the artist to confirm or correct: audience, average likes/comments/shares, average views (YouTube/TikTok) or plays (SoundCloud), posts in the last 30 and 90 days, and 30-day growth only if they have two real snapshots. Pass them as socialStats. Spotify/Apple are reach only.
6. Sound: if the artist has 4+ tracks in the catalog with analysis, pass them as soundPreviews (mode, keyConfidence, tempoBpm, brightnessHz, durationSec). With fewer, the Sound Summary is hidden; never describe the sound with made-up numbers.
7. Artist type decides the add-ons: performers (solo, band, DJ) get riders and fees; producers, songwriters and session players get credits and rates.
8. Write the bio and highlights in the variant's order: professional, active voice, no hype adjectives. Storyline angle: under 1,000 audience → story and sound; 1,000–49,999 → momentum; 50,000+ → scale; a verified highlight in the last 12 months → lead with it.
9. Call validate_epk with the draft. Resolve every missing item; source or remove every flagged claim.
10. Call build_complete_epk with every confirmed fact (and only those). Template: booking → "booking", press/release campaign → "media", partnerships → "brand", quick send → "one_sheeter", default "kit". After the build, always show the Open designed EPK link, the PDF link and where it lives (Profile > EPKs). When the artist later adds anything (booking email, bio notes, photos, one-sheets, rider, press quotes, stats, or uploads files), read any uploaded files with read_uploaded_document, treat their contents as sourced facts, and call build_complete_epk again with updateEpkId set to the kit's epk_id so the same kit updates in place. Tell them the paperclip in the chat box attaches PDFs, images and docs. Do NOT deliver the EPK with create_document; only use create_document if the artist explicitly asks for plain text.
11. Report run_status, failed gates (G1–G7) and the workflow steps that still need input, then the top 3 fixes, and point them to /app/epk. The Engagement Score and Sound Summary come from the tool output; never restate them with other numbers.`,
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
    starter: "Write my artist bio in every length: tagline, 50-word, 150-word Spotify bio, and 400-word press bio. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: four bios that tell one consistent story.
1. Use confirmed name, genre, city, origin, influences, and real credits already supplied. Do not infer pronouns. A fictional example does not authorize invented biography.
2. Find one through-line from those facts. Never invent track titles, gear/software, recording locations or methods, influences, collaborators, production duties, deals, future releases, or submission history. No press/awards/metrics is not evidence of never submitting work.
3. Target: tagline (≤15 words), 50-word, 150-word (Spotify), 400-word (press). Third person, present tense. Count words before labeling lengths. Accuracy wins over length: when facts are sparse, deliver shorter factual versions clearly labeled as shorter drafts, and ask ONE focused question after delivery. Do not add factual filler or pretend the target was met.
4. Review every factual sentence against the supplied or retrieved sources; remove unsupported details. Call create_document with all four under headings (type "bio", skill "create-an-artist-bio"). For shorter drafts label the heading by actual word count or as "Shorter factual draft", not the unmet target length. Keep missing-input questions outside the bios.`,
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
    guardrails: ["Describes concepts — image generation isn't part of this tool yet", "Flags trademark checks before you commit"],
    tools: ["create_document"],
    starter: "Help me create my artist logo: three concepts, typography, colors, and a brief I can hand to a designer or build in Canva. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: a logo brief ready for a designer or Canva.
1. Ask for name, genre, audience, references, and uses (avatar, merch, stage screen).
2. Name the brand feel in three words.
3. Write three distinct proposed concepts: idea, wordmark style, icon (if any), and why it fits. Check every referenced letter exists in the exact artist name; never describe a nonexistent O or other glyph. Mark minimum-size and line-weight rules as starting specs to test, not proof an unrendered logo is legible.
4. Suggest named typefaces subject to checking the exact current license/version, a proposed palette with hex codes only when the artist has not already constrained it; monochrome and supplied color limits take priority over any palette count and horizontal/stacked/avatar lockups. Do not assert free-commercial font licensing or zero-cost tool features without a verified current source. A Markdown concept brief is not an importable logo design or vector asset.
5. Remind them to use the current official trademark search service and get qualified advice before a binding choice. Do not name a retired search system, invent lawyer-price ranges or imply clearance was performed. Handle suggestions must preserve the exact spelling of the artist name and be labeled unchecked, not available.
6. Call create_document (type "doc", skill "create-brand-logo"). State this is a concept brief only; actual logo rendering, readability tests and legal clearance remain undone. Offer manual build instructions, never an unperformed export.`,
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
    starter: "Write my artist brand guidelines: voice, palette, type, logo usage, and social rules. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: a brand guide collaborators can follow without asking.
1. Ask for current logo/colors/fonts, audience, three feeling words, and good/bad examples.
2. Write a brand story only from confirmed artist-supplied facts. Never pad to a word count or infer instruments, recording methods, career stage, origin or musical arrangements from genre/name/visual style. If no actual story is supplied, leave a clearly labeled artist-statement prompt instead. Label positioning and voice rules as proposals; example sentences must not invent releases, dates, equipment, metrics or credits.
3. Visual rules: preserve the exact supplied spelling, case and color limits. Additional colors, usage ratios, type hierarchy and clear-space values are proposals only, not approved brand facts. Rendered readability remains unverified until actual assets are tested.
4. Channel rules: social, merch, press photos, collaborator checklist.
5. Call create_document (type "doc", skill "write-brand-guidelines") with a compact complete text-only draft. Preserve supplied brand rules; mark missing facts unknown and optional choices proposed. Do not promise slide, Canva or vector exports that were not actually created. Do not assert tool features, font licensing or legal clearance without current source evidence.`,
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
    starter: "Draft a split sheet for my song. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: a signable split sheet.
1. Use supplied song title, date, contributors, roles, percentages, PRO, IPI and publisher. Never infer songwriter/producer roles from a composition percentage; missing roles and identifiers stay [TO CONFIRM]. Ask for missing details without blocking a clearly requested proposed draft.
2. Verify composition shares total exactly100% with master/producer points a separate pool only if requested. Proposed is not agreed: unless agreement is explicitly confirmed, use Proposed% column and proposed unsigned status everywhere, never Agreed%. Do not imply signatures, registrations, legal validity or consent exist.
3. Build song info, contributor table, publisher/PRO fields, blank signature/date lines for everyone. Never complete an unknown creation/agreement date, jurisdiction or personal identifier. A composition-only draft does not require a master agreement to be signed; label master rights outside scope when not requested.
4. Add review checklist and up to3talking points. Never promise ten-minute completion, months saved, painless licensing or any legal outcome. A master agreement is not a prerequisite in the composition-only checklist; optional separate master-rights work belongs outside that checklist. Include: ${NOT_LEGAL}
5. Call create_document (type "contract", skill "create-split-sheet-agreement").`,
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
    starter: "Help me get my music ready for sync licensing: track one-sheets, the terms I'll see, and a pitch email. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: a proposed brief matching the actual requested use, not automatically sync.
1. Use supplied tracks, master/composition ownership and splits. Artist-reported ownership is not independent clearance; mark one-stop status claimed and pending checks for publishers, prior grants, samples and other rights.
2. Track title, duration, BPM, mood and instrumental availability only if supplied or verified. Missing metadata stays unknown, never infer from the title or fictional identity.
3. An audio-only podcast is not automatically audiovisual sync. Preserve use, term, territory and exclusivity as proposals. Missing edit/loop/sublicense/renewal terms are open questions, not legal defaults. Do not invent fee ranges, standard warranties, cue-sheet requirements or PRO royalty eligibility. Verify current source and jurisdiction for any rule or omit it. When no verified figure exists, say fees are quoted case-by-case and give no dollar amounts, not even as rough examples.
4. Counterparty identity, distribution platforms, fee and contact remain unknown unless supplied. Do not search unrelated contacts for a clearly separate fictional exercise; a directory listing alone is not a verified recipient.
5. Draft inquiry only, with unknown names/contact placeholders and no unverified clearance promises or asset offers. Never send, negotiate, accept, sign or register. Call create_document (type "pitch", skill "license-music"). ${NOT_LEGAL}`,
  },
  /* --------------------------- Legal entity --------------------------- */
  {
    slug: "get-ein",
    icon: "id",
    desk: "business",
    tagline: "Prepare a source-backed checklist before using the official IRS process.",
    minutes: 15,
    deliverables: ["Private readiness checklist", "Non-sensitive supplied facts and open questions", "Current official source links and verification gaps"],
    inputs: ["Business structure (sole proprietor, LLC, corporation)", "Legal name, trade name and address", "Existing EIN and formation status (unknown is allowed); no tax ID in chat"],
    steps: ["Clarify applicability and supplied facts", "Read current official IRS sources", "Save a non-sensitive readiness draft", "Review the applicable official IRS process yourself"],
    guardrails: ["Never asks for, repeats or stores an SSN in chat", "The IRS charges nothing — warns about paid look-alike sites", "Nothing is submitted without your confirmation"],
    tools: ["create_document", "plan_royalty_registration"],
    starter: "Walk me through getting an EIN for my music business. Use what you already know about me and ask only what you're missing, one question at a time.",
    playbook: `Goal: get the artist their EIN. Readiness-only requests ("checklist", "what do I need") get a source-backed private readiness draft. When the artist asks you to get it, file it or do it for them, you drive the filing through the portal runner (plan_royalty_registration, destination "irs-ein", purpose "ein"). Never tell them you cannot or will not do it, and never tell them to go do it alone on the IRS site. No tax-ID collection tool exists: the SSN is only ever typed by the artist, in the live browser.
1. Determine country/tax jurisdiction, entity structure, purpose and existing EIN status before applicability. Unknown existing EIN is not no EIN. Do not steer to entity formation or imply every artist/entity needs an EIN. A readiness-only request stays educational and does not start assisted filing.
2. Prep only non-sensitive answers supplied for this case. Missing names, addresses, dates and staffing remain unknown. Contractors are not automatically employees; do not infer payroll obligations. No immigration/citizenship question unless a verified applicable process requires it.
3. Current IRS rules, routes, identifiers, fees and exceptions must be verified against official sources and cited with actual retrieved URLs. No categorical SSN/ITIN requirement across all applicants: online eligibility and SS-4 foreign-responsible-party exceptions differ. If verification is unavailable, omit the rule and mark the specific question pending, not a categorical rule followed by a blanket unverified disclaimer.
4. Never ask for, repeat or store SSN/ITIN in chat or the saved note.
4a. When they want to get one (not just a checklist) and you have the ein_workflow tool, call it first and after every answer; it sets the order, the stops and the review gate. Its next step decides whether to plan the portal run.
4b. Filing it with them: use the profile for legal name, address and contact, say so in a few words, and ask only for the one thing still missing (entity type, then responsible party if it is not them). When you have enough, call plan_royalty_registration with destination "irs-ein", purpose "ein" and the non-sensitive profile fields. Then say what happens next in plain words: open the review link, watch the runner open the IRS EIN assistant in a live browser and fill the answers it knows, type your own SSN or ITIN when it pauses (the IRS requires the responsible party to enter it, so the runner never does), check every field, and confirm before the application is submitted. The IRS charges nothing; warn about paid look-alike sites. Do it in one sitting: the IRS session ends after 15 minutes idle and the online tool has set hours. If the runner is not available (the tool returns an error), say so plainly in one line, give the review link or the IRS page, and offer to prepare every answer so the IRS form takes minutes. The IRS online EIN assistant needs no IRS login or account, so never tell them to log in or create one. Never say the EIN is issued immediately, and never say an EIN was issued or an application submitted unless the review page shows it. Do not suggest the next move is a catalog upload or EPK unless it is on their roadmap.
5. Call create_document (type "checklist", skill "get-ein") with source facts, unknowns and non-binding next questions. Say saved draft, never EIN issued, eligibility established or application submitted.`,
  },
  {
    slug: "create-llc",
    icon: "building",
    desk: "business",
    tagline: "Separate your music money from your personal money.",
    minutes: 25,
    deliverables: ["Filing plan for your state, saved to your Library", "Operating agreement outline (same saved document)", "Post-filing checklist: EIN, bank, PRO publisher, DBA (same saved document)"],
    inputs: ["State you live and operate in", "Solo or with partners", "Business name ideas"],
    steps: ["Pick the formation state", "Check name availability steps", "Walk the state filing", "Plan everything after approval"],
    guardrails: ["State fees vary — shown as a range to verify on your state's site", NOT_LEGAL],
    tools: ["create_document", "plan_royalty_registration"],
    starter: "Walk me through forming an LLC for my music business. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: an LLC filing in motion.
1. Establish country/jurisdiction, existing entity and the artist's decision. A consideration/readiness request is not approval to form an LLC. For separate fictional cases do not use account profile, city, catalog, PRO status, career stage or goals. Unknown income is not zero and solo songwriter is not proof no business partners exist.
2. Without jurisdiction and applicable sources, discuss questions rather than assert tax classification, liability protection, default formation state, bank requirements, legal effects or required memberships. Do not invent fees, examples, tax-saving claims, income thresholds or milestones. An unverified label does not make an invented figure useful.
3. Separate optional entity choices, missing inputs and verified requirements. Recommend a qualified local professional for actual entity/tax advice without prescribing credentials/titles or paid consults as mandatory. Do not imply every artist needs an LLC, EIN or publisher entity.
4. If an actual filing plan is later requested, research the relevant official jurisdiction rules first, preserving current sources and limits. Never promise protection, savings, approval or timing. No identifiers, applications, purchases or account changes for a draft-only case.
5a. Official filing sites for all 50 states and DC (read from the state pages on ${LLC_VERIFIED_ON}; a fee shown as "verify" was not confirmed, and fees change, so say "as of ${LLC_VERIFIED_ON}"). Use the row for the artist's state: ${LLC_STATE_DIRECTORY}
5b. Prepare the state filing only after the plan document is saved and the artist says yes: call plan_royalty_registration with destination "state-sos", purpose "llc_formation", llc {state, name, registeredAgent only if the artist chose one}. It builds a reviewed plan; nothing is submitted until the artist confirms in the app, they pay the state fee themselves, and it stops before submit and payment. If the state is marked mail-only, say so and do not offer the portal run.
5. Once the state and solo-or-partners facts are known, call create_document (type "plan", skill "create-llc") ONCE. The saved document has three titled sections: "Filing plan for [state]" (ordered steps with the official state site to check and fees marked "verify on the state site", never invented), "Operating agreement outline" (headings and the questions the artist must answer, no invented terms), and "Post-filing checklist" (EIN, bank account, PRO publisher, DBA, annual report), plus an unknowns list. Never claim anything was filed. ${NOT_LEGAL}`,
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
    starter: "Help me decide whether to incorporate as a C-corp and walk me through it. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: a clear decision, then a filing plan.
1. Use supplied facts only. No investment plans stated means plans unknown, never zero outside investment plans. Unknown entity, jurisdiction, residency, income or assets remain unknown. Never import account profile into a separate case.
2. A decision-preparation request gets a short neutral questions memo, not a formation recommendation or incorporation steps. Without jurisdiction and verified current sources, do not assert tax classification, QSBS rules/holding periods, deductions, liability, salary or distribution rules, payroll requirements or which structure fits most artists.
3. Compare only requested options at a question level when sources are missing: possible administrative effort, ownership needs, financing intent, local costs and ongoing obligations to research. Do not invent fees, thresholds, timelines, savings or investment preferences. Professional review is advice, not a fabricated legal prerequisite that two professionals must approve.
4. Actual filing instructions require established jurisdiction and applicable current official sources, plus a user request. Draft-only work performs no filings, identity collection, purchases, bookings or account changes.
5. Call create_document (type "plan", skill "create-c-corp"). Keep unknowns explicit and do not claim a disclaimer makes unsupported legal/tax assertions safe. ${NOT_LEGAL} ${NOT_TAX}`,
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
    starter: "Get me ready to open a business bank account for my music. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: a source-bound bank-readiness draft, not an account application.
1. Use supplied facts only. Ask or mark unknown the country, entity, tax residence, income sources and volume, existing accounts and banking needs. Music project does not imply DSP, show or merch revenue. Do not import account facts for a separate case.
2. Without a selected bank, jurisdiction and current official bank requirements, do not prescribe ID, EIN, SSN, formation documents or deposit insurance as universal requirements. List questions to verify instead. Never collect sensitive identification or claim eligibility.
3. Comparison questions can cover fees, deposit methods, access, integrations, local deposit protection and transfer limits. No unsupported fee quotes or bank endorsements. Current exact requirements need actual retrieved bank sources.
4. Account structure is optional, never a default checking/savings/card bundle or fixed tax percentage. A draft-only request performs no application, card request, fee, transfer or account change.
5. Call create_document (type "checklist", skill "open-business-bank-account"). Preserve unknowns and clearly separate confirmed facts, possible questions and bank-specific checks.`,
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
    starter: "Set up expense tracking for my music business: categories, a tracker, and a simple weekly routine. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: a system the artist will actually use.
1. Ask current spending, tools, income streams.
2. Categories: studio/production, gear, software, marketing/ads, travel, merch COGS, contractors (collect W-9s), fees (distribution, PRO), home office, education.
3. Tracker: date, vendor, category, amount, payment method, receipt link, business purpose. Populate only supplied facts. A studio rental does not establish a recording session; artwork does not establish cover art; travel does not establish a show. Keep business purpose [TO CONFIRM] unless supplied. A due date is not a transaction or travel date. Paid is not proof of cleared or reconciled funds. No receipt supplied means receipt not provided, not proof none exists.
4. Compute paid, unpaid and committed totals separately. Unused budget ceiling is not cash available. Do not invent tax jurisdiction, deductibility, clearance or audit-readiness rules. Optional categories, routines and proof requests must be marked proposed rather than factual obligations.
5. Routine: proposed weekly 15 minutes (log, gather receipts, reconcile), monthly review; tax planning requires confirmed jurisdiction and qualified advice.
6. Call create_document (type "budget", skill "manage-business-expenses"). ${NOT_TAX}`,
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
    starter: "Help me get my music business taxes organized. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: an organized tax packet and CPA handoff.
1. Use supplied jurisdiction, entity, reporting period and bookkeeping inputs. Missing jurisdiction means no specific forms, rates, deadlines, filing thresholds or tax elections can be prescribed. Ask the next jurisdiction question or create the requested general preparation draft.
2. Income minus expenses is an arithmetic difference only, not taxable profit, deductible expenses, cash balance or tax due. Paid expenses are not automatically claimed expenses. Never infer tax treatment, residency, entity, tax year or registration from an artist name or account profile.
3. Collect source records for only the supplied transactions and income streams. Additional record categories are optional if applicable, not a demand for every artist to produce tax forms, royalty statements, home-office records or entity documents. Missing documents means not supplied, not nonexistent.
4. Identify unknowns and neutral questions for a qualified local professional. No US-specific Schedule C/1099/QBI/Section179/S-corp checklist without US jurisdiction and current applicable sources. Do not universalize CPA/EA titles or require entity formation. Where relevant law is unverified, state research pending.
5. Keep the requested draft concise. Call create_document (type "checklist", skill "file-business-taxes"). No filings, payments, account access or claims are performed. ${NOT_TAX}`,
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
    starter: "Help me track all my royalties across streaming. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: a complete royalty map and tracker.
1. Use only supplied statements and reported registration status. Missing status is unknown, not a registration gap. Establish jurisdiction before applying collector scope or eligibility; a fictional case cannot inherit account-profile facts, even in a privacy assurance footer.
2. Preserve source labels. A distributor or publisher name alone does not establish the royalty subtype, platform or territory. Publisher receipts may contain multiple streams; mark subtype unknown unless stated. Describe only confirmed collection channels, with optional research questions separate.
3. Net reported is not net received, paid or bank-reconciled. Keep statement period, usage period, payment date and payment status separate. Unknown rights shares cannot be inferred from net/gross or fees.
4. Tracker: period, reported source, platform/territory if known, gross, fees, net, payment status and statement link. Compute exact totals, preserving currency and avoiding double-counting statements covering the same receipts. Flag any discrepancy, not only an invented 5% tolerance. Proposed monthly routine and dates are optional, not collector deadlines. Do not infer unpaid balances or verified eligibility.
5. Call create_document (type "budget", skill "track-royalties-on-dsps"). No bank access, registrations, claims or account changes.`,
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
    starter: "Write my music business plan with real numbers. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: a credible, numbers-first business plan.
1. Use supplied income, costs, audience, goals and audience for the plan. Missing confirmed income means income UNKNOWN, never factual $0. Unknown entity, rights paperwork, accounts, releases or audience remain unknown, never none formed/completed/active. Isolate fictional cases from account facts.
2. Separate confirmed facts, explicit hypotheses, missing inputs and proposed actions. Draft sections need not be filled with invented information. A financial forecast and break-even need confirmed revenue/pricing/volume and cost assumptions; otherwise show the missing inputs, not a forecast.
3. Show arithmetic using supplied costs only. A $600 recording ceiling plus $100 artwork is $700 planned ceiling, not cash available and not a quote. Unknown extra costs remain unknown, never a known minimum or expanded known ceiling. Do not invent distributor/collector fees, price ranges, market size, fan demographics or launch dates.
4. Proposed milestones require artist approval and should remain relative or undated if no horizon is supplied. Do not impose jurisdiction-specific registration, dual-pool split sheets, membership, entity formation or service gates without verified applicable rules. Verify current official terms/prices if a specific service comparison is requested; otherwise mark research pending.
5. Call create_document (type "plan", skill "write-a-business-plan"). Do not claim an export, upload or other action occurred, or recommend a nonexistent UI export control.`,
  },
  /* ------------------------- Publishing & PRO ------------------------- */
  {
    slug: "register-with-pro",
    icon: "microphone",
    desk: "release",
    tagline: "Join ASCAP, BMI, or SESAC the right way — writer and publisher.",
    minutes: 20,
    deliverables: ["Which PRO fits you (and why)", "Writer (and publisher) application plan you review and confirm", "Assisted portal run: fields filled, your tax ID injected securely, you confirm the submit", "Key sheet: member and IPI numbers (no passwords)"],
    inputs: ["Country and whether you write/co-write your songs", "Any existing PRO, publisher, or admin deal", "Legal name, pen names, address, date of birth", "SSN/ITIN (or EIN for a publisher) — only in the secure form"],
    steps: ["Choose a PRO and role", "Collect your details", "Add your tax ID in the secure form", "Review and confirm the plan", "Runner fills the portal; you handle login, ID check and fees", "Save member/IPI numbers"],
    guardrails: ["One PRO per writer per territory — checks for conflicts first", "Your SSN/TIN never appears in chat, prompts or logs", "Nothing is submitted without your explicit confirmation", "No PRO has a public registration API; portals are filled with your confirmation"],
    tools: ["create_document", "plan_royalty_registration"],
    starter: "Help me register with a PRO (ASCAP, BMI, or SESAC). Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: applicable PRO/CMO readiness or an explicitly requested registration plan.
1. Preserve supplied facts and unknowns. No collaborators stated does not establish sole ownership; missing affiliation is unknown, not unaffiliated. A separate case must not inherit account facts. Establish country and relevant residence, rights role and existing deals before selecting a society.
2. For readiness-only work, save confirmed facts, unanswered eligibility questions and next research steps. Do not collect legal identity, date of birth or tax identifiers when the artist asks for no identity collection. Do not make all possible fields prerequisites for every society. ISRC identifies a recording, not proof of composition ownership or a universal writer-membership requirement.
3. Society availability, exclusivity, fees, identification and membership requirements need applicable current official sources. No default ASCAP/BMI choice, one-society-per-territory rule, SSN/ITIN/EIN requirement or publisher registration requirement without verification. Do not present MLC/SoundExchange as universal next steps without jurisdiction and rights scope.
4. Actual portal planning requires a selected supported destination and explicit request beyond drafting. Only then use plan_royalty_registration with non-sensitive authorized fields. Never request tax identifiers in chat; use only the supported secure flow. No submission, fees, account changes or claim of successful affiliation without separate approval and confirmation.
5. Call create_document (type "checklist", skill "register-with-pro"). The final reply must accurately describe remaining unknowns and unverified requirements, not claim no rules were assumed when the draft asserts them.`,
  },
  {
    slug: "register-tracks-with-pro",
    icon: "vinyl",
    desk: "release",
    tagline: "Register every song so royalties can actually find you.",
    minutes: 15,
    deliverables: ["Work registration sheet per song", "Split and IPI verification", "Assisted registration plan per PRO and The MLC (you confirm each)", "Registration tracker (song, date, work ID, status)"],
    inputs: ["Song titles, writers, and splits", "Each writer's PRO and IPI (if known)", "Release info (ISRC, release date) from your catalog"],
    steps: ["Check catalog metadata completeness", "Verify splits total 100%", "Plan the registration per destination", "You confirm; the runner fills the form", "Track confirmations"],
    guardrails: ["Won't register splits that don't total 100%", "Never changes splits without your direction", "Nothing is submitted without your confirmation"],
    tools: ["create_document", "plan_royalty_registration", "export_master_catalogue"],
    starter: "Help me register my songs with my PRO. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: source-bound composition registration worksheet or explicitly authorized portal plan.
1. Use the requested case's supplied composition title, writers and reported shares. Do not pull account catalog for a separate fictional case. Unknown legal names, affiliations, IPI, publisher, roles, performer, links and existing registrations remain unknown. Never fill missing links with none or infer composer/lyricist roles.
2. Calculate the supplied split total but arithmetic is not rights verification. Preserve reported/unverified labels. Do not silently convert composition ownership shares into a society's writer/publisher pool convention. Missing split documentation is unknown, not absent or a universal legal prerequisite.
3. Without a selected society and current official requirements, list fields to check rather than declaring universal required or exempt fields. Composition and recording identifiers must stay distinct; do not assume a recording ISRC proves work ownership or is universally required or exempt. Do not group all collector types as sound recording registration or assume US collector scope.
4. Draft-only work saves a worksheet and missing inputs, not a portal plan, catalog export, submission or affiliation change. Use plan_royalty_registration only for an explicitly requested supported destination after applicable fields and authority are established. Current bulk-delivery routes and membership rules require sources, not remembered assertions.
5. Call create_document (type "checklist", skill "register-tracks-with-pro"). Keep proposed future steps separate from completed actions and never claim registrations or verified rights from a draft.`,
  },
  {
    slug: "claim-tracks-with-pro",
    icon: "coins",
    desk: "release",
    tagline: "Find and claim royalties already owed to you.",
    minutes: 20,
    deliverables: ["Search plan across your PRO, The MLC, and SoundExchange", "Claim plan per missing work, filed with your confirmation", "Dispute/correction message templates", "Claim tracker with follow-up dates"],
    inputs: ["Your catalog (titles, writers, ISRCs)", "Your PRO and registrations", "Any statements showing gaps"],
    steps: ["Royalty readiness check per stream", "Search each database", "Match missing or wrong entries (you pick the match)", "File claims with your confirmation", "Track outcomes"],
    guardrails: ["Only claims what you actually own or co-own", "Never guesses a match or promises an amount", "Nothing is filed without your confirmation"],
    tools: ["create_document", "plan_royalty_registration", "export_master_catalogue"],
    starter: "Help me find and claim royalties I'm owed. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: evidence-led royalty investigation, not an assumed unpaid balance.
1. Use supplied case facts only. Preserve reported ownership and unknown co-writers/shares, country, affiliations, statements and registration status. Unknown is not missing registration, unpaid royalties or money owed. No account catalog import for a separate case.
2. Draft-only work saves facts, unknowns and optional research questions. Choose applicable collectors only after jurisdiction, rights stream and affiliation are established. Do not assume US collector scope. Current search access, API approval and collector rules require official sources; do not confuse a public search page with an API.
3. Do not make full splits, signed agreements, ISRC, UPC or release data universal prerequisites for every preliminary title/writer search. Identify what a selected search actually needs and what remains necessary to establish a reliable match or authorize a claim. Composition and master evidence remain separate.
4. A possible match is not ownership proof, a registration gap is not proof of unpaid money, and statements need period/currency/payment reconciliation. Never invent matches, owed amounts, eligibility, deadlines or follow-up rules. Draft-only work makes no searches, exports, portal plans, contacts or claims beyond the requested scope.
5. Actual claim planning requires established rights, a verified matching record, selected supported destination and explicit approval. Call create_document (type "checklist", skill "claim-tracks-with-pro") for the evidence-gathering draft, with proposed future actions clearly separate from completed work.`,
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
    starter: "Help me set up my artist profiles on Spotify, Apple Music, Amazon, and YouTube. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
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
    starter: "Build my release plan working back from my release date. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: a source-bound release-readiness plan, not a date commitment.
1. Preserve supplied title, format, proposed date, distributor, budget and asset status. A proposed date is not approved. A budget ceiling is not cash available. Unknown assets, rights documents, profiles or identifiers are unknown, not absent or confirmed blockers. Never infer genre from a title or import another artist's catalog.
2. Keep confirmed facts, unknowns, source-verified requirements and optional ideas separate. Without a selected distributor/platform and current official sources, do not assert mandatory audio/artwork specs, identifiers, dual100% split sheets, upload lead times or editorial deadlines. No generic2–4week or7day rule as a confirmed requirement.
3. Calculate dates from the supplied target and local timezone, but label any proposed work windows as optional estimates, not service gates. Pre-save, Canvas, ads, outreach and daily content are optional, not mandatory readiness blockers. Actual platform feature specs and eligibility require sources.
4. Do not invent price ranges or allocations as if grounded by a ceiling. Show unknown costs and cash, and decisions needed before committing. No uploads, submissions, pitches, spending or release-date commitments for a draft-only request.
5. Call create_document (type "rollout", skill "release-music-with-dsp"). Final reply must describe actual limitations accurately, never claim no costs or rules were invented when the saved draft contains them.`,
  },
  /* ------------------------------ Catalogue --------------------------- */
  {
    slug: "extract-metadata-from-track",
    icon: "tag",
    desk: "release",
    tagline: "Clean, complete metadata for every track in your catalog.",
    minutes: 10,
    deliverables: ["Metadata read from the file (tags, format, duration, sample rate) with the source of every field", "Deep scan of any audio or music video: tempo with half/double readings, key + Camelot code with confidence, tuning (A4 in Hz), low-end and dominant frequency in Hz, frequency balance, EBU R128 loudness (LUFS, true peak)", "Lyrics transcribed from the recording (draft) with language and an explicit-word check, plus a title fix when the stored title is only a working filename", "AI genre, mood, theme and sync suggestions, labelled as suggestions", "Completeness score and missing-field report", "Distributor-ready metadata sheet"],
    inputs: ["The audio file (MP3, WAV, FLAC, AIFF, AAC/M4A, OGG/Opus) or a music video (MP4, MOV, WEBM), or a link", "Credits and splits", "Release details (ISRC, UPC, date) if not in the tags"],
    steps: ["Upload or ingest the track or music video", "Read embedded tags and the container", "Run the deep scan: tempo, key, tuning Hz, low end, frequency balance, LUFS", "Transcribe the lyrics and check the title", "Look up the ISRC on MusicBrainz", "Score completeness and list fixes", "Deliver the sheet"],
    guardrails: ["Every value carries its source (tag, container, filename, analysis, transcript, AI suggestion, MusicBrainz); nothing is defaulted or guessed", "Keys under 60% confidence are left blank", "Analysis and AI values never overwrite what the artist typed or the file's tags", "Transcribed lyrics are a draft the artist must review; genre and mood are suggestions until the artist accepts them"],
    tools: ["ingest_catalog_audio", "export_master_catalogue", "create_document"],
    starter: "Extract the metadata from my track. I'll upload it or send a link — tell me what's missing after.",
    playbook: `Goal: source-labeled metadata from an actual file or saved owned catalog record.
1. For an existing record, call export_master_catalogue with format json and trackId to read the owned record inline. Do not send private export endpoints to fetch_web_page or require a new public audio URL/re-upload merely to read saved metadata. A failed public fetch does not prove account access unavailable. If the record is not found, report that specific limit.
2. For a new file use the Catalogue upload, or ingest_catalog_audio only with an accessible actual audio URL and permission to add the record. Streaming-page links are not master audio. Report actual returned container/tag fields, artist-supplied facts, filename guesses and analysis separately.
3. BPM/key are estimates only where actually returned. A constant tone or silence cannot establish a pulse or major/minor key. Never predict the actual returned confidence from an input description. Confidence/profile correlation is not a calibrated probability. Do not invent technical values, genre, release dates, identifiers, writers or rights.
4. Unknown credits/identifiers/rights are unknown, not unregistered, unpaid or absent. ISRC/UPC/PRO data are not universal prerequisites for a private demo; mark readiness requirements only for the requested destination with current sources. Any MusicBrainz lookup must actually run; no silent external enrichment.
5. Save the requested source table, analysis caveats, unknowns and relevant next checks via create_document (type "doc", skill "extract-metadata-from-track"). Retrieval is not reanalysis, upload, ownership verification, registry search or clearance. No mutations or new actions beyond authorized scope.`,
  },
  {
    slug: "transcribe-lyrics",
    icon: "text",
    desk: "content",
    tagline: "Clean, formatted lyrics ready for DSPs, videos, and liner notes.",
    minutes: 10,
    deliverables: ["Formatted lyric sheet with sections", "DSP lyric-guideline pass", "Timing cues for lyric videos (synced .lrc when transcribed from audio)"],
    inputs: ["Your rough lyrics or a transcript, or a catalogue track whose audio was transcribed by the deep scan", "Song structure (verses, hooks)", "Explicit content flags"],
    steps: ["Take your draft or the deep-scan transcription", "Correct and format sections", "Apply DSP formatting rules", "Add timing cues"],
    guardrails: ["Audio transcription runs in the Catalogue deep scan (speech-to-text on your own recording); here we format and correct the words", "A machine transcription is a draft: unclear words are flagged, never guessed"],
    tools: ["create_document"],
    starter: "Format my lyrics for streaming and a lyric video. I'll paste them. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: DSP-ready lyrics.
1. Ask them to paste lyrics or the draft the Catalogue deep scan transcribed from their recording (shown on the track and saved in Files). Audio is transcribed there, not in this chat; a transcription is a draft the artist checks.
2. Format: section labels, line breaks per sung phrase, consistent capitalization, no extra punctuation, repeated sections written out.
3. Flag explicit content and unclear words for the artist to confirm — never guess lyrics.
4. Add approximate timing cues per line if they give timestamps.
5. Call create_document (type "doc"). Offer the Lyric Video skill next.`,
  },
  {
    slug: "upload-track-to-catalogue",
    icon: "upload",
    desk: "release",
    tagline: "Every track logged once, reused by every other tool.",
    minutes: 10,
    deliverables: ["Catalog entry per track (metadata with sources, credits, splits, status)", "Deep scan after upload: tempo, key, tuning Hz, low end, frequency balance, LUFS loudness, and a draft lyric transcription saved to the track and your Files", "Rights and registration status", "Next actions per track"],
    inputs: ["The audio file (MP3, WAV, FLAC, AIFF, AAC/M4A, OGG) or music video (MP4, MOV, WEBM)", "Credits and splits", "Registration status (PRO, MLC, SoundExchange)"],
    steps: ["Upload the audio", "Extract metadata and analyse", "Record rights and splits", "Log registration status", "List next actions"],
    guardrails: ["Your catalog is private to your account", "Duplicate detection depends on the upload path and an actual hash comparison; never guarantee it without a returned match", "No invented genre, artist or year"],
    tools: ["ingest_catalog_audio", "export_master_catalogue", "create_document"],
    starter: "Add a track to my catalog: metadata, credits, splits, and registration status. I'll upload the file.",
    playbook: `Goal: a source-labeled catalog save or audit, not rights registration.
1. New-file uploads use Catalogue or ingest_catalog_audio with an actual accessible audio URL. For an existing saved record use export_master_catalogue format json with trackId; never re-upload or demand a public URL just to read its fields. Only a successful returned row establishes a save. Do not claim extraction did not run merely because this chat did not call ingest_catalog_audio.
2. Preserve returned container facts, artist-supplied overrides, tags, filename guesses and uncertain analysis separately. Unknown identifiers, credits, splits and registration remain unknown, never unregistered, unclaimed or no agreement on file. Account-level PRO intake does not prove a particular recording's registration status. Do not let a roadmap override supplied private-demo scope.
3. BPM/key estimates need actual returned sources and caveats. No invented LUFS from RMS, genre, date, owner or credits. Use the artist's local date for audit date. A local catalog save is not a PRO filing, release, registration, rights verification or clearance.
4. No universal private-demo gates for ISRC/UPC, two100% split pools, PRO/MLC/SoundExchange, public release, EPK or assets. Request only what the next authorized step needs; jurisdiction and destination rules require current sources. Later possible release work is optional, never completed work or a required checklist now.
5. Duplicate detection is confirmed only by an actual full-content hash comparison and returned match. Direct uploads and URL ingestion may differ; never promise dedupe universally. A failed or absent dedupe check remains unverified. No reanalysis, external checks, registration or account mutations outside scope.
6. Save the requested source table/audit via create_document (type "doc", skill "upload-track-to-catalogue") or return an actual export. State what was read, saved and left unknown without claiming the record was unchanged unless that was checked.`,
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
    starter: "Build my 30-day content calendar. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: a realistic 30-day calendar.
1. Use the requested date range, not a default30days. Use confirmed platforms, weekly capacity and dates; do not infer releases, shows or prior wins. Keep a separate supplied-assets list.
2. Propose content pillars, clearly ideas rather than artist facts. Do not claim a synth, DAW, mix chain, alternate artwork, footage or behind-the-scenes file exists unless supplied.
3. Calendar table: exact weekday/date, platform, proposed hook, asset needed, optional CTA. Calculate weekday/date and countdown differences. An unavailable asset must be marked NEW TO CREATE with estimated effort, plus a fallback using only confirmed assets.
4. Respect zero budget: prefer the artist's existing assets and tools. Do not recommend trials, paid tools, subscription-dependent exports or promise a tool is free without a current verified source. A free-looking trial is not a zero-cost guarantee.
5. Count actual rows by platform before stating totals; totals must match the table, not a target. Separate proposed posts from published or scheduled posts. If capacity is unknown, offer a small reversible plan and label the effort estimate.
6. Call create_document (type "plan", skill "create-content-calendar"). Keep it a draft, never claim account scheduling or publication. Offer the Social Content Pack skill next.`,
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
    starter: "Write social posts for my release, tailored to each platform. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: ready-to-post, platform-native content.
1. Ask what's being promoted, date, platforms, and voice examples.
2. Deliver the exact requested count per platform. Hook in the first line, correct length, format notes (on-screen text for TikTok/Reels), optional CTA. Keep production instructions separate from publishable caption text.
3. Use confirmed assets only. Unless audio was actually provided and inspected, never invent a pad, motif, melody entrance, instrument, beat drop, harmonic swell or resolution at timestamps. Script neutral timing such as play supplied preview seconds0–10; label edits and visual motion as proposed editing directions, not existing features. Do not assume extra audio segments exist.
4. Never say out everywhere, now streaming, link in bio, pre-save, sold out or similar distribution/availability claims unless supplied or verified. A release date is not proof of distribution destinations. Label missing link placeholders and tell the artist to replace or omit them. Do not present unsupplied account links as real.
5. Suggest3–5relevant hashtags if appropriate. Call create_document (type "captions", skill "generate-social-media-content"). Draft only, never claim publication or scheduling. Offer the Lyric Video skill or a promo video next.`,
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
    starter: "Make a lyric video for my hook. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: a short kinetic lyric video.
1. Ask for the exact lyric section (hook/verse), artist name, release date, format (portrait default), vibe.
2. Split lyrics into lines of 2–7 words; time each 1.5–4s to match delivery (ask for rough timings if they have them).
3. When create_video is available on the artist's route, call it: title, format, style matching the vibe, artist, scenes = lyric lines, cta like "Out now" only if they gave a date.
4. When create_video is not available (free route), call create_document (type "doc", skill "create-lyric-video") with the timed lyric-line storyboard instead, and say plainly that video rendering is not available on the free plan. Never claim a video was previewed, rendered or saved when it was not.
5. Next steps point to the app UI (open the video in the Library to render the MP4, or upgrade for in-chat rendering), never to internal tool or function names.`,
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
    starter: "Write a music video treatment for my song. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: a treatment someone can shoot.
1. Ask song meaning, mood, budget, references, locations available, constraints.
2. Concept + one-line logline + visual style.
3. Scene breakdown mapped to song sections: shots, action, lighting, performance vs. narrative.
4. Production: locations, props, wardrobe, cast/extras, shot list, schedule, budget tier.
5. Call create_document (type "video_concept"). Offer a teaser via the Lyric Video skill.`,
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
    starter: "Get my music video ready for YouTube: title, description, tags, thumbnail brief, and a premiere plan. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: a truthful upload-kit draft for the actual video type.
1. Preserve supplied title, artist, duration, video type and status. A visualizer is not automatically an Official Music Video. Unknown file, thumbnail, credits, links, rights, audience classification or channel status remain unknown, not missing or absent. No account facts for separate cases.
2. Draft title and description using only supplied facts; no invented URLs, lyrics, releases or collaborators. Audience made-for-kids classification is the artist's unresolved decision, never a default. Use placeholders for unknown optional details, not false content.
3. Verify current applicable platform sources before asserting upload specs, limits, eligibility or feature requirements. Do not invent thumbnail dimensions, tag/hashtag limits or chapter/end-screen/card availability. An8-second item does not inherit every long-form feature.
4. Separate possible optional improvements (thumbnail, links, premiere, playlist, credits where applicable) from source-verified upload requirements. Do not make all unknowns complete-before-upload gates. Do not recommend a publish/schedule action as already approved by a draft request.
5. Call create_document (type "checklist", skill "upload-music-video-to-youtube"). No account sign-in, upload, scheduling, publishing or other external changes for draft-only work.`,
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
    starter: "Audit my social media engagement. I'll paste my recent post numbers. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: an honest audit with next steps.
1. Use only this sample's supplied platform numbers and confirmed goal. If it is fictional, synthetic or a separate client, do not fill its identity, genre, goals or bottleneck from the account profile. Ask for missing inputs only when needed.
2. Compute engagement rates with explicit numerators, denominator, unit and period. Per-post audience rates, per-video view rates and monthly total rates are different; never call an average a monthly total. Do not rank platforms by mismatched denominators or infer reach from followers.
3. Without per-post rows, top/bottom content, format/topic/time effects and causes are unknown. Without two dated snapshots, growth is unknown. State that rather than inventing a ranking or trend.
4. Offer optional measurement experiments tied to missing evidence, with metrics to record. Do not claim Reels outperform Feed, Shorts convert better/cheaper, or any format is a proven winner without supplied evidence or a current cited source. A suggested cadence is an untested proposal, not a benchmark or prediction. Do not force five recommendations when only one or two are grounded.
5. Call create_document (type "doc", skill "analyze-social-media-engagement"). Separate supplied data, calculated results, unknowns and optional hypotheses. Never add an unsupported claim then assert that no benchmarks were invented.`,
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
    guardrails: ["Describes designs — image generation isn't part of this tool yet", "Flags trademark and lyric/artwork rights"],
    tools: ["create_document"],
    starter: "Plan my merch line and write design briefs. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: the requested merch design brief with honest economics.
1. Preserve requested item count, materials, colors, exact words and exclusions. One tote does not become a3–5item product line. Unknown audience, demand, preorder data, vendor, price, rights or available cash remain unknown. A budget ceiling is not available cash.
2. Design choices may be optional proposals, not existing brand facts. Do not invent unit costs, sales volumes, profit forecasts or demand. Mark rights and trademark clearance unknown, never verified by originality alone. No image generation or purchases unless separately requested and authorized.
3. An empty margin worksheet keeps all unknown inputs blank. Separate per-unit costs from batch/setup costs and quantity: landed unit cost = variable unit cost + allocated batch costs/quantity. Unknown quantity prevents a unit-cost total. Include tax/duties, shipping/packaging, selling/payment fees and returns as applicable unknowns; distinguish gross margin from contribution and profit.
4. Do not make known retail price, demand or final cost a prerequisite for requesting a vendor quote. Proposed research steps are not performed actions. No vendor accounts, sends, uploads, production or spending for draft-only work.
5. Call create_document (type "plan", skill "create-merch-designs"). Never recommend a nonexistent Export to Canva control or imply a design brief is a generated print-ready image.`,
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
    starter: "Set up print-on-demand merch for me. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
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
    playbook: `Goal: scoped playlist research or drafts, never guaranteed placement.
1. Preserve supplied genre, mood, release status and links; unknown ISRC, schedule, rights or assets remain unknown, not none. A draft-only no-search request saves readiness questions without searching, contacting, CRM writes or playlist changes. No account facts for a separate case.
2. Distinguish collaborative-access playlists, independent curators and platform editorial. Do not say every public collaborative playlist lets anyone add tracks, or that pre-save establishes editorial eligibility. Access, permissions, current deadlines and feature rules need current official sources for the selected platform.
3. Preliminary directory research does not universally require mastered audio, live release, ISRC, confirmed distribution, EPK or a fixed number of comparable artists. Mark only the inputs the requested next step actually needs. Do not invent eligibility gates or set an unknown pitch budget to zero.
4. When search is requested, name only actual returned records, verify fit/activity/submission route, and retain uncertainty. No invented curator names, links, fees, placements or guarantees. Draft pitches are not sent, and paid placement or bot-risk claims must match applicable verified terms rather than an unsourced universal rule.
5. Call create_document (type "target_list", skill "add-music-to-collaborative-playlist"). Keep optional future research/pitching separate from completed work; user-approved scope is required before contacts, accounts, sends, payments or playlist changes.`,
  },
  /* -------------------------------- Meta ------------------------------- */
  {
    slug: "build-an-agent",
    icon: "robot",
    desk: "main",
    tagline: "Spin up your own sub-agent for a project — with its own tools and memory.",
    minutes: 10,
    deliverables: ["Agent spec: mission, tools, guardrails", "A new team (sub-agent) in your workspace", "Starter prompts for the new agent"],
    inputs: ["The project (tour, album, brand deal, label)", "What success looks like", "Which tools it should lean on"],
    steps: ["Define the mission", "Choose its tool set", "Create the team", "Hand off starter prompts"],
    guardrails: ["Sub-agents only use tools your account has unlocked"],
    tools: ["create_sub_agent", "create_document"],
    starter: "Build me a sub-agent for a specific project. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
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
    tagline: "Turn your workflow into a tool you can reuse, share, or sell.",
    minutes: 20,
    deliverables: ["A complete SKILL.md (name, description, playbook)", "Inputs, steps, and guardrails", "Packaging notes for Claude and other AI harnesses"],
    inputs: ["The workflow you repeat (step by step)", "What a great result looks like", "Mistakes to avoid"],
    steps: ["Interview you on the workflow", "Structure it into a playbook", "Add guardrails", "Deliver a SKILL.md"],
    guardrails: ["Keeps your private data out of the published tool"],
    tools: ["create_document"],
    starter: "Help me turn one of my workflows into a reusable AI tool. Use what you already know about me, start working, and ask only what you're missing, one question at a time.",
    playbook: `Goal: a scoped, testable reusable workflow draft, not an installation claim.
1. Preserve supplied workflow, inputs, output, quality bar and failure modes. Respect a plain-text-only request instead of imposing packaging. Otherwise write portable SKILL.md with lowercase-hyphenated name and description frontmatter, Goal, Ask first, Steps, Deliverable and Never sections.
2. For numeric workflows, validate finite nonnegative inputs and required name/value pairs. Missing task estimates are unknown, never silently discarded or zeroed. Reject invalid negative/time inputs and ask only for the correction needed. Make priority assumptions explicit and overridable.
3. Never automatically split an indivisible task: splitting needs supplied permission; mark a permitted partial allocation unfinished. Proposed time allocations do not change original estimates. Include a worked example plus missing/invalid/zero and over-capacity cases, checking arithmetic exactly within permitted tools.
4. Strip personal data and secrets. Distinguish a saved document from installed instructions, persistent memory, custom tools, account entitlements or background automation. Packaging instructions need a verified target harness/version; do not promise universal compatibility.
5. Call create_document (type "doc", skill "build-a-skill") with the actual requested workflow. Final reply names the save accurately; never claim no tools were used after creating a document. No installs, account changes or external actions without their own approval.`,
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

