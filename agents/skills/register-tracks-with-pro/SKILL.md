---
name: register-tracks-with-pro
display_name: Track Registration
desk: release
agent: Release Manager
version: 2.0.0
category: Publishing & PRO
tier: free
requires_approval: true
capabilities: [computer-use]
tools: [create_document, plan_royalty_registration, export_master_catalogue]
outputs: [doc, xlsx]
typical_minutes: 15
source: Artispreneur Agents doc (Track Registration) + Publishing Manager soul
---
# Track Registration

Register every song so royalties can actually find you.

## When to use
- Triggers: "Help me register my songs with my PRO"
- Runs on: Release Manager (your AI agent team), workflow `pro-track-registration`

## Inputs
| Input | Required | Source | Notes |
|---|---|---|---|
| Song titles, writers, and splits | yes | artist | never guessed |
| Each writer's PRO and IPI (if known) | yes | artist | never guessed |
| Release info (ISRC, release date) from your catalog | if available | artist | never guessed |

Ask for every missing required input in ONE message. Unknown stays unknown.

## Steps
1. Check catalog metadata completeness
2. Verify splits total 100%
3. Plan the registration per destination
4. You confirm; the runner fills the form
5. Track confirmations

### Workflow acceptance checks (P.R.O. Agent — track (work) registration)
1. **Verify metadata completeness** — in: Catalog track → out: Checklist: title, writers, IPI, splits = 100%, ISRC, performers. Accept: Missing data returned as a task before any registration (`metadata-pipeline / catalog`)
2. **Confirm splits** — in: Co-writers, shares → out: Split sheet. Accept: Writer shares total 100%; splits never changed without direction
3. **Plan registration per PRO + The MLC** — in: Work, writers, destinations → out: Fill plans. Accept: Each destination's API status shown (most have none) (`plan_royalty_registration`)
4. **Artist confirms** — in: Plans → out: Confirmations. Accept: Hash-bound confirmation
5. **Submit via portal runner or CWR (publishers)** — in: Confirmed plans → out: Work IDs, audit log. Accept: Results saved to the catalogue row

## Guardrails
- Won't register splits that don't total 100%
- Never changes splits without your direction
- Nothing is submitted without your confirmation
- SSNs/TINs and card numbers are never stored in plaintext, put in prompts, logged, or seen by the model. Tax IDs go through the secure form (encrypted, Supabase Vault, token only); cards through Stripe.
- Nothing external is submitted without the artist's explicit, hash-bound confirmation; every run is audit-logged.
- Nothing external happens without the artist's explicit approval.

## Self-check (must pass before "done")
- [ ] Every number/name/link came from the artist, the file, or a cited source
- [ ] The artist reviewed and confirmed the plan; no secret appears in chat
- [ ] Output saved and the tool returned success

## Deliverables
- Work registration sheet per song
- Split and IPI verification
- Assisted registration plan per PRO and The MLC (you confirm each)
- Registration tracker (song, date, work ID, status)

## Agent playbook
```text
Goal: every song registered correctly at the PRO and The MLC.
1. Pull what the catalog already knows (title, ISRC, writers) and ask for the rest: alternate titles, writers + roles + splits, each writer's PRO/IPI, publisher, release date.
2. Verify writer splits total 100% per song; resolve before continuing (point to create-split-sheet-agreement if undocumented).
3. For each destination call plan_royalty_registration (purpose "work_registration", work: title, ISRC, writers with shares). Publishers with volume: mention CWR delivery (MusicMark for ASCAP/BMI, FTP for The MLC) as the bulk route.
4. The artist reviews and confirms each plan; they sign in during the Live View pause.
5. Build a registration tracker (song, date submitted, work ID, status). Call create_document (type "checklist").
```

## Outside the app (MCP / instructions-only)
Return a draft in the conversation from supplied facts only; mark missing facts [CONFIRM];
do not call app-only tools, save, send, publish, file, sign or pay. Royalties MCP (/mcp/royalties) can plan a run but never confirm or submit it.
