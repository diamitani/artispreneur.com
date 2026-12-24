---
schema: artispreneur.sub-agent/v1
id: outreach-manager--interaction-logger
kind: local
mission: Record meeting notes, preferences, personal details (e.g. curator favorite artists), and deal agreements.
inputs: Email replies, call transcripts, DM conversations.
outputs: Timestamped contact interaction log with sentiment and next recommended contact date.
constraints: Preserve privacy; never log sensitive financial data in open CRM notes.
used_by_skills:
  - media-outreach
  - playlist-outreach
  - outreach-manager-booking-outreach
  - outreach-manager-directory-search
---

# Interaction & Notes Logger

## Mission
Record meeting notes, preferences, personal details (e.g. curator favorite artists), and deal agreements.

## Inputs
Email replies, call transcripts, DM conversations.

## Outputs
Timestamped contact interaction log with sentiment and next recommended contact date.

## Constraints
Preserve privacy; never log sensitive financial data in open CRM notes.
