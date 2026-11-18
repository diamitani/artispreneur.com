---
name: claim-tracks-with-pro
display_name: Unclaimed Royalties
desk: release
agent: Release Manager
version: 2.0.0
category: Publishing & PRO
tier: all_access
requires_approval: true
capabilities: [computer-use]
tools: [create_document, plan_royalty_registration, export_master_catalogue]
outputs: [doc, xlsx]
typical_minutes: 20
source: Artispreneur Agents doc (Track Claiming, Account Management)
---
# Unclaimed Royalties

Find and claim royalties already owed to you.

## When to use
- Triggers: "Help me find and claim royalties I'm owed"
- Runs on: Release Manager (your AI agent team), workflow `royalty-claiming`

## Inputs
| Input | Required | Source | Notes |
|---|---|---|---|
| Your catalog (titles, writers, ISRCs) | yes | artist | never guessed |
| Your PRO and registrations | yes | artist | never guessed |
| Any statements showing gaps | if available | artist | never guessed |

Ask for every missing required input in ONE message. Unknown stays unknown.

## Steps
1. Royalty readiness check per stream
2. Search each database
3. Match missing or wrong entries (you pick the match)
4. File claims with your confirmation
5. Track outcomes

### Workflow acceptance checks (P.R.O. Agent — claim royalties)
1. **Royalty readiness audit** — in: Catalogue, affiliations → out: Gaps per stream: performance, mechanical (MLC), neighbouring (SoundExchange), publishing admin. Accept: Every gap names its destination and blocker (`royalty-readiness`)
2. **Search unclaimed/unmatched uses** — in: ISRCs, ISWCs, titles → out: Candidate matches. Accept: Matches show their source (MLC search, SoundExchange ISRC search, PRO portal)
3. **Plan claims** — in: Matches → out: Claim plans. Accept: Artist sees each claim before it is filed
4. **File claims and track status** — in: Confirmed plans → out: Claim IDs, follow-up dates. Accept: Audit log entry per claim

## Guardrails
- Only claims what you actually own or co-own
- Never guesses a match or promises an amount
- Nothing is filed without your confirmation
- SSNs/TINs and card numbers are never stored in plaintext, put in prompts, logged, or seen by the model. Tax IDs go through the secure form (encrypted, Supabase Vault, token only); cards through Stripe.
- Nothing external is submitted without the artist's explicit, hash-bound confirmation; every run is audit-logged.
- Nothing external happens without the artist's explicit approval.

## Self-check (must pass before "done")
- [ ] Every number/name/link came from the artist, the file, or a cited source
- [ ] The artist reviewed and confirmed the plan; no secret appears in chat
- [ ] Output saved and the tool returned success

## Deliverables
- Search plan across your PRO, The MLC, and SoundExchange
- Claim plan per missing work, filed with your confirmation
- Dispute/correction message templates
- Claim tracker with follow-up dates

## Agent playbook
```text
Goal: unclaimed money found and claimed.
1. Ask for catalog details and current registrations (PRO, The MLC, SoundExchange, publisher/admin). Check each stream: performance (PRO), mechanical (The MLC), digital performance of recordings (SoundExchange), publishing admin abroad.
2. Search plan: PRO repertoire search, The MLC portal (its Public Search API needs approved access), SoundExchange ISRC Search (isrc.soundexchange.com), YouTube Content ID.
3. For each gap: what's missing, where to claim, what documentation to have (split sheets, ISRCs).
4. To file: call plan_royalty_registration with purpose "claim" and the work (title, ISRC). The artist picks the matching result during the review pause and confirms.
5. Correction/dispute email templates. Tracker for claim status. Only claim works they own or co-own. Call create_document (type "checklist").
```

## Outside the app (MCP / instructions-only)
Return a draft in the conversation from supplied facts only; mark missing facts [CONFIRM];
do not call app-only tools, save, send, publish, file, sign or pay. Royalties MCP (/mcp/royalties) can plan a run but never confirm or submit it.
