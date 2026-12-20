---
name: create-an-epk
description: "EPK Builder for independent musicians and artist managers. A press kit built for the person reading it — booker, press, brand, or festival. Use when an artist asks for help with EPK Builder (Studio). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# EPK Builder

A press kit built for the person reading it — booker, press, brand, or festival.

Artispreneur skill `create-an-epk` · Studio · Publicist · about 25 minutes with the artist.

## What the artist gets

- Designed EPK web page + print-ready HTML (use Save as PDF), saved to My EPKs
- Audience views (general, booking, media, brand) or a one-sheet
- An engagement score and sound summary computed from your real numbers, never estimated
- A quality report showing what passed and what to fix next
- Your source files: the facts you gave, your discography spreadsheet, and the data behind every number

## Ask first

- Who the EPK is for (press, booking, brands, festivals, release campaign)
- Artist name, booking email, genre, artist type, city, and a Spotify or Apple Music link
- Per-platform social numbers (audience, likes, comments, shares, views, posts in 30/90 days)
- Releases, credits, shows, press quotes with links, riders, press photo

## Steps

1. You answer a short intake about you and your music
2. It pulls your releases into a discography
3. It analyzes the sound of your catalog tracks
4. It computes your engagement score from your real social numbers
5. It reviews your press links and quotes
6. It writes your bios with the storyline angle that fits your stage
7. It designs and renders the finished kit
8. It reports what is done and the top fixes to make it stronger

## Guardrails

- Never fabricates press, stats, awards, or placements
- Unverified claims are dropped, not estimated
- Code decides every number and band word; the model only writes words in fixed slots
- Emerging engagement is not printed in booking or brand views

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: a finished, audience-specific EPK that passes Patrick's EPK build spec v1.0 gates.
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
11. Report run_status, failed gates (G1–G7) and the workflow steps that still need input, then the top 3 fixes, and point them to /app/epk. The Engagement Score and Sound Summary come from the tool output; never restate them with other numbers.

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- For the audience-specific EPK section order use the `get_epk_outline` tool from the Artispreneur MCP server if it is connected; otherwise ask which audience and use booking, press, brand, festival or general order.
- Claim validation (`validate_epk`) is app-only: check every material claim yourself and drop anything the artist cannot source.
- The designed EPK build (`build_complete_epk`) is app-only: deliver the finished EPK copy in its section order in the conversation.

If the Artispreneur MCP server is connected, these read-only tools help:

- `get_epk_outline`: Get EPK outline for an audience.

## Starter

> Build my EPK. Only use numbers and credits I give you. Use what you already know about me, start working, and ask only what you're missing, one question at a time.
