# B · JTBD: Artispreneur OS

NPAO tags follow `lib/rostr/npao.ts`: **N** necessity · **A** anxiety (a risk that must be removed) · **P** priority · **O** opportunity. Order of work is N → A → P → O.

## Overview

Five customer types hire Artispreneur for one underlying job:

> **"Turn my music into a business that runs, without me having to know how the music business works, and show me proof of what got done."**

Each type hires it for a different version of that job. Workspaces exist so each type gets the right version on day one.

## Jobs

| # | Customer | Job (when … I want to … so I can …) | Today's workaround | NPAO |
| --- | --- | --- | --- | --- |
| J1 | Independent artist | When I drop a song, I want a press kit, release plan and pitch list ready, so I can get booked and heard without a manager | Canva templates, DMs, guessing | **N** |
| J2 | Independent artist | When I collaborate, I want splits agreed and registered correctly, so I get paid what I'm owed | Notes app, handshake deals | **N** |
| J3 | Label / manager | When I sign or onboard artists, I want every artist's catalog, EPK and next steps set up the same way, so my small team can run 20 artists | Spreadsheets, interns, Notion | **P** |
| J4 | Label / manager | When an artist, lawyer or partner asks "what did you do for me?", I want a clean trail of every action and document, so I keep trust and win renewals | Email archaeology | **A** |
| J5 | Agency / PR | When I plan a tour or campaign, I want routing, venue fit and outreach drafts in one place, so I spend time closing, not researching | Pollstar, spreadsheets, templates | **P** |
| J6 | Developer | When I build a music tool, I want to plug into verified skills and data and get paid per use, so I don't rebuild the music business from scratch | Scraping, building everything | **O** |
| J7 | ChatGPT user | When I ask ChatGPT about my music career, I want it to actually *do* the thing (EPK, split sheet, release plan) and save it, so the answer becomes progress | Copying ChatGPT text into docs | **O** |
| J8 | Data buyer (NielsenIQ-style) | When I study the independent music economy, I want aggregate, consented signals on career stage and release activity, so I can see the market before charts do | Survey panels, lagging data | **O** (only after the 1) |
| J9 | Patrick (operator) | When anyone asks how the platform works, I want one registry and one trail to show them, so diligence, hiring and partnerships move fast | Explaining from memory; 5 conflicting docs | **A** |

## Steps (the job map for the core job, NPAO-tagged)

| Step | What the customer does | What Artispreneur OS does | Building block | NPAO |
| --- | --- | --- | --- | --- |
| 1. Define | Picks who they are (artist / label / agency / developer) | Provisions the right workspace from a blueprint, with a receipt | Workspace Blueprint | N |
| 2. Locate | Connects or pastes their music, links and team | Catalog import, ISRC/UPC checks, profile build | Skill `catalog-import` | N |
| 3. Prepare | Says what they want ("release in 6 weeks") | Picks the registered workflow and shows the route before running | Workflow Spec | P |
| 4. Confirm | Approves anything that leaves the building (emails, contracts) | Approval gates; nothing external without a yes | Skill `approval` + ledger | A |
| 5. Execute | Waits or keeps working | Runs skills: deterministic core first, AI only for language | Skill Contract (IP function) | N |
| 6. Monitor | Checks progress | Live run steps plus a ledger timeline | Ledger | P |
| 7. Modify | Edits outputs, reruns a step | Versioned artifacts; the rerun links to the original in the trail | Ledger `artifact.created` | P |
| 8. Conclude | Downloads, shares, gets paid | Exports the Document Trail; meters cost; pays rev-share to skill authors | Trail export + Stripe | O |

## Output / Deliverables

| Deliverable | For | Proof it's done |
| --- | --- | --- |
| Provisioned workspace (4 types) | All | `workspace.provisioned` ledger row + receipt |
| 10 flagship IP skills | All | Each has a contract, schemas, a core module, an eval suite ≥95%, and 5 surfaces |
| 6 registered workflows | Artist, label, agency, developer | Spec file + a passing end-to-end test |
| Workspace ledger + Document Trail export | Labels, Patrick, acquirers | Hash chain verifies on export |
| ChatGPT App | ChatGPT users | Listed in the ChatGPT App directory |
| `@artispreneur/skills` package | Developers | Published; one external developer has called it |
| Generated `AGENTS_MASTER.md` / inventory | Patrick, investors, diligence | Built by `npm run registry:docs`; CI fails if stale |
