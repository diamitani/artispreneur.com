![Artispreneur](../assets/brand/artispreneur_logo_96.png)

# Jobs To Be Done · Artispreneur EPK Agent
**Art Means Business.** · POP artifact B · v1.0

## Overview
Two people hire the kit. The **artist** hires it to be taken seriously by people who book, cover and
pay them. The **reader** (talent buyer, editor, A&R, brand team) hires it to decide fast whether a
second look is worth it. The agent's job is to satisfy the reader on the artist's behalf, with nothing
but the truth.

## Jobs

| Actor | Trigger | Struggle today | Functional job | Emotional job | Social job | Success metric |
|---|---|---|---|---|---|---|
| Independent artist | a show, pitch or brand lead appears | scattered links, no time, no designer, unsure what bookers need | send one link/PDF that answers every booker question | feel professional and ready | be seen as a business, not a hobby | first booking reply after sending |
| Talent buyer | an inbox full of pitches | can't verify claims, missing rider/fees/contact | decide in under 60 seconds | trust what they read | look smart to the venue | inquiry sent from the kit |
| Editor / press | story pitches | thin bios, no quotes, no sound description | find the angle and a quotable fact | confidence the facts hold | publish without corrections | interview request |
| Brand team | a partnership brief | no audience proof | see engagement with inputs shown | low risk | defend the choice internally | partnership inquiry |
| Artispreneur (Booking/Brand Manager) | a new member signs up | manual kits don't scale | generate kits the same way every time | pride in the product | proof that "Art Means Business" | ready kits per month |

## Steps (NPAO-tagged)

| # | Step | NPAO | Owner | Done when |
|---|---|---|---|---|
| 1 | Artist completes intake (identity, links, files, type questions) | Necessity | artist | G1 passes |
| 2 | Platforms are read into a snapshot with `fetched_at` | Necessity | n8n extractor | snapshot saved |
| 3 | Facts ledger, catalog, Sound Summary™, Engagement Score, add-ons computed | Necessity | engine | G2, G4, G5, G6 pass |
| 4 | One Must Act plan decides what is built | Priority | engine | `_plan.yaml` decision = build |
| 5 | Writer fills bio slots; audit passes | Priority | model + engine | G3 passes, cached by plan hash |
| 6 | Render 4 views + 4 PDFs | Priority | engine | G7 passes |
| 7 | Jev QA verdict; fix + re-verify | Anxiety | QA → owner | PASS (or accepted WARN) |
| 8 | Artist approves; kit published at artistepks.com | Opportunity | artist | public URL live |
| 9 | Refresh on new releases; edits through copy whitelist | Opportunity | engine | new version, facts unchanged by edits |

## Output and deliverables
- **Per artist run:** `_epk.html` (4 views) · 4 PDFs · `_brief.md` · `_discography.csv` · `_state.json` · `_plan.yaml` · `_qa.json` · `_response.yaml`.
- **For the business:** the skill package, the service endpoint `/v1/build`, POP docs, diagrams, the ELT deck.

## Acceptance criteria
Same submission → byte-identical files · no number written by a model · every sentence cites a fact ·
fees private by default · each view ≤ 4 pages · 390 px works · footer "Built with Artispreneur · Art Means Business."
