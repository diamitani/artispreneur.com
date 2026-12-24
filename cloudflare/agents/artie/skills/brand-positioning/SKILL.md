---
schema: artispreneur.skill/v1
id: brand-positioning
name: Brand Positioning
maturity: playbook
deliverable: "`structured_result`: positioning statement, taglines, voice guide"
source: agents/skills/brand-positioning/SKILL.md
specialist: brand-strategist
---

# SKILL.md — Brand Positioning

## Purpose
Produce a clear positioning statement, story structure, and voice guidance that other agents (EPK, content, PR) can inherit.

## When to use
New artist onboarding, rebrand, or when pitch/bio copy feels generic.

## Inputs
- `genre`: array<string>
- `influences`: optional
- `raw_story`: free text
- `target_audience_hint`: optional

## Steps
1. Extract the artist's authentic angle: what's specific/true that a generic artist in this genre couldn't say.
2. Draft a 1-paragraph positioning statement.
3. Draft 3 tagline options.
4. Define voice: 3 adjectives + 1 sentence describing tone.
5. Write positioning back into ArtistContext for reuse by other agents.

## Output fields
- `structured_result`: positioning statement, taglines, voice guide
- `next_action`: recommend which agent to run next (usually epk-builder or content-producer)

## References
- None required

## Example

**Input:**
```
genre=alt-indie rock; raw_story='grew up in Chicago DIY scene, self-taught'
```

**Output:**
```
{positioning: 'Chicago DIY-bred alt-rock built on self-taught grit...', taglines: [...], next_action: 'Run epk-build with this positioning'}
```


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.
