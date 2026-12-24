---
schema: artispreneur.skill/v1
id: pr-manager-media-outreach
name: Media Outreach
maturity: playbook
deliverable: "`structured_result`: array of OutreachContact records with drafts"
source: agents/skills/media-outreach/SKILL.md
specialist: pr-manager
---

# SKILL.md — Media Outreach Execution

## Purpose
Turn a PR campaign sequence into per-contact draft emails and track sequence-stage status per OutreachContact.

## When to use
After pr-campaign produces the sequence and a target list exists.

## Inputs
- `campaign_id`: ref to PR Campaign
- `target_list`: array of contacts (from directory-search)

## Steps
1. For each contact, fill the current sequence-stage template with artist-specific details.
2. Present drafts for artist review; never auto-send (safety-policy.yaml).
3. On confirmed send, log OutreachContact with sequence_stage and status=sent.
4. On a later session, advance any contact whose next sequence date has arrived to the next stage draft.

## Output fields
- `structured_result`: array of OutreachContact records with drafts
- `next_action`: batch of drafts ready for artist review/send

## References
- references/pr/pr-intro-email-template.md

## Example

**Input:**
```
campaign_id=pr-042; target_list=[12 blogs from directory-search]
```

**Output:**
```
{drafts: [{target_name:'IndieBlogX', stage:'intro', draft:'Hi...'}], next_action: 'Review and approve 12 intro drafts'}
```


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.
