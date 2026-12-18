# Artispreneur Build Team — internal product org

The agent team that **builds and operates artispreneur.com**. Separate from
the 58 artist-facing agents (those serve artists; this team serves the
product). Specs here are delegation briefs: any harness session (Claude Code,
Codex, Instinct, a Hermes subagent) or a human picks a role, loads its
`.soul.md`, and works to its Definition of Good.

**Not compiled into the app.** `scripts/build-agents.ts` only reads
`agents/<slug>/manifest.json` folders, `agents/team/`, `agents/skills/`,
`agents/prompts/`, `agents/references/`. This folder is inert source material
for the humans and coding agents working on the repo.

## Roster (14 agents, 6 squads)

| Squad | Agent | File |
|---|---|---|
| Executive | **Master** (orchestrator — memory, skill ingestion, dispatch) | `master-agent.soul.md` |
| Executive | Chief of Staff (triage, gates, weekly review) | `chief-of-staff.soul.md` |
| Product | Product Manager | `product-manager.soul.md` |
| Product | Product Designer (UX) | `product-designer.soul.md` |
| Product | Brand Designer | `brand-designer.soul.md` |
| Engineering | Frontend Engineer | `frontend-engineer.soul.md` |
| Engineering | Backend Engineer | `backend-engineer.soul.md` |
| Engineering | AI Agent Engineer | `ai-agent-engineer.soul.md` |
| Engineering | Data Engineer | `data-engineer.soul.md` |
| Platform | Cloud Engineer | `cloud-engineer.soul.md` |
| Platform | Platform SRE | `platform-sre.soul.md` |
| Quality | QA Engineer | `qa-engineer.soul.md` |
| Growth | Growth Manager | `growth-manager.soul.md` |
| Growth | Partnerships & Outreach | `partnerships-outreach.soul.md` |
| Growth | Resource Manager | `resource-manager.soul.md` |

Machine-readable index: `agents/manifests/build-team-registry.yaml`.

## How work flows through the team

```
Patrick (owner)
   │  intake / strategy
   ▼
Chief of Staff ── triage ──▶ Product Manager ── spec (acceptance criteria) ──▶ squad
   ▲                                                                     │
   │                                                                     ▼
   │                        QA Engineer ◀── build ── Frontend / Backend / AI / Data
   │                             │ gate: tsc clean, tests, evals
   ▼                             ▼
weekly review ◀── deploy ── Cloud Engineer + Platform SRE (deploys wait for Patrick)
```

1. **Intake** → Chief of Staff triages to Product Manager or a squad directly.
2. **Spec** → Product Manager writes acceptance criteria before code exists.
3. **Build** → the owning engineer implements; designers review what users see.
4. **Gate** → QA Engineer: `npx tsc --noEmit` clean, tests pass, agent evals pass,
   no mock data presented as real (AGENTS.md rule 1).
5. **Ship** → Cloud Engineer / Platform SRE prepare the deploy; **deploys wait
   for Patrick** (`cloudflare/DEPLOY.md`).
6. **Learn** → Growth Manager and Platform SRE feed metrics back to the
   weekly review.

## Standing rules (from AGENTS.md — non-negotiable for every role)

1. No mock data, ever. Missing data = honest empty state.
2. Everything must work end to end or is clearly labeled with what it does not do.
3. No invented facts in artist-facing output (`lib/rostr/verification.ts` enforces).
4. Drafts stay drafts until approved; never remove the human-review criterion.
5. Build before branding.
6. One agent runtime (`cloudflare/`), one automation path (`lib/royalties/runner/`).
   Never add a second one.
