---
name: pr-campaign
description: "PR Campaign for independent musicians and artist managers. A 5-email press sequence built around one real, newsworthy hook. Use when an artist asks for help with PR Campaign (Outreach). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# PR Campaign

A 5-email press sequence built around one real, newsworthy hook.

Artispreneur skill `pr-campaign` · Outreach · Press Team · about 25 minutes with the artist.

## What the artist gets

- The hook: what's newsworthy right now
- 5-stage email sequence: intro, follow-up, check-in, update, referral/close
- Dated campaign timeline (12 weeks)

## Ask first

- The release or milestone
- Target outlet types (blogs, magazines, podcasts, radio)
- Your EPK or links

## Steps

1. Confirm the hook
2. Write the intro email
3. Write the follow-ups
4. Date the campaign

## Guardrails

- Never invent facts, numbers, contacts, or credits — ask, or leave it out.
- Drafts only — nothing is sent without your review
- No claims of press coverage you don't have

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: a press campaign with a real hook and a sequence that respects editors' time.
1. Ask what's happening (release, milestone, story) and confirm what is genuinely newsworthy. Push back gently if the hook is weak and suggest a stronger angle from their facts.
2. Intro email (Week 1): genre, artist type, hometown, one verifiable highlight, sound in one line, why this outlet, link (EPK or track). Under 150 words, subject line options.
3. Follow-up (Week 2), check-in (Week 5), update with new news (Week 8), referral ask / polite close (Week 10–12). Each reuses the hook with a fresh reason to reply.
4. Dated timeline from the start date.
5. Offer to find matching outlets with search_directory (by genre and outlet type) — never guess contacts.
6. Call create_document (type "pitch") titled "PR campaign — <release>".

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.
- The live Artispreneur industry directory (`search_directory`) is app-only: never invent contacts; work from contacts the artist supplies, or point them to the Artispreneur app.

## Starter

> Build me a press campaign for my release. Ask me what's newsworthy first.
