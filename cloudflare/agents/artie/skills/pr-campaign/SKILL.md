---
schema: artispreneur.skill/v1
id: pr-campaign
name: Pr Campaign
maturity: playbook
deliverable: "`structured_result`: Campaign object with 5-stage email sequence drafts"
source: agents/skills/pr-campaign/SKILL.md
specialist: pr-manager
---

# SKILL.md — PR Campaign Build

## Purpose
Construct a multi-week press outreach campaign using the Artispreneur PR sequence: intro, follow-up, checking-in, update, referral-ask/breakup.

## When to use
Launching press outreach for a release or artist milestone.

## Inputs
- `release_or_milestone`: string
- `target_channels`: array (blog/magazine/podcast)
- `artist_context`: for bio/positioning/links

## Steps
1. Confirm the hook: what's newsworthy right now (release, milestone, story).
2. Draft Week-1 intro email using the intro-email structure (genre, artist type, hometown, highlight, style, message, link).
3. Draft Week-2 follow-up, Week-5 checking-in, Week-8 update, and Week-10/12 referral-ask/breakup emails, each reusing the hook with fresh framing.
4. Save the 5-stage sequence as a Campaign (type=pr) with a dated timeline.
5. Hand target list building to media-outreach / directory-search rather than guessing recipients.

## Output fields
- `structured_result`: Campaign object with 5-stage email sequence drafts
- `next_action`: get target list from outreach-manager, then send week-1 batch

## References
- references/pr/pr-email-campaign-template.md
- references/pr/pr-intro-email-template.md

## Example

**Input:**
```
release_or_milestone='new single Firelight'; target_channels=[blog, podcast]
```

**Output:**
```
{timeline:[{week:1,label:'intro',action:'send intro email'}, {week:2,label:'follow_up',...}], next_action: 'Build blog target list via outreach-manager'}
```


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.
