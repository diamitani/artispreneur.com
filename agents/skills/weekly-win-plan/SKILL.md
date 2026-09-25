---
skill_id: weekly-win-plan
title: Weekly Win Plan
owner_agent: orchestrator / career-strategist
version: 1.0
output_schema: schemas/agent-output.schema.json
---

# SKILL.md — Weekly Win Plan

## Purpose
Turn current goals and open projects into the top 1-3 highest-leverage actions for this session/week, and delegate execution to specialists.

## When to use
Start of every session; also usable as a standalone weekly check-in.

## Inputs
- `artist_context`: current ArtistContext
- `open_projects`: array of Project records

## Steps
1. Pull active goals and open projects.
2. Identify what's overdue, what's blocked, and what's the next unblock-able step.
3. Rank candidate actions by leverage (impact vs. effort) — cap the list at 3.
4. For each action, identify the owning sub-agent via routing-policy.yaml.
5. Present the plan, then execute the top action's agent handoff immediately if the artist confirms.

## Output fields
- `structured_result`: ranked action list with owning agent per action
- `next_action`: the single top action, restated in plain language

## References
- manifests/routing-policy.yaml

## Example

**Input:**
```
Goals: grow mailing list, book fall show. Open project: EPK draft incomplete.
```

**Output:**
```
{plan: ['Finish EPK photo asset (epk-builder)', 'Draft venue outreach (booking-manager)'], next_action: 'Finish EPK photo asset today'}
```
