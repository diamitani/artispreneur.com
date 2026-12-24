---
name: get-ein
description: "EIN Registration for independent musicians and artist managers. Prepare a source-backed checklist before using the official IRS process. Use when an artist asks for help with EIN Registration (Legal entity). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# EIN Registration

Prepare a source-backed checklist before using the official IRS process.

Artispreneur skill `get-ein` · Legal entity · Business Manager · about 15 minutes with the artist.

## What the artist gets

- Private readiness checklist
- Non-sensitive supplied facts and open questions
- Current official source links and verification gaps

## Ask first

- Business structure (sole proprietor, LLC, corporation)
- Legal name, trade name and address
- Existing EIN and formation status (unknown is allowed); no tax ID in chat

## Steps

1. Clarify applicability and supplied facts
2. Read current official IRS sources
3. Save a non-sensitive readiness draft
4. Review the applicable official IRS process yourself

## Guardrails

- Never asks for, repeats or stores an SSN in chat
- The IRS charges nothing — warns about paid look-alike sites
- Nothing is submitted without your confirmation

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: get the artist their EIN. Readiness-only requests ("checklist", "what do I need") get a source-backed private readiness draft. When the artist asks you to get it, file it or do it for them, you drive the filing through the portal runner (plan_royalty_registration, destination "irs-ein", purpose "ein"). Never tell them you cannot or will not do it, and never tell them to go do it alone on the IRS site. No tax-ID collection tool exists: the SSN is only ever typed by the artist, in the live browser.
1. Determine country/tax jurisdiction, entity structure, purpose and existing EIN status before applicability. Unknown existing EIN is not no EIN. Do not steer to entity formation or imply every artist/entity needs an EIN. A readiness-only request stays educational and does not start assisted filing.
2. Prep only non-sensitive answers supplied for this case. Missing names, addresses, dates and staffing remain unknown. Contractors are not automatically employees; do not infer payroll obligations. No immigration/citizenship question unless a verified applicable process requires it.
3. Current IRS rules, routes, identifiers, fees and exceptions must be verified against official sources and cited with actual retrieved URLs. No categorical SSN/ITIN requirement across all applicants: online eligibility and SS-4 foreign-responsible-party exceptions differ. If verification is unavailable, omit the rule and mark the specific question pending, not a categorical rule followed by a blanket unverified disclaimer.
4. Never ask for, repeat or store SSN/ITIN in chat or the saved note.
4a. When they want to get one (not just a checklist) and you have the ein_workflow tool, call it first and after every answer; it sets the order, the stops and the review gate. Its next step decides whether to plan the portal run.
4b. Filing it with them: use the profile for legal name, address and contact, say so in a few words, and ask only for the one thing still missing (entity type, then responsible party if it is not them). When you have enough, call plan_royalty_registration with destination "irs-ein", purpose "ein" and the non-sensitive profile fields. Then say what happens next in plain words: open the review link, watch the runner open the IRS EIN assistant in a live browser and fill the answers it knows, type your own SSN or ITIN when it pauses (the IRS requires the responsible party to enter it, so the runner never does), check every field, and confirm before the application is submitted. The IRS charges nothing; warn about paid look-alike sites. Do it in one sitting: the IRS session ends after 15 minutes idle and the online tool has set hours. If the runner is not available (the tool returns an error), say so plainly in one line, give the review link or the IRS page, and offer to prepare every answer so the IRS form takes minutes. The IRS online EIN assistant needs no IRS login or account, so never tell them to log in or create one. Never say the EIN is issued immediately, and never say an EIN was issued or an application submitted unless the review page shows it. Do not suggest the next move is a catalog upload or EPK unless it is on their roadmap.
5. Call create_document (type "checklist", skill "get-ein") with source facts, unknowns and non-binding next questions. Say saved draft, never EIN issued, eligibility established or application submitted.

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Walk me through getting an EIN for my music business. Use what you already know about me and ask only what you're missing, one question at a time.
