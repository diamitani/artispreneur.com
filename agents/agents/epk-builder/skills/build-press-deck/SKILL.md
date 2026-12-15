---
name: build-press-deck
display_name: Build Press Deck
version: 0.1.0
category: music-marketing/epk
requires_approval: false
---
# Build Press Deck

## Purpose
Turn the approved EPK's facts into a short slide-deck outline for kits that are sent as decks (brand, festival, booking, release), ready to render as PPTX or PDF with Presenton.

## Trigger
Use after the artist approves the EPK and asks for a deck, or when the kit type is `brand` or `festival` and the artist wants a pitch deck.

## Inputs
`job_id`, canonical artifact references, permission/consent context, and an artifact output location. Inputs must pass their JSON schemas before execution.

## Procedure
1. Use the kit type's slide list (see `choose-kit-type`). One slide per section, the cover first and the contact slide last.
2. Fill each slide only with supplied facts: names, titles, dates, numbers, links and emails exactly as given. A slide with nothing supplied is dropped, never padded. A deck needs a cover and at least two filled sections; otherwise list what is missing and stop.
3. Write the outline as `## Slide title` followed by up to five short bullets.
4. Rendering: the app renders the approved outline with Presenton (open source, Apache-2.0, github.com/presenton/presenton) through `POST /api/epk/packages/{id}/deck` (`lib/epk/presenton.ts`). With a Presenton Cloud template and layout configured, the deck is built from the outline with no AI rewriting (facts locked); otherwise Presenton is told to use only the listed facts, so the artist must check every slide. This skill writes the outline only: it never renders, sends or shares the deck.
5. End with **Missing** and the next action: "Approve the outline, then render the deck from My EPKs."

## Output contract
Return `{job_id, skill, status, artifacts, provenance, warnings, metrics}`. `status` is one of `completed`, `completed_with_warnings`, `needs_review`, or `blocked`.

## Guardrails
No publishing, deployment, outbound communication, secret handling, or claims unsupported by supplied/authorized sources. Respect platform terms, rate limits, copyright, and privacy settings.
