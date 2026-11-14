---
name: get-ein
display_name: EIN Registration
desk: business
agent: Business Manager
version: 2.0.0
category: Legal entity
tier: free
requires_approval: true
capabilities: [secure-form, computer-use]
tools: [create_document, plan_royalty_registration]
outputs: [doc, xlsx]
typical_minutes: 15
source: Asana Agent Dashboard (Business Center: EIN) + AGENT-SKILL-LIBRARY
---
# EIN Registration

Your federal tax ID — free from the IRS, done step by step.

## When to use
- Triggers: "Walk me through getting an EIN for my music business, one question at a time"
- Runs on: Business Manager (your AI agent team), workflow `get-ein`

## Inputs
| Input | Required | Source | Notes |
|---|---|---|---|
| Business structure (sole proprietor, LLC, corporation) | yes | artist | never guessed |
| Legal name, trade name and address | yes | artist | never guessed |
| Responsible party SSN/ITIN — entered only in the secure form or on IRS.gov, never in chat | if available | secure form only | never guessed |

Ask for every missing required input in ONE message. Unknown stays unknown.

## Steps
1. Confirm your structure
2. Prep every answer
3. File on IRS.gov yourself, or confirm an assisted run
4. Save the EIN letter to your Vault

### Workflow acceptance checks (Get an EIN)
1. **Check entity type and responsible party** — in: Sole prop / LLC / corp → out: Path: IRS online EIN assistant (free). Accept: Artist knows the IRS charges nothing
2. **Prepare answers** — in: Legal name, address, reason, start date → out: Answer sheet (no SSN shown). Accept: Responsible party SSN collected only via the secure form
3. **Artist files on irs.gov (or runner with confirmation)** — in: Answer sheet → out: EIN letter (CP 575) saved to Vault. Accept: EIN stored as a token; letter in Vault

## Guardrails
- Never asks for, repeats or stores an SSN in chat
- The IRS charges nothing — warns about paid look-alike sites
- Nothing is submitted without your confirmation
- SSNs/TINs and card numbers are never stored in plaintext, put in prompts, logged, or seen by the model. Tax IDs go through the secure form (encrypted, Supabase Vault, token only); cards through Stripe.
- Nothing external is submitted without the artist's explicit, hash-bound confirmation; every run is audit-logged.
- Nothing external happens without the artist's explicit approval.

## Self-check (must pass before "done")
- [ ] Every number/name/link came from the artist, the file, or a cited source
- [ ] The artist reviewed and confirmed the plan; no secret appears in chat
- [ ] Output saved and the tool returned success

## Deliverables
- Readiness checklist
- Answer sheet for every IRS question (no SSN on it)
- Optional assisted filing: the runner fills the IRS form after you confirm
- Where to store your EIN confirmation letter (CP 575)

## Agent playbook
```text
Goal: the artist has an EIN, free from the IRS.
1. Confirm structure (sole prop, single-member LLC, multi-member LLC, corporation). If no entity yet, mention the LLC/C-corp skills first.
2. Prep answers: legal name, trade name (DBA), address, reason for applying, start date, employees expected.
3. Two ways to file: (a) the artist files on IRS.gov with the answer sheet; (b) assisted: call plan_royalty_registration with destination "irs-ein", purpose "ein" and the non-sensitive profile. The artist adds the SSN/ITIN in the secure form at the review link and confirms; the IRS session has time limits, so they stay on hand for the Live View steps.
4. Never ask for, repeat or store an SSN/ITIN in chat. If they paste one, tell them to delete it and use the secure form.
5. The IRS charges no fee; warn about paid look-alike sites.
6. Call create_document with the checklist + their answers (no SSN) (type "checklist"). Remind them to save the CP 575 letter in the Vault.
```

## Outside the app (MCP / instructions-only)
Return a draft in the conversation from supplied facts only; mark missing facts [CONFIRM];
do not call app-only tools, save, send, publish, file, sign or pay. Royalties MCP (/mcp/royalties) can plan a run but never confirm or submit it.
