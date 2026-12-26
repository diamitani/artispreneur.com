# Changelog

## 2026-12-26 - Private contracts and uploads stay off shared models

**What changed**
- Without the artist's own AI key: chat refuses messages with uploads or a pasted contract, and doesn't offer document or connected-app tools; contract AI review and drafting, upload OCR, and site-key audio transcription and tagging are off.
- Ordinary Artie chat is unchanged. Own-key users are unchanged. `SHARED_PRIVATE_HOLD=off` lifts it.

## 2026-12-26 - Roster workspace for managers and labels (built, switched off)

**What changed**
- Managers can create a roster, invite artists by link and see one ranked list of what each artist needs to fix: royalty deadlines, splits that don't total 100%, missing ISRC codes, unsigned splits and contracts. Each item has a message to copy, and the list downloads as a spreadsheet. It replaces the read-only `/app/label-os` page, which nobody could reach.
- Artists choose what to share when they accept (songs and splits, royalty gaps, contract status). Nothing is pre-ticked. They can change it or leave in Settings. Records they didn't share are never read, and the platform sends no email.
- Ask Artie (`get_roster`) and MCP (`list_roster`) can read the roster. Both appear only while the feature is on, so the published 27-tool MCP list is unchanged.
- `/for-managers` is rebuilt, with a check visitors can run on one of their own songs. It and `/pricing` follow the switches, so neither offers something that isn't live.
- Label seat checkout ($25 per artist seat, 5 to 50 seats) is built behind its own switch. The Stripe webhook now records the number of seats bought; before, it always saved 1.
- Plan package: `docs/pop-2026-12-26/`.

**Waiting for Patrick**
- Migration `073_roster_invites.sql` is **not applied**.
- `ROSTER_WORKSPACE_ENABLED` and `LABEL_CHECKOUT_ENABLED` are off. Steps: `docs/pop-2026-12-26/J-build-guide.md`, phase 3.

## 2026-12-26 - Keep the IRS EIN letter in the artist's account

**What changed**
- `/app/ein` now takes the IRS confirmation letter (PDF). It is saved to the artist's private Files, linked to the EIN record, marks step 1 done, and can be downloaded and printed. Migration 072.

## 2026-12-26 - Submit your song to playlists, radio and blogs

**What changed**
- New `/app/submit`: name a song and listening link, pick outlets from the directory, find the outlet's submission page, or review and send a pitch email. Nothing goes out without the artist's tap. Status is tracked per outlet.
- Web forms are not filled automatically yet; the artist submits on the outlet's page and marks it.
- Migration 071 adds outlet and song columns to `artist_submissions`.

## 2026-12-26 - Get booked: email venues near you

**What changed**
- New `/app/booking`: venues with an email in your city and state, a target list, and a three-email sequence you read and send one at a time (your connected mailbox, or your own email app). Replies, bookings and follow-up dates are tracked.
- Migration 070 `booking_sends` stops any step going out twice.

## 2026-12-26 - EIN is step one, and it is tracked

**What changed**
- New `/app/ein`: start on the IRS site, mark "I got my EIN", optionally keep the number encrypted. The SSN is only ever typed on the IRS site.
- EIN is step 1 of the artist roadmap (Home checklist and Artie), the new-account checklist, and the top card on App Home until done.
- New table `artist_ein` (migration 073): who started, who says they have it, when. Signed-in /official ticks are copied into it. The admin console lists it.

## 2026-12-26 - MCP: key sheet and song registrations

**What changed**
- Two signed-in tools on /mcp and /mcp/account: `list_song_registrations` (key sheet and recorded PRO work IDs) and `record_song_registration` (save the ID ASCAP or BMI gave the artist). Neither files anything. Server version 1.4.0; Claude plugin files regenerated.

## 2026-12-26 - Home: Get your EPK under EIN setup

**What changed**
- "Get your EPK" (three steps, then the three real examples) replaces the examples section and sits directly under EIN setup. Its main button builds an EPK free in the account, which is how the live builder already works.
- Removed the duplicate lower EPK price block and the three-step list. FAQ and price notes now say the in-account builder is free and artistepks.com sells packages.
- New home section and a "For labels, managers and businesses" block on /developers about using Artispreneur from your own AI chat.

## 2026-12-26 - Song registration and artist key sheet

**What changed**
- New page Catalog > Song registration (`/app/catalog/registration`): per-song details to copy, a link to ASCAP or BMI, and a place to save the work ID. The artist files on the PRO's site; nothing is filed or verified by Artispreneur and no PRO password is asked for.
- The artist's key sheet (name, PRO, IPI, publisher, registered songs) is on the same page and downloads as CSV.
- Admin console shows artists with an EPK, artists who say they are in a PRO, and recorded song registrations.

## 2026-12-26 - EIN setup is the first step

**What changed**
- Home: a "Get your EIN first" section sits right under the hero, before the press kit examples, with the EIN, P.R.O. and song-registration order.
- New accounts: the finish-setup checklist lists free EIN setup first, and its main button is "Get my EIN first" (EPK signups still go to the EPK builder).
- App home: accounts with at most one roadmap step done see the Get Official card at the top.

## 2026-12-26 - Artie answers questions on free accounts again

**What changed**
- Free signed-in chat now starts on the $0 NVIDIA model on the AI Gateway (`nvidia/nemotron-3.5-lightning-free`). The full agent prompt is about 19,000 tokens and Groq's free tier allows 8,000 a minute, so every substantive question failed. Groq and OpenRouter stay as fallbacks. Turns with uploads or contract/split material are not sent to the new provider.
- A question ("what should I do... find me three venues?") is answered in chat. It no longer gets turned into a saved release-plan file.
- When an artist asks for venues, radio, playlists and similar, the directory is searched first and the answer uses those listings only.

## 2026-12-24 (later) - Artie goes from 2 skills to 40; first Artie tool; five tables restored

**What changed**
- Artie planned from 2 skills (artist bio, release plan). Migration `067_artie_worker_skills.sql` adds the 37 artist-facing playbook skills the agents Worker runs (EIN, LLC, PRO registration, split sheets, contracts, budgets, outreach, PR, brand, merch, release, royalties and more). Each row's `spec.worker` names the Worker agent and skill that run it.
- The playbook text is not copied into the database. `lib/artie/worker-playbooks.generated.ts` holds it, and Artie uses it when it drafts in the app. `cloudflare/agents/` stays the one source. Both files come from `npm run artie:skills:build`, and a test fails if either goes stale.
- **First Artie tool.** `lib/artie/tools.ts` adds read-only tools a skill runs before Artie drafts. The first is `search_directory`, over the industry directory, with contacts only for artists with the directory unlock. Migration `068_artie_tool_skills.sql` turns on the Industry Contact Finder (`directory-search`) with it, so target lists come from real listings instead of the model. On the Worker, that skill is still `needs-tools`, so it always drafts in the app.
- Left out on purpose: the other `needs-tools` skills (they need write, upload or audio tools that aren't built), the 42 label-team staff agents, the EPK builder's internal stages and the owner-facing HubSpot agent.
- Artie sends a skill to the Worker from its `spec.worker`, which is checked to be two slug-shaped strings or nothing. This is still controlled by `ARTIE_VIA_AGENTS_WORKER`.
- Migration `066_restore_archived_tables.sql`: a database cleanup had moved 22 tables into an `archive` schema. Five of them are used by live functions that look in `public`, so these were broken: promo codes (`redeem_code`, e.g. FIRSTEPK), the credit wallet, daily token budgets and portal-runner secret access. The migration moves those five back, rows included.

**Applied to production (2026-12-24, at Patrick's request)**
- `066` and `067`. Verified: Artie has 39 enabled skills, the five tables are back in `public` with their rows, and `redeem_code` runs again without using up a code.
- `068` is applied after this merges (the code that runs its tool ships with it).

## 2026-12-24 - CI green again; contract skills can run on the one agent runtime

**What changed**
- Fixed the red CI on `main` (every push since the product pages): `/products` was missing from the vanity reserved list, so the route test failed and stopped the rest of `npm test` from running. `products` is now reserved.
- CI now runs the tests with `npm run test:each` (`scripts/test-each.mjs`): the same test list as `npm test`, but every step runs even after one fails and the summary names each failure. Before, the first failure hid every later test.
- The three contract skills in the harness (music contract, music license, split sheet) can now run on the Cloudflare agents Worker's Contracts Agent, where they are playbook skills. Like the other Worker routes, nothing changes until `CF_AGENTS_WORKER_AGENTS` lists `contracts-agent` (see `cloudflare/DEPLOY.md`); a Worker failure still falls back to the in-app draft.
- New test: every harness skill must have a Worker route, so a new harness agent can't be stuck on the in-app path.
- The browser runner test no longer fails during cleanup (it deleted Chromium's profile folder while Chromium was still writing to it).

**Not changed**
- No database changes, no deploys, no flags switched.

## 2026-12-16 to 2026-12-23 - Catch-up (from the merged commits; these shipped without changelog entries)

- **Artie:** booking follow-up as a draft-only job, led on the homepage (Dec 23); Exa web search for the core agent and Groq as the default free-pool fallback (Dec 20).
- **Business registration:** flagship EIN and P.R.O. wizard with a marketplace order desk, guided setup with zero data entry, "Get your EIN" homepage CTAs (Dec 20).
- **Directory and talent index:** music talent index with workbook importer and agent endpoint; talent-index artist profiles with "claim this listing"; a unified artist portal with a compact industry directory; completeness-first artist order; follower-first card subtitles and image enrichment (Dec 20-21).
- **Homepage and pages:** next-version landing page with the EPK video and examples, product pages, tab explorer with the Artist Shop marketplace, interactive `/investors` pre-seed presentation, crawler discovery files (Dec 20-23).
- **Internal:** build-team org (14 role specs, 6 squads) with a Master agent, skill upload zone and memory (Dec 18); `shop` reserved as a route segment (Dec 21).
- **Known issue:** the `products` route segment was not reserved, which turned CI red on every main push from PR #501 (product pages) onward (fixed in the entry above).

## 2026-12-15 (cleanup) - One agent path, one form-filling path, API-key setup guide

**What changed**
- Removed old, broken and unused files so there is one way to do each job: the 33 MB `archive/`, `.sprint/`, the second "Agent Studio" Worker (`apps/data-api`, `lib/studio`), the LangChain and Grok pilot agents, the intent router, old agent copies (`agents/agents`, `agents/label-team`, `artispreneur-epk-agent/`, `plugins/`), the Python IRS EIN bot that asked for SSNs, ~60 unused components and scripts, and tests that could no longer run.
- The one agent runtime is the Cloudflare Worker in `cloudflare/`; Ask Artie chat, tool calling, A2A and MCP stay in the Next app. Downloads now ship the Cloudflare agent packages.
- Reading official pages (IRS, BMI, ASCAP) now falls back to Firecrawl, then Apify, when a site blocks a plain fetch, and says which tool read it. `/api/health` shows which automation tools are switched on (true/false only).
- The portal runner (Playwright on Cloudflare Browser Run) is the one form-filling path for BMI, ASCAP, IRS EIN and state LLC sign-ups. A new test drives a real headless browser through the BMI plan and proves it fills every field, stops before submit, and submits only after the artist confirms.
- The EIN checklist now quotes the IRS online-tool hours, the 1-EIN-per-day limit and the 15-minute timeout only when it read them on the IRS page.
- New beginner guide `docs/automation-setup.md`: how to get the Firecrawl, Apify, Composio and Cloudflare keys and where to put them.

**Known issues**
- No portal template has a recorded live run yet, so the runner refuses them until one is verified (see the guide).
- The IRS blocks many cloud servers; if it refuses the cloud browser the artist applies in their own browser with the checklist.
- The old Agent Studio Worker may still be deployed on Cloudflare; deleting the code does not take it down.

## 2026-12-15 (later) - Streaming-link import: confirm works, whole albums and artist profiles

**What changed**
- Fixed: confirming a link that matches a track already in the catalogue did nothing. It now adds the platform link and platform id to that track and fills empty cover art, length, ISRC and release date. Title, genre, status and rights are never changed. The confirm step is a single button (no separate tick box), and the catalogue list reloads after an import.
- New: paste a Spotify album, artist profile or playlist, or an Apple Music album or artist page. Every track is listed with New / In catalog / Check first, pre-ticked where it is safe; the artist unticks what they don't want and imports in one click. Repeat listings (single + album + deluxe) are folded together, compilations by other artists are left out, and re-running the same import adds nothing.
- Apple Music imports carry genre, release date, track and disc numbers and full-size art. Spotify uses the official Web API when SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET are set (full discography, ISRC, UPC, label); without keys it reads Spotify's public page.
- Single Apple Music song links now resolve through Apple's lookup (they used to fail on a redirect), and song links inside an album are no longer mistaken for the album.

**Known issues**
- Without Spotify keys an artist profile lists its top 10 tracks only; the preview says so and suggests pasting each album link.
- YouTube channels/playlists and SoundCloud profiles still import one track at a time.
- Imports are metadata only: no audio, rights or royalties verified.

## 2026-12-15 - Catalogue deep scan: sound, frequency (Hz), loudness, lyrics and music videos

**What changed**
- New "Run deep scan" on every catalogue track, automatic after each upload, and "Deep scan N tracks" for the whole catalogue. It reads the full file, audio or music video (MP3, WAV, FLAC, AIFF, M4A, OGG, MP4, MOV, WEBM), through ffmpeg.
- Measures tempo (with half/double readings), key + Camelot code, tuning (A4 in Hz, flags 432 Hz), the low-end/808 frequency and dominant frequency in Hz with the nearest note, brightness and roll-off, energy per frequency band, peak, crest factor, dynamic range, and EBU R128 loudness (integrated LUFS, loudness range, true peak). Video resolution, fps and codec are recorded.
- Lyrics are transcribed from the artist's recording (their own OpenAI/Groq key, else the site's Groq or OpenAI key), cleaned of speech-to-text hallucinations, saved on the track as a draft (only when the lyrics field is empty) and as a lyric sheet in Files, with language, an explicit-word check and synced .lrc download.
- Working-filename titles ("Final_Mix_v3", "IMG_4421") are replaced by the file's own title tag or the sung hook; the old title is kept and the source recorded. Titles, BPM, key, genre and lyrics the artist typed are never overwritten.
- AI genre / mood / theme / sync-use suggestions from the lyrics and measured features, limited to the DSP genre list and labelled as suggestions until the artist accepts them.

**Known issues**
- Needs GROQ_API_KEY or OPENAI_API_KEY (or an artist key) for lyrics; without one the scan says speech-to-text is not set up and writes no lyrics.
- Scans run inside the 60-second function limit; very long files may need a rerun.

## 2026-12-15 - Shared AI hold removed

**What changed**
- Removed the "shared AI is paused" privacy hold (added 2026-12-14, 46a9021) at the owner's request. Chat, Artie, agent runs, contract AI (analyze, generate, draft), the agent-jobs tool bridge, attachment reading, the public preview and the router API run again as before the hold, including on the shared model for artists without their own key.
- Deleted `lib/ai/shared-model-hold.ts` and its two test files. The EPK signup handoff from the same commit is kept.

**Known issues**
- Artist data (including private contracts) goes to the shared model provider again whenever an artist has no key of their own. That was the reason the hold was added; the owner chose to remove it.

## 2026-12-15 - A2A agent cards and inbound tasks (off by default)

**What changed**
- Other AI agents can now discover and call Artispreneur agents using the open A2A (Agent2Agent) protocol 1.0. `GET /a2a/agents` lists the agents, `GET /a2a/agents/<agent>/agent-card.json` is each agent's public card, and `POST /a2a/agents/<agent>` takes `SendMessage` and `GetTask` calls (JSON-RPC).
- It is a thin layer over the existing run harness, so plans, free previews, token budgets, verification receipts and the Cloudflare Worker routing behave exactly as in the app. No second agent runtime was added.
- Today it exposes only what the harness can run: Brand Strategist (artist bio) and Content Producer (social content pack, video treatment). New runnable skills appear automatically.
- Callers sign in with the artist's own access token. Output is always a draft: a remote agent cannot approve, send, file or publish anything, and the receipt says a person has not reviewed it.
- Off unless `A2A_ENABLED=true` and `ARTISPRENEUR_HARNESS_ENABLED=true`. Not enabled in production; that waits for Patrick.

**Known issues**
- No streaming, push notifications, task cancel or follow-up messages (runs are single-pass); the cards say so. Outbound team handoffs (our agents calling other A2A agents) and long jobs are the next phases.
- Free-plan artists can use A2A (decided 2026-12-15): access is whatever the harness already allows, so free skills run for any signed-in artist and paid skills follow the same plan and preview rules as in the app.

## 2026-12-11 (evening) - Artie finishes multi-step jobs, free models repaired, campaign pages, installable app

**What changed**
- Multi-step requests now complete end to end: a request like "research curators, then save a tracking sheet" routes to the full agent loop, runs both steps and saves the file, instead of stopping after one document. Verified live with the exact two-step repro.
- Skill routing is now decided by a classifier that reads every skill's description; the old keyword match (which shipped a Release plan for a playlist-curator request) only serves single-step messages, and never runs when the classifier is unreachable.
- Repaired the free model chain: two of the three free model IDs were retired or erroring (all free-tier Artie runs were failing). The chain now leads with models verified answering today.
- A run that hits its step limit with nothing written now gets one final text-only step to answer, instead of ending in silence.
- Five campaign landing pages: /release-campaign, /all-access, /epk-builder, /directory-download and the first four Artist Shop department pages (/artist-shop/d/studio, contracts, legal-entity, finance). Every claim is labeled Live or Planned, campaign UTM tags carry through to signup, and views and CTA taps are measured.
- The site is installable as an app (PWA): manifest, home-screen icons, an install prompt on marketing pages, and the iOS Add-to-Home-Screen path. The service worker caches only static build assets - chat, account and signed-in pages are never cached (verified against a signed-in session).

**Known issues**
- First-signup intake page crashed once in three test signups (client-side, intermittent); the two signups since tonight's fixes were clean. Watch-only.
- Studio agents run only on paid plans, so the QA sweep could not exercise them with free accounts.
- Tier 5 integration checks remain on hold pending a scoped QA connection decision.
- Each push still builds twice on the primary Vercel project (duplicate same-SHA deployments) - build spend to fix.
- The standing GitHub release token is still the classic broad-scope one; the fine-grained repo-only replacement is pending.

## 2026-12-11 - Homepage checklist stays clear, analytics get consent, mobile chat fixed

**What changed**
- The sticky signup bar no longer covers the artist readiness checklist: it hides while the checklist is on screen and returns after. Verified live at phone, tablet and desktop widths.
- Analytics consent: the public site now asks before loading Microsoft Clarity. Accept turns it on, Decline keeps it off, and Cookie settings in the footer changes the choice later. Login, signup, billing, intake and all signed-in pages never send analytics requests. Verified live, including decline and revoke.
- Mobile chat on phones: the keyboard no longer floats the composer over messages (the layout viewport now resizes with the keyboard), and the page can no longer pan sideways, which had clipped the left edge of Artie's replies. iPhone keyboard behavior gets its final confirmation on a real device.
- The data service's automated check is green again. Studio agent prompts are byte-for-byte what they were - the fix pins the production variant of two skills whose newer text is still gated to preview.
- Morning release: the artist readiness checklist is live on the homepage (four checkboxes, tap to check off; checks currently reset on reload) and the EPK PDF export route is deployed.

**Known issues**
- Artie stalling mid-run until nudged (reported from Pat's phone): not yet reproduced in three QA runs. Top of the agent-runtime sweep.
- Fresh signed-in production EPK PDF export still outstanding; the export was verified locally on a synthetic kit.
- The full-app verification sweep (every page, skill, tool call and workflow as a real user) is in progress.
- Each push currently builds twice on the primary Vercel project (duplicate same-SHA deployments) - flagged as build spend to fix.
- The standing GitHub release token is a classic broad-scope token; a repo-only fine-grained replacement is being set up.


## 2026-12-07 - EIN chat copy stays accurate

**What changed**
- Artie no longer tells artists to log in to an IRS account for the EIN, and no longer promises the EIN is issued immediately.

## 2026-12-07 - Contract reviews read like a teammate

**What changed**
- Contract reviews now use short paragraphs instead of tables, end with one next step instead of a menu, and always carry the attorney-review line.

## 2026-12-07 - Artie files the EIN with you

**What changed**
- Artie no longer says he won't do the EIN. He plans it on the portal runner, you watch it in live view, type your own SSN yourself, and confirm before anything is submitted.

## 2026-12-07 - Artie works like a collaborator, contracts included

**What changed**
- Artie now narrates what he is doing, takes the task on himself, shows the result and offers the next step, instead of running a question form.
- Contract chats: Artie asks only for the contract text first, then reads it, explains the clauses and flags red flags with quoted lines. Known profile facts are never re-asked.
- EPK chats: Artie no longer lists the required details as three questions; missing items are marked pending and he asks only for the booking email.

## 2026-12-07 - Artie stops re-confirming what the profile shows

**What changed**
- Artie now treats a city in the profile as the state too, and no longer asks the artist to confirm location, name, genre or goals the profile already shows.

## 2026-12-07 - Artie works like a co-worker

**What changed**
- New "Work like a co-worker" rules in Artie's prompt: one question at a time, never re-ask what the profile or chat already answers, act first and show the draft, short natural replies.
- Starter prompts no longer tell Artie to "ask me X, Y and Z first". They tell him to use what he knows and ask only what is missing.
- EPK flow: audience and art direction are picked from the profile and stated in one line instead of asked. Intake asks for one missing item at a time, not a list.
- Filing and legal flows still ask one fact at a time and still keep the final review before anything is submitted.

## 2026-12-07 - LLC filing plans for every state, and more state fees confirmed

**What changed**
- New runner purpose `llc_formation` with destination `state-sos`. It builds a reviewed plan on the chosen state's own filing site, from `lib/llc/states.ts`. The plan pauses for login, review and payment. The artist pays the state and confirms before submit. Templates are label-based and marked unverified.
- Artie's LLC playbook now carries the state table (portal, route, fee as of the check date) and can prepare the plan after the filing-plan document is saved and the artist says yes. Mail-only states do not get a portal run.
- State fees now read from official pages: IN $75 (electronic, per statute), MI $50, MO $50, NJ $100, NM $50, SD $150, UT $59. SC is still unconfirmed.
- The runner stays off in production until a browser backend is configured.

## 2026-12-07 - LLC formation directory for all 50 states + DC

**What changed**
- New `lib/llc/states.ts`: each state's filing agency, official portal, fee and filing route (online, online upload, or mail), read from state pages on 2026-12-07.
- One sub-skill per state under `agents/skills/create-llc/states/<code>/SKILL.md`. Each stops before submit and before any state fee.
- Fees not read from an official page are left empty and shown as "verify on the state site". Nebraska (online filing paused by the state) and Maine (paper form only found) are marked mail only.

## 2026-12-07 - EIN plan follows the IRS third-party rule

**What changed**
- The EIN portal plan no longer types the artist's SSN/ITIN. The IRS says the responsible party applies, and a third party needs a signed SS-4 and authorization on file (irs.gov EIN glossary). The artist now types their own number in the live browser, then confirms before submit as before.
- The plan note states the IRS 15-minute idle limit and the tool's hours (Taxpayer Advocate Service page, last updated Apr 22 2026).

## 2026-12-07 - LLC playbook now saves its deliverables

**What changed**
- Found in the claims audit: asking Artie for an LLC plan answered in chat only and saved nothing, though the playbook lists a filing plan, an operating agreement outline and a post-filing checklist.
- The LLC playbook is now a document skill: once the state and solo-or-partners answers are in, Artie saves ONE document to the Library with all three sections (filing plan for your state, operating agreement outline, post-filing checklist) plus an unknowns list. Fees stay "verify on the state site"; nothing is claimed as filed.
- Playbook card copy updated to say the three items are saved in one document.

## 2026-12-07 - Intake answers no longer leak between accounts; Artie tip no longer covers the mobile hero

**What changed**
- Found in the new-user audit: a brand-new account on a browser used before was greeted with the previous person's intake answers, and would have saved them. Browser-saved answers are now adopted by a signed-in account only when that visitor started sign-up from the intake. Otherwise the account starts empty (or loads its own saved answers).
- The Artie tip card on phones now sits at the bottom of the screen instead of over the top of the page, so it no longer hides the hero headline.

## 2026-12-07 - Contract review wait copy, prod tables applied

**What changed**
- Contract review now says it takes "about a minute" (measured 60-70s on the free pool), not "half a minute".
- Applied to the production database (additive only, `create if not exists` / `add column if not exists`): migration 040 (signup attribution columns on profiles), 044 computer_paid_meter (computer_credit_tasks), and 049 stagecraft (venues, venue_blocked_dates, venue_bookings, stagecraft_waitlist). Verified after: all five tables exist, 7 entry_* columns exist, profiles (62) and directory (53,612) row counts unchanged.

## 2026-12-07 - Contract analysis and drafting work again on the free plan

**What changed**
- Found in the claims audit: "Analyze with AI" on /app/contracts/review failed every time for a free-plan member ("Artie couldn't analyze that right now"). It called the paid AI gateway only, with no fallback.
- Contract analysis and drafting now use the free model pool for free-plan members (never the paid gateway) and try the next model if one fails. Paid tiers try the gateway first, then the free pool.

## 2026-12-07 - Homepage architecture rebuilt from Pat's landing design

**What changed**
- Hero: "You make the music. Artispreneur handles the business." with one primary CTA (Start free) and Browse products. The film stays.
- New order: hero, proof strip, back office (workspace + Artie), pick a first goal, Products tabs, how it works with a split-sheet try-it, then MCP/agent, marketplace, directory, academy, example EPKs, signup, FAQ, final CTA.
- Removed the duplicate Features cards. The header Features link now points to Products.
- Not carried over from the design because they are unverified: ChatGPT plugin and Claude connector directory listings, "no card needed", "set up in minutes", the invented demo catalogue, roster view for labels.

## 2026-12-07 - Follow line in the site and email footers, followers campaign tag

**What changed**
- Site footer and the email footer template now say "Follow @theartispreneur for a daily music business lesson" with Instagram, TikTok and LinkedIn links (`lib/social.ts`).
- `utm_campaign=60day_followers` is now a recognized campaign, so landing attribution keeps it (utm_source and utm_medium=social were already kept). Profile-row storage at signup still needs migration 040 applied by hand; the 60day_followers value is added to its check list.

## 2026-12-05 - Homepage: products section with tabs and example EPKs

**What changed**
- The "Your business, handled" cards are replaced by a Products section with tabs: EPK, Contracts, Catalogue, Business registration, PRO registration, Royalties & finance. Each tab shows the real playbooks (name, price, what you get) and a link to the matching page. The EPK tab also shows the three real example EPKs.
- Data lives in `lib/home-products.ts`. `tests/home-products.test.ts` fails if a playbook slug stops existing.

## 2026-12-05 - Homepage strip lists only what the product does

**What changed**
- The strip under the hero no longer names Spotify, Apple Music, YouTube, SoundCloud or "Live Venues" as if they were integrations. Checked against the code: those four are only profile link fields, not connections. It now reads: Streaming profile links, PRO registration, Sync briefs, Live venue directory, Gmail, Drive & Calendar, ChatGPT & Claude (MCP).

## 2026-12-05 - Homepage: strip moves to section two, Start / Run / Grow cards, one page per step

**What changed**
- The "built for independent artists" strip now sits right under the hero as section two.
- The old dark tools console section is replaced by three Start / Run / Grow cards. Each card opens its own page: `/journey/start`, `/journey/run`, `/journey/grow`, listing the real playbooks for that step.
- Cards and pages read from one file, `lib/journey.ts`, and `tests/journey.test.ts` fails if a playbook slug stops existing. `journey` is reserved so no artist can claim it as a profile URL.

## 2026-12-05 - Restyle: Ledgerly-style tokens, fonts and buttons on current main (no copy changes)

**What changed**
- Artispreneur red and gold (not teal) as the brand colors, with Ledgerly's Geist font, rounded cards and softer shadows, applied through the shared design tokens (`app/globals.css`, `tailwind.config.ts`), buttons and cards. Signed-in pages pick them up automatically.
- Homepage text, sections, header and footer are untouched. This replaces the stale full-redesign PR 324, which had rewritten homepage copy.

## 2026-12-04 - Redesign phase 1 (data layer), step 2: schema gate test

**What changed**
- New `tests/db-schema-gate.test.ts` fails if code reads a table (`.from("x")`) that is missing from the committed production snapshot. Five tables with written-but-unapplied migrations (044 and 049) are allowlisted until they are applied.
- Run it with `npx tsx tests/db-schema-gate.test.ts`. Refresh the snapshot first with `scripts/db-snapshot.mjs`.

## 2026-12-04 - Redesign phase 1 (data layer), step 1: production schema snapshot, generated types, drift report

**What changed**
- New `scripts/db-snapshot.mjs` reads production's table list and columns (read-only) and writes `docs/db/prod-schema.json`, `lib/db/prod-types.ts` (generated row types) and `docs/db/drift.md`.
- Drift today: 5 tables exist only in repo migrations (computer_credit_tasks, stagecraft_waitlist, venue_blocked_dates, venue_bookings, venues). 63 production tables have no repo migration.

**Not changed**
- No database changes. Applying the 5 missing tables stays a separate, reviewed step.

## 2026-12-04 - Fix: brand logo briefs no longer save invented prices or license grants

**What changed**
- The brand-logo brief check now rejects a draft that states dollar amounts (for example freelance rates) or grants a license ("royalty-free", "no fees"). The agent has to rewrite it to say costs and licensing must be confirmed at the source, then it saves.

**Why**
- Production rerun of QA ledger row 2 (Dec 4): the saved CIRCUIT brief claimed the assets were royalty-free and quoted $150-$500 designer rates, none of which the product can verify.

## 2026-12-04 - Fix: free chats no longer start on the tiny 1.7B model

**What changed**
- Simple-looking free-plan messages were routed first to a 1.7B-parameter model. It repeatedly ended tool turns (brand logo, brand guidelines) with no text, showing "The model stopped without a final answer". It is now the last fallback instead of the first choice; a larger free model answers first.

**Why**
- Production rerun of QA ledger rows 2 and 3 (Dec 4): both failures in the run logs were on that model; the same prompts completed on the larger free model.

## 2026-12-04 - Fix: brand logo and brand guidelines chats no longer end empty or quote unchecked prices

**What changed**
- Free-plan chats that start a single-document skill (brand logo, brand guidelines) could stop right after loading the playbook with no visible text and show "The model stopped without a final answer". The step after the playbook now has to reply in text: it asks the clarifying questions, or confirms the details it already has.
- The reply after the document is saved is now limited to what the saved document says. It no longer quotes font prices, license terms or names a trademark search site. It says licensing, cost and trademark clearance still need checking at the official source.

**Why**
- Production rerun of QA ledger rows 2 and 3 (Dec 4): the brand-logo run saved a clean document but the chat reply quoted an unchecked font price and a retired trademark search tool, and both skills intermittently ended with an empty reply on the first turn.

## 2026-12-04 - Agent web search: free multi-engine chain replaces the single Bing call

**What changed**
- The agent's `web_search` tool used to call one engine (Bing's RSS feed). It returned off-topic pages (a search for "BMI songwriter registration" came back as body-mass-index pages), the relevance check then threw them all away, and the agent reported search as broken. Bing's feed terms also limit it to personal, non-commercial use, so it is gone.
- Search now tries engines in order and stops at the first that returns relevant results: Brave Search API (optional free key), Tavily (optional free key), DuckDuckGo (no key), Wikipedia (no key, encyclopedic topics only).
- An engine that blocks or challenges us is skipped, never bypassed (honest User-Agent, no browser spoofing). If every engine fails, the tool says search is unavailable; if engines answer but nothing is relevant, it returns an empty result. Nothing is invented.
- The chat receipt now says which engine answered ("6 search results via Brave Search").

**Needs Pat**
- DuckDuckGo blocks server/datacenter traffic often (it did from the dev sandbox), so with no keys search may fall back to Wikipedia only. For reliable web search, add `BRAVE_SEARCH_API_KEY` (brave.com/search/api) and/or `TAVILY_API_KEY` (app.tavily.com, free monthly credits) in Vercel env vars. Both are optional and listed in `.env.example`.

**Verified**
- 9 new offline tests in `tests/research-tools.test.ts` (parsers, fall-through, bot-check handling, empty state, time budget, key never leaked). Typecheck and lint clean.
- Live run through the real SSRF-safe fetcher: DuckDuckGo was blocked, Wikipedia answered. Brave and Tavily are covered by tests against their documented response shapes but were not called live (no keys in this environment).

## 2026-12-03 - Agent workspace: stable on phones, honest upload errors, recent chats on first load

**What changed**
- Mobile layout no longer moves around: the chat had two nested scroll areas (the whole thread AND the messages list), so touch scrolling on a phone could drag the entire page, composer included. The thread now has one scroll area, and the composer stays pinned at the bottom with iPhone safe-area padding.
- Failed file uploads now say WHY. Attaching a Word, CSV or text file on the Free plan always failed at the server (by design: Free includes images and PDFs), but the composer only showed a bare red "failed". It now shows the reason, e.g. "Free can attach images and PDFs. Word, CSV and text files need All-Access or Pro."
- First load is useful: the empty chat now lists your recent conversations as tappable rows under the starter suggestions. This matters most on phones, where the chat-history sidebar is hidden.
- Long replies are faster: streaming markdown now re-parses only the paragraph still being written instead of the whole reply on every token (fenced code blocks are kept intact).
- Pat's own accounts (pat@gmail.com, artispreneur@gmail.com, pat@artispreneur.com, makeartispreneur@gmail.com, gptpat123@gmail.com) were on the Free tier of his own product, which is why uploads failed for him. They are now Pro (no charge; reversible in profiles.tier).

**Why**
- Pat (Dec 3): the agent workspace feels empty at first, shows raw markdown, is slow, can't upload files, and moves around on mobile; he wants a Gemini-app-like experience.

**Verified live (mobile viewport, signed-in QA account)**
- Empty state shows suggestions + recent chats; opening a recent chat works.
- PNG upload succeeds end to end (sign, storage PUT, verify); .txt on Free fails with the reason shown.
- A real streamed reply renders bold + bullet markdown correctly; composer stays pinned.


## 2026-12-03 - Video rendering is free again: open render queue replaces the paid key requirement

**What changed**
- The video tool's "Render MP4" button no longer needs a paid HeyGen key. Video projects now render through an open path: the site stores the project in a private Supabase bucket, a GitHub Actions worker in this repo renders it with the open-source hyperframes CLI (Apache-2.0), and the artist gets a signed download link when it finishes. Renders are asynchronous; the panel polls like before.
- HeyGen stays the renderer when a HEYGEN_API_KEY is set; the open queue is the default otherwise. Nothing is removed, so going back is one env var.
- No database migration: job state lives as JSON next to the project and MP4 in the bucket.
- Verified end to end before shipping: a real 7-second portrait MP4 rendered from the site's own composition builder with no keys, checked frame-by-frame (h264, 1080x1920).

**Why**
- Pat (Dec 3): use the open-source route for video rendering instead of paid render keys. OpenMontage (AGPL, agent-driven production pipeline) was evaluated and not wired in: the site's videos are HyperFrames compositions, and HyperFrames' own renderer is the matching open-source piece.


## 2026-12-03 - Fix: mobile hamburger menu scrolls, every link reachable

**What changed**
- The site header's mobile/tablet menu listed 16 links in a panel with no scrolling. On a phone the panel ran past the bottom of the screen and the sticky header never moves, so the last links (Press & MCP, Log in) were unreachable. The panel now caps at the viewport height and scrolls inside itself, so every link in the menu can be reached on any phone.
- Verified live before the fix with a scripted browser at phone (390px) and tablet (820px) widths: menu opened and navigated, but the panel bottom sat ~94px below a phone's screen edge.


## 2026-12-02 - Fix: unpublishing an artist site now takes it down immediately

**What changed**
- After the artist-website launch, unpublishing left the public page serving. The publish-state read inside /sites/<slug> was frozen at whatever the first lookup returned, so the snapshot kept serving long after the flag flipped. The lookup now opts out of fetch caching and the response itself is no-store: publish goes live, unpublish takes it down, right away.
- Verified live: publish → 200, unpublish → immediate 404, republish → 200, final unpublish → 404.

## 2026-12-02 - Artist Website: publish an EPK as a live one-page site (#298)

**What changed**
- New **Artist Website** template in the EPK builder: section order stats → about → gallery → music → listen → social → facts, booking-style copy ("Book <name>"), gold accent. It renders from the same questions/profile as every other EPK template.
- **Publish as live site** button in the EPK dashboard (next to Download HTML). One click puts the generated page live at artispreneur.com/sites/<artist-slug>; the slug comes from the artist name or a custom choice, and the dashboard shows the live link. Unpublish takes it down any time.
- The live page is a sanitized snapshot of the real generated HTML (no scripts, no inline handlers, web-safe links only) served with a locking CSP. No database change: publish state lives inside the saved EPK package.
- One slug, one site across all artists; `/sites` is reserved so no artist profile vanity slug can shadow it.

**Why**
- Pat (Dec 2): Artispreneur should be able to generate a one-page artist website, vibe-coded from the artist's profile, as part of the product. Real, no mock output: the served page is the engine's actual render.

## 2026-12-02 - Fix: migration 053 runs even if earlier Files migrations are missing

**What changed**
- `053_artist_folders.sql` only adds `folder_id` to tables that exist (`artist_contracts` from 024, `chat_attachments` from 043, `agent_files` from 044) and skips the rest with a notice. The first version failed with `42P01: relation "public.agent_files" does not exist` on a database without 044, and the single-transaction SQL editor rolled the whole script back.
- Re-running 053 after applying a skipped migration adds the column to it (idempotent). Tested on Postgres 16 in all four combinations (024 only; 024+043; all three, run twice; 024+043 then 044 then 053 again).

**Why**
- Pat ran 053 in the Supabase SQL editor and hit the error above.

## 2026-12-02 - Design: chat-first first screen + BYOK quiet line (#289, #292)

**What changed**
- Ask Artie opens clean: greeting, input, suggestion chips. The model picker and credits link live in the chat header row; the standalone model band is gone.
- The "No AI key or card needed" reassurance and BYOK links collapse to one tiny line; the full QuickStart banner appears only when the day's free messages are used up.
- Model picking, credits and history are unchanged functionally.

**Why**
- Pat (Dec 2): backend inspired by Claude/Enably - chat-first, no stacked banners - keeping Artispreneur's identity. #292 restores the BYOK offer the product tests require after #289 dropped it.

## 2026-12-02 - Contracts get their own section; the Vault becomes Files

**What changed**
- New top-level sidebar door: **Contracts** (/app/contracts), with sub-pages Overview, All contracts, New contract, Review a contract and Business details. The real, database-backed contracts moved here from /app/vault/contracts; the old /app/contracts sample pages (browser-only demo data) are removed.
- **Files** replaces the Vault door (/app/files, with Agent outputs). /app/vault, /app/vault/contracts/* and /app/vault/identity forward to the new pages, query strings kept.
- Big-box layout on both: dashed "+" tiles to add a contract, upload a contract or file, or make a section; section boxes with counts; contract and file boxes; a grid/list toggle on Files.
- **Sections** (folders) for Contracts and Files: create, rename, recolor, delete (items move to Unfiled, never deleted), move items between sections, and new items made or uploaded inside a section are filed there. One-click starter ideas (Business, Music, Touring & booking...) create nothing until clicked.
- **Upload a contract** you already have (PDF/JPG/PNG, 15 MB): stored privately as its own contract record with a status and section. Uploaded documents can't be AI-drafted or downloaded as text.
- **Review a contract** (/app/contracts/review): paste a deal and get a Green / Yellow / Red scan with why it matters and what to ask for. Deterministic, in the browser, nothing saved or sent to a model. Ported from the Contract Agent's review engine (diamitani/contract_agent, backend/app/agent/review.py) and the Music Contract Agent skill's attorney-review triggers. The same scan runs on each contract's own text ("Found in this text").
- Contract pages show a Draft → Final → Sent → Signed tracker with the one next step, and a "How it works" strip on the overview.
- **Real AI, in PAL format.** *Describe it, Artie drafts it* (top of New contract): a plain-language request, plus an optional attached document (PDF, Word, text, or a photo/scan read by OCR), is compiled into a PAL manifest (goal, constraints, completion criteria, no tools, human-review criterion always present). The Contract Agent picks the closest of the 30 approved templates and drafts from it using only the facts the artist supplied (saved business details, the song they pick, the prompt, the attached document); anything missing becomes [TO CONFIRM]. The draft is checked by the existing deterministic checker (`checkDraft`: numbers and names must re-derive from the artist's facts, no claims of sent/saved actions) and saved as a draft with its manifest, checks and warnings; warnings show on the contract page.
- **AI analysis** (Review a contract, and "Analyze with AI" on every contract, including uploaded files): structured read of the whole document: summary, parties, term, money, rights and who holds them, risks (red/yellow/green) with why and what to ask for, what's missing, questions to ask. Every quote must appear in the contract text and every amount must re-derive from it; anything that doesn't is kept but marked "Couldn't verify". The deterministic scan runs alongside, so a made-up model flag can't raise the risk level on its own. Analyses of saved contracts are kept on the contract.
- Model access: same AI Gateway key and model as "Draft with Artie" (no key = clear 503, nothing saved). Review-page text and files are read for the request only and not stored.
- Artie's system prompt names Contracts and Files instead of the Vault.
- Migration **053_artist_folders.sql** (additive): artist_folders + nullable folder_id on artist_contracts, chat_attachments, agent_files. Not applied; until it is, everything loads and a notice says sections aren't set up.

**Why**
- Pat (Dec 2): contracts need their own category, not inside the Vault; the Vault is just file uploads, call it Files; a HubSpot-style manager with big box grid items, "+" add/upload, and folders/sections like Business and Music. Then: use the working contract agent repos so the flow is clear and works.

## 2026-12-02 - Design: montage hero, calm chat chrome, section themes (#285, #286, #287)

**What changed**
- Home hero (#285): the headline now sits on a cinematic montage of music across eras (jazz singer, bassist, rock guitarist, crowd, grand piano, vinyl, studio console) - original stylized AI artwork in the charcoal/gold system with gradient stage lighting, behind a contrast scrim so the headline stays white/gold and immediately readable. 140KB webp, priority-loaded, mobile-safe object-cover.
- Ask Artie (#286): the first screen is chat-first and quiet - the shell no longer shows a redundant Ask Artie button on the chat route, and the model band folds into one slim line (explainer moved to the control tooltip).
- Workspace sections (#287): each section gets its own restrained accent (home gold, agent brand red, profile bronze, catalog deep green, vault slate blue, directory navy, shop plum, academy teal) via a --section-accent variable the shell sets per route; PageHeader picks it up in the eyebrow and a short accent rule. Nav and CTAs stay brand for wayfinding.

**Why**
- Pat (Dec 2): a montage of music artists with gradient lighting to make the home page impressive; a backend inspired by Claude/Enably - calm hierarchy, chat-first, one accent - while keeping Artispreneur's own identity; subpages themed out so each section feels designed.

## 2026-12-02 - Design: pricing tier cards, quiet featured edge with gold accent (#284)

**What changed**
- The featured All-Access card on /pricing trades its heavy 2px brand border for a hairline, a soft ring and a thin gold top accent; tier cards lift slightly on hover.
- Class-only paint change; no copy, price or layout changes.

**Why**
- Pat (Dec 2): "more Stripe feel" and "elegance" across the marketing site.

## 2026-12-02 - Design: premium surfaces on the homepage, neutral workspace cards (#283)

**What changed**
- The homepage's pastel mesh gradients (hero background wash, feature panels, closing CTA, hero fan cards) are replaced with an editorial dark charcoal + gold surface and a quiet warm parchment, matching the polished EPK design language.
- The hero chat box loses its rainbow gradient ring: hairline edge and a soft shadow instead.
- The closing CTA ("Every artist is an entrepreneur") is now a dark editorial panel with a gold eyebrow and white display type.
- Workspace quick-start roadmap: completed steps are neutral cards; the green shows only on the status chip, not a green-tinted card.
- No structure, copy, or dependency changes; paint layer only. Patterns adapted from MIT-licensed sources (shadcn/ui, Magic UI, Radix primitives) into the existing token system.

**Why**
- Pat (Dec 2): the site should have "more Stripe feel" and "elegance", and stay simple and usable every day. Ryan Leslie's feedback was that it looked like a cheap AI-built site.

## 2026-12-02 - QA walkthrough fixes: pricing box, mobile overflow, playbooks naming (#282)

**What changed**
- /pricing: removed the internal "Computer use" box (margin math, unapproved rates) from the public page; it still shows in workspace settings.
- Mobile (390px): fixed sideways scroll on /intake roadmap and /app/home (page was 653px wide). QuickConnect app cards and content panels now shrink properly (min-w-0 on grid items).
- /app/profile: new users no longer see an alarming green "file library is not ready" box; the library just starts empty.
- Naming: workspace, Artist Shop and the rostr panel now say "playbooks" instead of "skills" (Pat's Nov 24 rule).
- EPK Builder detail: one clear offer (Run it) instead of "Run it" next to "Buy - $19.99"; internal terms (Gate G1-G7, master.md) rewritten to artist-facing language.
- Quick-start roadmap: "40% wholeness" is now "40% complete"; "Foundation is Whole (1.0)" is now "foundation is complete".

**Why**
- Pre-Ryan-Leslie-call walkthrough found internal wording on public pages and a mobile scroll bug. Everything a visitor or investor sees should read as one clear, artist-facing product.

## 2026-12-02 - Homepage benefits: Start / Run / Grow your business (#281)

**What changed**
- The homepage benefit trio is now Start your business (EIN, LLC, bank, PRO registration), Run your business (EPK, brand logo and guidelines, bios), Grow your business (curators, pitches, follow-ups tracked) - replacing the old feature-led cards (EPK Builder / Publishing / Business Setup).
- Section intro reads "Start. Run. Grow." with plain artist words about the three moves.
- The trio appears only on the homepage; generic "business setup" mentions elsewhere were left alone.

**Why**
- Pat's Dec 2 pick: the three benefits are Start / Run / Grow your business, in words an artist uses.

## 2026-12-02 - Nine core areas as top-level sidebar doors (#280)

**What changed**
- The signed-in sidebar now shows nine top-level doors instead of five grouped sections: Home, Agent, Profile, Catalog, Vault, Directory, Shop, Academy, Settings.
- The Vault stays flat (Pat's earlier flattening kept): one page linking out, no nested sub-menu.
- Section navigation map updated: contacts/submissions light up Directory, record/profile light up Profile, projects light up Home, catalog owns its routes plus onboarding.
- Removed the two leftover special-case tab bars (settings/catalog) that pre-dated the IA file, so nothing double-renders.

**Why**
- Pat: "Make it work" on the nine-core-areas sidebar branch - one clear door per area, no duplicated nav.

Daily product improvements. Each entry: what changed, why, and the PR.

## 2026-12-01 - Homepage marketplace paginates (12 per page)

**What changed**
- The landing-page marketplace grid no longer renders all 35 playbooks in one scroll: it shows 12 per page with Prev / numbered / Next controls under the grid.
- Searching or picking a category resets to page 1; pagination applies to filtered results too, and the count line shows the page.
- The prompt-library promo card sits on the last page instead of the end of a long scroll.
- The /services shop is unchanged.

**Why**
- Pat's Dec 1 feedback: the marketplace on the landing page scrolled forever.

## 2026-12-01 — EPK Builder pricing: $19.99 one-shot, $5.99 updates

- `create-an-epk` repriced $0 → **$19.99 one-time**; new **EPK Update** product at **$5.99** (per Patrick's Dec 1 instruction). The $19.99 includes the first saved kit; each further kit consumes one $5.99 EPK Update purchase, enforced at deliverable-save time by counting saved kits against update purchases. Subscribers keep unlimited kits.
- Buy flow: /services/create-an-epk → "Buy $19.99" → Stripe Checkout (inline one-time price from the catalog) → webhook grants the purchase → "Run it" builds the included first kit. Owners see "Buy an update — $5.99" on the same page; the in-app shop skill page links paid skills to the buy page.
- Paid skills no longer show "Free for signed-in members" on the service page; update pricing noted there.
## 2026-12-01 - The Artist Vault is one flat page now

**What changed**
- The sidebar no longer expands The Artist Vault into 8 sub-items - it's a single entry, like every other section.
- The extra tab bar that repeated the same 8 links across the top of every Vault page is gone.
- The Vault page itself is the hub: its cards take you to Contracts, Catalog, Files & profile, Outputs, EPKs, Projects and Contacts.
- "Add your tools" now also lives under Settings, where configuration belongs.
- Every link and page still works exactly as before; Catalog keeps its own tabs.

**Why**
- Pat's Dec 1 feedback: the Vault "breaks down" into too many layers. The same destinations appeared three times (sidebar, tab bar, cards). Now there's one place to know - the Vault page.

## 2026-12-01 - Run it buttons now open the one chat, not the old desk pages

**What changed**
- Every "Run it" button (skill pages, home quick actions, anywhere a playbook starts) now opens the one chat with that skill already attached and its first instruction sent - you land in a conversation that has already started, not a form.
- Links that used to open a specific agent's page now open the one chat as that specialist.
- The old agent pages still open from the Agents roster for their saved canvases and libraries.

**Why**
- Pat's Dec 1 feedback: the app had two parallel chat experiences. Playbooks now run in the same chat as everything else.

## 2026-12-01 - Fix: deep-linked specialist shows its name, not its code

**What changed**
- When you open the chat from a "Chat as <name>" link (e.g. /app?specialist=press), the attached chip now shows the specialist's real name right away instead of the internal code. The + menu quietly loads names in the background for this case.

**Why**
- Pat's Dec 1 chat restructure (PR 3 polish): the chip should always read like a person, not a system value.

## 2026-12-01 - One chat: talk to any of your AI team from the + menu

**What changed**
- The + menu now starts with "Your AI team": attach the Manager, Business
  Manager, Publicist, Release Manager, Booking Agent, Content Director or
  Outreach Manager and the chat answers as that specialist for the
  conversation. Playbooks attach the same way as before.
- Each agent in Your AI team links straight into the chat ("Chat as
  <name>"), so the team page is a roster, not seven separate chats.

**PR**: #274 (773d1f51).

## 2026-12-01 - Fix: skill picker menu no longer hidden under the page header

**What changed**
- The + menu in chat painted its top skills under the page's model bar, so
  they could not be clicked. The menu now opens on top of the page and
  sizes itself to the space above the composer.

**PR**: #273 (a2291f4f).

## 2026-12-01 - Chat + menu: attach skills to a message

**What changed**
- The chat composer has a + button. Tap it to search the skill library and
  attach up to 3 skills to your next message as chips; the chat runs with
  that skill's playbook focused on your request.
- The chat API accepts skillSlugs (max 3) and grounds the reply in each
  attached skill's steps and deliverables.

**PR**: #271 (d13cd8aa).

## 2026-12-01 - Artist Shop: every skill gets its own library page

**What changed**
- Each skill in the Artist Shop now links to a full page
  (/app/shop/skills/<slug>) that breaks down how it works: what it needs
  from you, the steps it takes, what you get back, and its guardrails, with
  a Run it button.

**PR**: #270 (aeaa1825).

## 2026-12-01 - Fix: free-pool test unblocks CI on main

**What changed**
- tests/free-pool-latency hard-coded the probe count and went red after the
  chat fix added a fallback model. It now derives the count from the
  candidate list.

**PR**: #272 (0bc273fc).

## 2026-12-01 - Basic chat fixed: free model pool refreshed

**What changed**
- Basic chat was down with "The free assistant is paused because no free
  model is configured." Cause: OpenRouter retired liquid/lfm-2.5-2.6b:free
  (no provider serves it), and with a second model rate-limited at the same
  time every availability probe failed.
- Swapped in the successor liquid/lfm-3-1.7b:free and added
  nvidia/nemotron-3.5-lightning:free as a fast fallback, both probed live.
- Refreshed the OpenRouter key in the project environment with the verified
  working one.

**PR**: #268 (2ff9bb96).

## 2026-12-01 - /epks page for the example press kits

**What changed**
- New /epks page: the three example press kits (Meriwether, Luh Kel,
  Pat Dia) in the popup PDF reader, with a "Build your EPK" call to action.

**PR**: #267 (01adde03). Asked for by Pat ("have a /epks page").

## 2026-12-01 - Example EPKs on the homepage

**What changed**
- New "Real artists. Real press kits." section under the three core
  products: Meriwether, Luh Kel and Pat Dia cards. Tapping a card opens
  the full EPK PDF in a popup, with an open-in-new-tab fallback.
- Copy stays factual: Luh Kel's kit is his official EPK; the section does
  not claim Artispreneur made it.

**PR**: #265 (6b286424). Approved by Pat after preview ("Perfect").

## 2026-12-01 - EPKs default to the gold editorial look, with a photo gallery grid

**What changed**
- New EPKs now default to the gold editorial design (the Meriwether-style
  look): dark panels, gold accents, serif display type. Cinematic briefs
  still get the midnight editorial look.
- A new Gallery section shows the artist's own photos in a grid right after
  the bio: the lead photo spans two rows, up to eight photos, only when at
  least two real photos exist.
- The EPK playbook now leads with research: it looks the artist up online
  for bio facts, release dates, photos and social counts, labels each with
  its source and the date checked, and never invents numbers. Intake asks
  the artist to confirm the research and supply 4+ photos.
- Discography rows show full release dates (for example "Dec 25, 2020").
- Artist-picked accent colors still work when they stay legible on the dark
  background; otherwise the kit falls back to gold and says why.

**Why**: Pat's Dec 1 note: the Meriwether-style EPK (own photos in a
gallery grid, researched bio, discography with release dates, social stats
and engagement, all links, booking email, premium look) is how EPKs should
always run.

**PR**: #266 (4f6428af). Verified: 50/50 EPK tests; rendered the fixture
kit to PDF and visually checked hero, gallery grid, releases, press,
socials.

## 2026-11-30 - Files that stay: uploads saved to a real library, OCR, saved EPK PDFs, storage you can buy

**What changed**
- The Files page was sample data only. It now lists everything the artist
  uploaded and everything the agents made (PDFs, EPK PDFs, Word, Excel,
  PowerPoint), with upload, download and delete.
- Images and scanned PDFs are OCR'd once at upload (Vercel AI Gateway vision
  model). The text is saved with the file, so non-vision models, earlier chat
  turns and the read_uploaded_document tool can read them. The current turn
  still sends the image itself to a vision model, as before.
- EPK PDF exports save a copy to Files so they can be downloaded again.
- One account-wide storage quota (catalogue + uploads + generated files),
  enforced on upload with a clear message, shown on Files. Fixed: paid plans
  were capped at the free 5 GB because the profiles column default was read
  as the limit.
- Storage add-ons (+100 GB / +500 GB / +1 TB a month, placeholder prices) via
  Stripe Checkout and the existing webhook. Off until Patrick creates the
  prices and sets ARTISPRENEUR_STORAGE_ADDONS_ENABLED=true.
- Migration 052 (storage_addons) is new and not applied.

## 2026-11-28 (4) - Saved projects: chats follow the artist between phone and laptop

**What changed**
- Agent projects (a group of chats around one body of work - an EP rollout, a
  tour, a press campaign) used to live only in the artist's browser
  localStorage, so they did not follow them between devices.
- Migration 050 applied to production: new agent_projects table (id, user_id,
  name, description, threads jsonb, timestamps), RLS on with no policies -
  only server routes with the service key read and write it.
- New /api/projects routes and /app/threads/projects pages: projects and
  their chats are saved account-side. Mounted under Threads; home and
  command palette link in.

**PR**: #216

## 2026-11-28 (3) - Leftover branch work ported in: chat reply style, dead-MCP-server shield, profile trust line

**What changed**
- Pat asked what the remaining unmerged branches were supposed to do, and for
  their useful intent to be incorporated instead of breaking the site. All 55
  branches were triaged; three had unique intent worth porting, the rest were
  already on main or strictly older than it (merging would have reverted this
  week's shipped work).
- Chat replies read like a manager texting an artist, not a formatted report
  (from claude/ecstatic-euler-ttw3rj): new lib/agent/reply-style.ts turns
  Markdown headings into bold lines on the live stream and on saved replies -
  free-pool models often ignore the no-headings rule. The system prompt now
  states the chat style rules explicitly: answer first sentence, no filler
  opener, no restating the artist's message, one clear next step. Evals gain
  "talks like a person" cases, a --style filter and free-pool model support.
- A dead or slow connected MCP server no longer holds up a chat reply: servers
  load in parallel and one that takes over 5s contributes no tools that turn.
- Public artist profile EPK section gains the trust line "Nothing is invented
  and nothing is padded." and the brand-rule footer (from
  feat/profile-directory-stage3).
- Committed Claude plugin files regenerated (MCP version 1.3.0); the
  committed-files-match-the-generator test was failing on main and passes
  again (intent of fix/plugin-surfaces-sync-20261123).

**PR**: #224

## 2026-11-28 (2) - Comped accounts can pick any chat model within their grant

**What changed**
- The first-customer grant (Jonathan) promised model choice within his
  $20 comp, but comped accounts were pinned to one low-cost model and the
  model picker stayed off while credit chat is disabled platform-wide.
- New resolveCompModelId(): a comped user's picker selection now wins;
  Auto still falls back to the pinned comp model.
- /api/chat lets comped accounts past the paid-model gate; the pick runs
  on the paid gateway and settles against the grant, with the existing
  80%/100%/overage owner alerts and daily 9 AM CT report unchanged.
- /api/chat/models turns the picker on for comped accounts even with
  credit chat off.
- Credit chat stays OFF for everyone else: the free 20/day tier, BYOK and
  the all_access budget gate are unchanged, and no credit packs are on
  sale.

**Why**
Pat approved giving Jonathan real model choice within his $20 (2026-11-28).
The narrow comp-only change delivers that without flipping the site-wide
credits flag, which would also open credit-pack sales and break the free
tier (free users would be denied chat without wallet credits).

**PR:** https://github.com/diamitani/artispreneur.com/pull/223

## 2026-11-28 - Health check can't hide a free-model regression, sidebar says "saved chats"

**What changed**
- /api/health hardcoded `geminiFree: false` while the real source of truth
  is the GEMINI_FREE_MODELS list (currently empty, so the value stays
  false). A future free-model regression or config change would have been
  invisible. The check is now derived from the list itself.
- The chat sidebar badge "{N} saved" counts saved CHATS, not documents.
  A chat can end with nothing saved to the Vault, so the badge now reads
  "{N} saved chats" and can't be mistaken for saved deliverables.
- Both locked with a new test (tests/health-sidebar-copy.test.ts).

**Why**
Pat asked for a real-user audit of what might stop someone from using the
site (backend, agents, skills, latency, saving). The core loop passed
(signup to chat to saved document in the Vault); these were the two
code-fixable findings.

**PR:** https://github.com/diamitani/artispreneur.com/pull/222

## 2026-11-27 - Licensing guidance no longer quotes unverified dollar figures

**What changed**
- The license-music playbook already banned invented fee ranges, but a
  production rerun showed the agent still quoting a "$500-$5,000+"
  master-side range from general practice: hedged and disclaimed, yet
  still an unverified number. The rule now says that when no verified
  figure exists, fees are "quoted case-by-case" and the agent gives no
  dollar amounts, not even as rough examples.
- Synced across the live skill catalog, the RAG corpus, and both plugin
  copies, and locked with a new test regex.

**Why**
The QA ledger's license-music row flagged invented licensing facts
($0-500 fees, cue-sheet requirements, treating an audio-only podcast as
sync). Today's production rerun confirmed the other three are fixed; the
fee range was the residual. An artist budgeting real money deserves
"we don't know" over a plausible-looking number.

**PR:** https://github.com/diamitani/artispreneur.com/pull/221

## 2026-11-26 - Daily comp spend report is scheduled, resilient, and logged

**What changed**
- Both daily jobs (the comp spend report and the free-tier digest) moved
  from Vercel legacy `crons` to `schedules` in vercel.json. Schedules keep
  execution history and offer a manual "Run Schedule" button; legacy crons
  on the Hobby plan left no record of whether they fired.
- The comp report email now always sends. If reading the customer's usage
  or spend fails, the email still goes out with an honest "tracking
  unavailable" note instead of a silent 500 that sends nothing.
- Every fire is logged, so a missed or failed send is visible instead of
  silent.

**Why**
The 9 AM comp report never arrived on Nov 26 and the Hobby plan keeps no
legacy-cron invocation history, so the miss could not even be confirmed.
Schedules + always-send + fire logging means a missed report can no longer
hide.

**PR:** https://github.com/diamitani/artispreneur.com/pull/220

## 2026-11-25 (evening) - First customer's comped model access is funded and tracked

**What changed**
- Jonathan Lopez (itswho401@gmail.com), the first paying customer, has $20
  of comped model access in his account, as promised in the welcome email.
  The grant is recorded in the credit ledger (reference
  comp-first-customer-2026-11-25).
- His chats route to a pinned low-cost model (google/gemini-3.8-flash,
  overridable via ARTISPRENEUR_COMP_MODEL). Qwen/Kimi were deliberately not
  pinned because their gateway model IDs are unverified.
- Every turn records the real gateway cost as a bookkeeping row in the
  credit ledger, with email alerts at 80% and 100% of the $20 and every
  $10 over it.
- A daily job emails a comp spend report each morning (see the Nov 26
  entry for the scheduling fix).

**Why**
The welcome email promised unlimited model access, and the ask was to
invest $20 into the account, use low-cost models, alert automatically when
it runs out, and report daily. This builds that process. Charging a card
after the $20 runs out is not built in: no spend without Patrick's
approval.

**PR:** https://github.com/diamitani/artispreneur.com/pull/219

## 2026-11-25 — Chat can no longer show raw tool syntax instead of an answer

**What changed**
- When a model writes a tool call as plain text instead of running it
  (`<tool_call>{...}</tool_call>`, `<|python_tag|>`, `to=functions.*`, or a
  bare JSON blob with tool-call keys), that syntax is now stripped from the
  live stream and from the saved reply. The artist sees only the answer.
- A reply that was nothing but leaked syntax counts as unanswered: the
  message is refunded and the honest "stopped without a final answer"
  notice is saved instead of a garbage turn.
- Code examples and ordinary JSON in replies are untouched.

**Why**
A production EIN run (QA ledger, Nov 20) answered with raw tool-call
syntax instead of the checklist, and the broken turn was saved to the
conversation. Free-pool models do this occasionally; now the leak never
reaches the artist and a fully leaked reply is refunded.

**PR:** https://github.com/diamitani/artispreneur.com/pull/218

## 2026-11-24 — Bios no longer copy sentence-initial capitals mid-sentence

**What changed**
- Source-bound artist bios lowercase the first word of a copied release
  description when the artist's own text uses that word in lowercase
  elsewhere. "Cedar Vale's Debut single is..." now reads "Cedar Vale's
  debut single is...". Words the artist always capitalizes (proper nouns
  like "Blue Hour session") keep their capital.

**Why**
The bio builder copies the artist's exact phrases to stay factual, but a
word that was only capitalized because it started the artist's sentence
read as a typo when the bio placed it mid-sentence.

**PR:** https://github.com/diamitani/artispreneur.com/pull/203

## 2026-11-23 — Errored chats keep the partial reply too

**What changed**
- When a chat stream dies with a terminal error AFTER text already streamed
  (provider failure, not the timeout watchdog), the partial reply is now
  saved to the conversation, best effort, instead of vanishing on reload.
  The message is still refunded as before.
- New `partialText()` on the stream-budget tracker; the error path reuses
  the same guarded persist as the watchdog.

**Why**
PR 188 fixed lost replies on platform timeouts, but a mid-stream provider
error had the same symptom: the artist saw text, then an error, and the
text was gone on reload. Now any partial answer survives either failure
mode.

**PR:** https://github.com/diamitani/artispreneur.com/pull/201

## 2026-11-22 — Lyric Video tells the truth on the free plan, skill offers use real names

**What changed**
- Lyric Video playbook: when `create_video` is not available (free route),
  the agent saves a timed lyric-line storyboard document and says plainly
  that video rendering is not available on the free plan. It never claims a
  video was previewed, rendered or saved when it was not, and next steps
  point to the app UI, not internal tool names.
- Skill cross-offers now use display names ("the Lyric Video skill") instead
  of internal slugs ("create-lyric-video") in three playbooks.
- Regression tests: lyric-video honesty rules plus a guard that no playbook
  offers a next skill by its slug.

**Why**
A production run promised video work the free path cannot do (the free tool
set has no create_video) and pointed the artist at an internal function
instead of the app. Artists now get an honest storyboard and a real next
step.

**PR:** https://github.com/diamitani/artispreneur.com/pull/189

## 2026-11-21 — Chat runs can no longer eat a message on a timeout

**What changed**
- New 280s stream watchdog: if a run dies mid-stream or free-model retries
  stretch too long, the stream is aborted while there is still time to save
  any partial reply, or to refund the message when nothing was answered.
- EPK bios now use the right article: "an Austin singer", not "a Austin".

**Why**
Two real runs (Brand Logo, Music Licensing) hit the 300s platform hard kill
after free-model retries (3 attempts x 120s = 360s worst case): the reply was
lost and the artist's daily free message was still counted. The plan caps
functions at 300s, so the watchdog aborts at 280s, leaving time to save a
partial reply or refund the message before the kill. Artists now either keep
the reply they got or get the message back.

**PR:** https://github.com/diamitani/artispreneur.com/pull/188

## 2026-11-29 (5) - Security: mailbox servers locked to public hosts, encrypted ports

**What changed**
- Hardening for the send-from-your-own-email feature: the site now only
  connects to mail servers that resolve to public internet addresses, on
  port 465 or 587, always over TLS (no plaintext logins, ever).
- Blocks tricks like pointing the feature at internal or cloud-metadata
  addresses, and the connection is pinned to the verified address so it
  cannot be retargeted mid-flight.

**Why**
A review of the live code caught that any signed-in account could have
made the server connect to arbitrary hosts and ports. Fixed the same
evening, before the feature was announced as ready.

**PR**: #231

## 2026-11-29 (4) - Compose screen: write and send from your own address

**What changed**
- New Outreach page (/app/outreach): pick a saved mailbox, write the
  to/subject/message and hit "Send from my address". The email goes
  straight from the artist's own mailbox; sent and failed attempts show
  in the tracked log on the same screen, so "did that go out?" answers
  itself.
- Contact record pages (the directory) gain "Email this contact from
  your own address" - one tap from a radio or press contact to a
  pre-addressed email.
- Settings > Your email address links to the composer; with no mailbox
  saved, the composer points to Settings instead of dead-ending.

**Why**
Pat: "add a button, make it work and make sense." The mailbox backend
and settings page shipped earlier today; this closes the loop so an
artist never touches an API.

**PR**: #230

## 2026-11-29 (3) - Settings page to add your own mailbox, and the feature is on

**What changed**
- Migration 051 applied to production (Patrick approved): the send-from-
  your-own-email feature is now on, not just deployed.
- New Settings > Your email address page (/app/settings/email): an artist
  adds their own mailbox (custom-domain webmail SMTP, e.g. a .co.uk
  address) with host, port, username and password; the app signs in to
  the mail server to check before saving. Mailboxes can be removed, and
  a Recently sent list shows each send, sent or failed, with the reason.
- Settings home gains a card linking to the new page.
- Fix: the send log table is named smtp_send_log - production already had
  an email_sends table from migration 032 (campaign sends), which made
  the first migration attempt fail on a column mismatch.

**Why**
Creepzz (and any artist) can now add his own mailbox himself, no help
needed, and see what went out to radio and press.

**PR**: #228 (plus #227 for the table rename)

## 2026-11-29 (2) - Artists can send outreach from their own email address

**What changed**
- New backend so an artist can register their own mailbox (for example a
  custom-domain webmail login like name@theirname.co.uk, not Gmail) and
  send radio and press outreach through it, from their own address.
- /api/settings/smtp: add, list and remove saved mailboxes. A new mailbox
  is only saved after the app successfully logs into the artist's mail
  server, so a typo in the password fails right there instead of on the
  first real send. Mailbox passwords are stored encrypted and are never
  returned by the API.
- /api/outreach/send: sends an email through one of the artist's saved
  mailboxes and records every attempt (sent or failed, with the reason)
  in a per-artist send log, so follow-ups can be tracked.
- Migration 051 adds the two tables behind these routes; it is NOT yet
  applied to production, so the routes answer "feature unavailable" until
  the database update runs. No settings page UI yet - this pass is the
  API the UI will sit on.

**Why**
Pat promised Creepzz he could email radio and press from his own custom
domain address instead of an artispreneur.com address, and see what went
out. Artists' own addresses also land better with press than a platform
address.

**PR**: #226

## 2026-11-29 — Single-document skills always save their document

**What changed**
- After an artist answers the clarifying questions for a single-document
  skill (brand guidelines, brand logo, licensing brief, split sheet,
  content calendar, social packs, engagement analysis), the chat now
  forces the create_document save step instead of letting a free model
  stop silently. First contact can still ask questions, a failed save is
  never forced twice, and the final step still guarantees a conclusion.

**Why**
A production QA rerun (ledger row 3, write-brand-guidelines) reproduced
the bug: after "Using tool: Brand Guidelines" the free model ended the
turn with reasoning but no visible output, no saved document, and the
"The model stopped without a final answer" notice. With this fix the
same rerun saves "QA Test Artist - Brand Guidelines" as a draft with the
document card in chat. Known leftover: the closing sentence after the
save can still fall back to the generic notice on the free pool; making
that line receipt-aware is the next polish item.

**PR:** https://github.com/diamitani/artispreneur.com/pull/225

## 2026-11-30 - Save receipt replaces the empty-reply error notice

**What changed:** When a document generation ends with the forced save
step and no assistant text, the chat used to close with the generic
"The model stopped without a final answer" notice - an error message on
a clean save. The closing line is now receipt-aware: after a confirmed
save, the reply ends with "Saved \"<title>\" as a draft." instead, with
the title taken from the tool result. A failed save still shows the
honest notice, receipts reset at each new step, and replies that already
have text are untouched.

**Why:** The known leftover from PR 225. Every successful document
generation ended with something that read like a failure, training the
artist to doubt the save. The document card was the only receipt; now
the words match it.

**Verified:** 18/18 tests pass in the empty-reply and bio-completion
suites, including 6 new cases: receipt with and without a title, failed
save keeps the honest notice, a receipt from an earlier step does not
excuse an empty final step, and visible text alongside a save stays
untouched. Preview built clean on the exact head; production deployment
is READY and aliased to www.artispreneur.com.

**PR:** https://github.com/diamitani/artispreneur.com/pull/251
