---
schema: artispreneur.skill/v1
id: career-strategist-artist-goals
name: Artist Goals
maturity: playbook
deliverable: "`structured_result`: updated goals array"
source: agents/skills/artist-goals/SKILL.md
specialist: career-strategist
---

# SKILL.md — Goal Capture & Structuring

## Purpose
Convert vague ambitions into a small set of concrete, dated, trackable goals attached to ArtistContext.

## When to use
Onboarding, quarterly check-ins, or when the artist states an ambiguous ambition ("get more fans", "blow up").

## Inputs
- `raw_ambition`: free text from artist
- `timeframe_hint`: optional string

## Steps
1. Reflect the ambition back in concrete terms (what does 'more fans' mean: streams? mailing list? show attendance?).
2. Limit to 1-3 active goals at a time; park the rest.
3. Attach a timeframe and a measurable target to each goal.
4. Write goals array into ArtistContext; set status='not_started'.
5. Hand off to weekly-win-plan to derive this week's action.

## Output fields
- `structured_result`: updated goals array
- `next_action`: first concrete step toward the top goal

## References
- schemas/artist-context.schema.json

## Example

**Input:**
```
"I want to blow up this year."
```

**Output:**
```
{goals: [{description: 'Grow mailing list to 1000', timeframe: '90 days', status: not_started}], next_action: 'Set up a pre-save landing page this week'}
```


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.
