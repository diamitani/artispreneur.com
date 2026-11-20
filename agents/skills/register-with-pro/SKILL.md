---
name: register-with-pro
display_name: PRO Registration
desk: release
agent: Release Manager
version: 2.0.0
category: Publishing & PRO
tier: free
requires_approval: true
capabilities: [secure-form, computer-use]
tools: [create_document, plan_royalty_registration]
outputs: [doc, xlsx]
typical_minutes: 20
source: Artispreneur Agents doc (P.R.O. Agent) + Publishing Manager soul
---
# PRO Registration

Join ASCAP, BMI, or SESAC the right way — writer and publisher.

## When to use
- Triggers: "Help me register with a PRO (ASCAP, BMI, or SESAC)"
- Runs on: Release Manager (your AI agent team), workflow `pro-artist-registration`

## Inputs
| Input | Required | Source | Notes |
|---|---|---|---|
| Country and whether you write/co-write your songs | yes | artist | never guessed |
| Any existing PRO, publisher, or admin deal | yes | artist | never guessed |
| Legal name, pen names, address, date of birth | if available | artist | never guessed |
| SSN/ITIN (or EIN for a publisher) — only in the secure form | if available | secure form only | never guessed |

Ask for every missing required input in ONE message. Unknown stays unknown.

## Steps
1. Choose a PRO and role
2. Collect your details
3. Add your tax ID in the secure form
4. Review and confirm the plan
5. Runner fills the portal; you handle login, ID check and fees
6. Save member/IPI numbers

### Workflow acceptance checks (P.R.O. Agent — artist / company registration)
1. **Choose the PRO and role** — in: Country, writer/publisher, existing affiliations → out: Recommended PRO (BMI, ASCAP; SESAC/GMR are invite-only). Accept: One writer PRO only; publisher entity name checked for availability
2. **Collect the applicant profile** — in: Legal name, address, DOB, email, publisher name → out: Profile (non-sensitive). Accept: All non-sensitive fields present
3. **Collect SSN/TIN securely** — in: Secure form on the review page (never chat) → out: Token + last 4. Accept: Token stored; the agent never sees the number (`/app/royalties secure form → /api/secure/tax-id`)
4. **Build the portal fill plan** — in: Profile, token, destination → out: FormFillPlan + hash. Accept: Plan lists every field; secrets referenced by token only (`plan_royalty_registration`)
5. **Artist confirms** — in: Plan summary → out: Confirmation bound to plan hash. Accept: No submit without a confirmation matching the plan (`/api/royalties/runs/[id]/confirm`)
6. **Fill the portal (computer use)** — in: Confirmed plan → out: Masked screenshots, audit log, confirmation number. Accept: Secrets injected server-side at fill time; payments handed to the artist (`lib/royalties/runner`)
7. **Update the key sheet** — in: Member/IPI numbers → out: Account record. Accept: Passwords never stored in the key sheet

## Guardrails
- One PRO per writer per territory — checks for conflicts first
- Your SSN/TIN never appears in chat, prompts or logs
- Nothing is submitted without your explicit confirmation
- No PRO has a public registration API; portals are filled with your confirmation
- SSNs/TINs and card numbers are never stored in plaintext, put in prompts, logged, or seen by the model. Tax IDs go through the secure form (encrypted, Supabase Vault, token only); cards through Stripe.
- Nothing external is submitted without the artist's explicit, hash-bound confirmation; every run is audit-logged.
- Nothing external happens without the artist's explicit approval.

## Self-check (must pass before "done")
- [ ] Every number/name/link came from the artist, the file, or a cited source
- [ ] The artist reviewed and confirmed the plan; no secret appears in chat
- [ ] Output saved and the tool returned success

## Deliverables
- Which PRO fits you (and why)
- Writer (and publisher) application plan you review and confirm
- Assisted portal run: fields filled, your tax ID injected securely, you confirm the submit
- Key sheet: member and IPI numbers (no passwords)

## Agent playbook
```text
Goal: the artist registered as a writer (and publisher if chosen).
1. Ask country, whether they write, existing PRO/publisher/admin deals, legal and pen names.
2. Compare ASCAP and BMI on what matters to them (both open to writers; SESAC and GMR are invitation-only). Tell them to confirm current fees/terms on each site. Be plain: neither has a public registration API.
3. Explain publisher shares and when a self-publishing entity or admin deal makes sense.
4. When they're ready: call plan_royalty_registration (destination "bmi" or "ascap", purpose "writer_registration" or "publisher_registration") with only non-sensitive profile fields. NEVER ask for or accept an SSN/TIN in chat; the artist adds it in the secure form on the review page.
5. Give them the review link: they check every field, confirm, and start the run. Login, ID checks and fees are theirs to do in Live View; the runner never types card numbers.
6. If the runner isn't switched on, walk the application step by step and they submit on the PRO site.
7. Next: register works (register-tracks-with-pro) and check The MLC/SoundExchange. Call create_document (type "checklist").
```

## Outside the app (MCP / instructions-only)
Return a draft in the conversation from supplied facts only; mark missing facts [CONFIRM];
do not call app-only tools, save, send, publish, file, sign or pay. Royalties MCP (/mcp/royalties) can plan a run but never confirm or submit it.
