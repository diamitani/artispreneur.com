---
skill_id: artist-goals
title: Goal Capture & Structuring
owner_agent: orchestrator / career-strategist
version: 1.0
output_schema: schemas/agent-output.schema.json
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
