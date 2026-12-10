---
name: epk-build
skill_id: epk-build
title: EPK Build
display_name: EPK Build
owner_agent: epk-builder
version: 2.0
category: music-industry/skills
requires_approval: false
output_schema: schemas/agent-output.schema.json
---
# SKILL.md — EPK Build

## Purpose
Build one sourced electronic press kit for an artist, with an editable standalone HTML file and a matching Letter PDF for human review. Start with the premium path below. The older EPK engine remains available to existing saved packages; it is not this skill's default.

## Default Artie premium kit (Meriwether workflow)

Run `npm run epk:skill -- <premium-brief.json> <new-private-output-directory>`.
The executable contract is `premiumBrief` in `lib/epk/premium-epk.ts`. Start with
artist-approved bio and press assets, then research the official platform
catalog, dated audience evidence or attributable press, and official links.
Attach the source for every release, press item, metric and photo; use only a
confirmed booking contact. Public availability does not give permission to
reuse a photo. Use sourced, locally embedded JPEG files, not remote image URLs
or stock substitutions. Mark artwork separately. Keep any metric's observation
date, and show unknown dates only at the precision established by evidence.

The default uses the Meriwether print-first composition: full-bleed artist
cover, editorial bio and second portrait, asymmetrical gallery with dated
catalog, then sourced proof, links and booking. The same design renders as
responsive HTML and a four-page Letter PDF. A thin brief writes only a
`needs_input` receipt, never an empty kit that looks final. Chromium checks
image decode and size, horizontal overflow and print/footer collisions. Then
inspect all four rendered pages, the mobile cover and the gallery. The output
stays `review_required` and private until that review and the separate
publication step. Do not offer variants as a substitute for a passing master.

## In-app preview
The Agents page can collect the same brief and use the same offline renderer. It does not research the sources for the artist and does not use model credits. Keep it off until the team branch's Supabase project is positively verified to be separate from production. The HTTP routes and UI share the same gate: no production, exact team branch on Vercel Preview, and all server/browser Supabase URLs must equal the explicitly named isolated project. Local testing requires a loopback target. Apply `061_artie_epk_preview_runs.sql` to the isolated test database before enabling it. Use authorized images and synthetic artist fixtures when testing.

Complete draft output is one owner-bound row with an HTML and PDF pair. Missing evidence does not create a row. Links expire after seven days; link expiry is not deletion, so purge the isolated project's fixtures after testing. Neither a link nor a successful PDF render is permission to share or publish.
