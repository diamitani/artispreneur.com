---
schema: artispreneur.skill/v1
id: legal-business-checklist
name: Legal Business Checklist
maturity: playbook
deliverable: "`structured_result`: step sequence + fee range + official link"
source: agents/skills/legal-business-checklist/SKILL.md
specialist: legal-business-setup-agent
---

# SKILL.md — Legal & Business Setup Checklist

## Purpose
Walk the artist through incorporation, copyright, and licensing basics using the Artispreneur reference guides, with concrete steps/fees/links.

## When to use
Artist asks about LLC/incorporation, copyright, or licensing, or as a pre-release business-readiness check.

## Inputs
- `topic`: enum: incorporation | copyright | licensing | pro
- `artist_context`: entity_status, pro_registration

## Steps
1. Identify which topic(s) apply; don't cover all four unless asked.
2. Explain the relevant concept in plain language (what/why).
3. Give the concrete step sequence with real fee ranges from references/.
4. Update ArtistContext.entity_status or .pro_registration once artist confirms action taken.
5. State clearly this is educational guidance, not legal advice.

## Output fields
- `structured_result`: step sequence + fee range + official link
- `next_action`: single next filing/registration step

## References
- references/rights-and-business/how-to-incorporate-your-brand.md
- references/rights-and-business/how-to-copyright-your-music.md
- references/rights-and-business/how-to-license-your-music.md
- references/rights-and-business/how-to-register-with-a-pro.md

## Example

**Input:**
```
topic=incorporation
```

**Output:**
```
{steps:['Identify entity type','Choose state','File with Dept of State','Pay $50-250 fee'], next_action: 'Decide LLC vs S-Corp based on your income structure'}
```


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.
