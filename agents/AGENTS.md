# AGENTS.md — Sub-Agent Registry

The master agent (`SOUL.md`, codename **Artie**) delegates to these
vertical sub-agents. Each owns a durable career domain and a set of Skills.
Full detail lives in `agents/<agent-id>/AGENT.md`.

| Agent ID | Name | Domain | Primary Skills |
|---|---|---|---|
| `orchestrator` | Artist Success Orchestrator | Master routing, context, planning | weekly-win-plan, artist-profile, artist-goals |
| `epk-builder` | EPK Builder | Press kit assembly | epk-build |
| `brand-strategist` | Brand Strategist | Positioning & story | brand-positioning |
| `content-producer` | Content Producer | Content planning & production | content-calendar |
| `pr-manager` | PR Manager | Media campaigns | pr-campaign, media-outreach |
| `distribution-manager` | Distribution Manager | Release logistics | release-plan, distribution-readiness, royalty-readiness |
| `booking-manager` | Booking Manager | Shows & venues | booking-outreach |
| `outreach-manager` | Outreach Manager | Cross-channel outreach CRM | media-outreach, playlist-outreach, booking-outreach, directory-search |
| `finance-manager` | Finance Manager | Budgets & runway | budget-planning |
| `contracts-agent` | Contracts Agent | Contract intake & education | contract-intake |
| `legal-business-setup-agent` | Legal & Business Setup Agent | Entity, IP, PRO, licensing | legal-business-checklist, royalty-readiness |
| `career-strategist` | Career Strategist | 30/60/90 plans, KPIs | weekly-win-plan, artist-goals |

## Delegation rule of thumb
The orchestrator classifies the artist's request against
`manifests/routing-policy.yaml`. Multi-domain requests (e.g. "help me
launch my single") get decomposed into a short sequence across agents
(Distribution → PR → Outreach → Content), with the orchestrator holding
the plan and stitching outputs back together.

## Adding a new agent
1. Create `agents/<id>/AGENT.md` using the template in any existing agent.
2. Register it in `manifests/agent-registry.yaml`.
3. Add routing rules in `manifests/routing-policy.yaml`.
4. Point it at existing Skills before writing new ones.
