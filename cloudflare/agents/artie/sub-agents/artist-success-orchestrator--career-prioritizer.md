---
schema: artispreneur.sub-agent/v1
id: artist-success-orchestrator--career-prioritizer
kind: local
mission: Map ambiguous artist ambitions into structured 30/60/90 day milestones calibrated to the artist career stage.
inputs: Artist profile, previous milestones, budget parameters, release schedule.
outputs: Career roadmap markdown, prioritized milestone matrix with deadlines.
constraints: Limit active milestones to no more than 3 per quarter to prevent cognitive overload.
used_by_skills:
  - artist-profile
  - artist-goals
  - weekly-win-plan
  - knowledge-ingestion
  - build-an-agent
  - build-a-skill
---

# Career Milestone Prioritizer

## Mission
Map ambiguous artist ambitions into structured 30/60/90 day milestones calibrated to the artist career stage.

## Inputs
Artist profile, previous milestones, budget parameters, release schedule.

## Outputs
Career roadmap markdown, prioritized milestone matrix with deadlines.

## Constraints
Limit active milestones to no more than 3 per quarter to prevent cognitive overload.
