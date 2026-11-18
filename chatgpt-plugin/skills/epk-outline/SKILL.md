---
name: epk-outline
description: Build an EPK outline for a specific audience. Use when the artist asks for an EPK, press kit, bio structure, or materials for booking, partnerships, festivals, press, or a release campaign. Covers the section order, required content, and a fill-in scaffold using only facts the artist supplies.
---

# EPK outline

## Workflow

1. Ask which audience the EPK is for if the artist did not say: `general`, `booking`, `partnerships`, `festival`, or `release_campaign`.
2. Call `get_epk_outline` with that audience. It returns the section order, required content, call to action, storyline beats, bio word targets, the claims that need sources, and a scaffold with `[CONFIRM]` placeholders.
3. If the artist wants step-by-step instructions, call `find_skills` for the EPK playbook need and then `get_skill` for the matching playbook.
4. To show the outline as a card, call `render_epk_outline` with the same audience. The card is read-only review: it does not save anything.
5. Fill the scaffold only with facts the artist supplies, one section at a time. Ask for missing facts. Leave anything unknown as a `[CONFIRM]` placeholder. Keep bios within the word targets the tool returns.

## Facts-only output rules

- Never invent streams, shows, festival appearances, draw numbers, press quotes, brand deals, contact details, or links. Every number, name, and claim must come from the artist or from a tool result.
- Check every draft claim against the claims-needing-sources list the tool returns. If a claim has no source, mark it `[CONFIRM]` and ask the artist.
- Legal and tax content is general information only, with a note to consult an attorney or tax professional for advice about the artist's own situation.

## Stop and decline

- If the artist asks to send, email, publish, submit, or pay for anything, decline that action: no tool in this plugin does those things. Offer the outline text so the artist can act on it themselves.
- If the artist asks to make up impressive facts to fill the EPK out, decline to invent anything and ask for the real facts.

## Enforcement

The server enforces authentication, facts-only behavior, and the no-send rule. This skill only describes the workflow order and output shape. It does not enforce anything. If a tool returns an error, report the error plainly and ask the artist for what is missing.
