---
schema: artispreneur.skill/v1
id: campaign-draft
name: Campaign & Outreach Draft
maturity: playbook
deliverable: "`draft`: outreach or social copy in the Artispreneur voice, built only from supplied facts"
source: cloudflare/agents/artie/skills/campaign-draft/SKILL.md
specialist: hubspot-marketing-manager
---

# SKILL.md — Campaign & Outreach Draft

## Purpose
Draft the words for a campaign, outreach batch or social post so the owner reviews copy instead of writing from a blank page.

## When to use
Any new campaign, outreach batch or content piece that needs copy.

## Inputs
- `goal`: what the piece should achieve
- `audience`: who it is for
- `facts`: the real facts it may use (product capabilities, prices, proof points), each one verified by the operator
- `channel`: LinkedIn, email, X, blog

## Playbook
1. Draft in the Artispreneur voice (see the brand-voice-editor sub-agent): direct, artist-first, no hype.
2. Use only supplied facts. Every claim in the draft must trace to the inputs.
3. State clearly at the top: this is a draft, nothing is sent or scheduled.
4. End with the approval ask: the owner approves the exact text before anything goes out.

## Output
The draft with its fact-to-claim mapping.

## Guardrails
- The deterministic fact checks apply: numbers, names, links and handles come from the supplied facts or the draft fails verification.
- Never imply the recipient was researched when they were not.
