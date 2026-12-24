---
schema: artispreneur.skill/v1
id: distribution-readiness
name: Distribution Readiness
maturity: playbook
deliverable: "`structured_result`: Project checklist + distributor comparison"
source: agents/skills/distribution-readiness/SKILL.md
specialist: distribution-manager
---

# SKILL.md — Distribution Readiness Check

## Purpose
Verify the artist has everything needed to upload correctly to a distributor, and compare distributor options.

## When to use
Before distributor upload, or when choosing a distributor for the first time.

## Inputs
- `release_type`: single|EP|album
- `has_copyright`: bool
- `has_isrc`: bool optional

## Steps
1. Confirm copyright/ownership status; if unclear, route to legal-business-setup-agent.
2. Checklist: final masters, artwork (3000x3000+), metadata (title/ISRC/writer splits), release date.
3. Compare distributor fee ranges ($9-$49) and feature differences (DistroKid/TuneCore/CD Baby).
4. Save as Project (type=release) checklist.

## Output fields
- `structured_result`: Project checklist + distributor comparison
- `next_action`: first missing checklist item

## References
- references/rights-and-business/music-streaming-guide.md
- references/rights-and-business/how-to-license-your-music.md

## Example

**Input:**
```
release_type=single; has_copyright=false
```

**Output:**
```
{checklist:[{item:'copyright registration', done:false}], next_action: 'Register copyright before distributing — route to legal-business-setup-agent'}
```


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.
