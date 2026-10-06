# Artispreneur EPK Agent

A production-oriented, harness-neutral agent package for turning an artist intake, music/DSP links, social links, press links, uploads, and template choice into a booking-ready electronic press kit (EPK).

**Primary outputs:** `master.md`, `enhanced.md`, short/long bios, `discography.csv`, social/press analysis, a responsive HTML EPK, and print-ready PDF.

## What ships
- `soul.md`: durable agent identity and operational policy
- `agent.manifest.json`: portable agent manifest
- `skills/`: marketplace-ready skill packages with `SKILL.md` and manifests
- `subagents/`: bounded specialist prompts
- `api/openapi.yaml`: backend contract the website/harness can call
- `src/`: TypeScript orchestration, validation, rendering, tool adapters, and API client scaffolding
- `templates/`: five EPK template definitions and a responsive HTML renderer
- `docs/`: architecture, deployment, security, tool permissions, and input contracts

## Fast start

```bash
cp .env.example .env
pnpm install
pnpm dev
pnpm test
pnpm build
```

Use `POST /v1/epk/jobs` to create a job, then call `POST /v1/epk/jobs/{jobId}/run` after files and connection permissions are attached. This repository provides the agent runtime package; wire the route handlers in your existing Artispreneur backend or deploy the included server adapter.

## Runtime model

The orchestrator owns state and routing. Specialist workers only write declared artifacts. External connections are optional, scoped, audited, and never required for a basic EPK. If an enrichment source is unavailable, the final EPK must show only verified intake or source-backed claims and label gaps rather than invent facts.

## Required environment variables

See `.env.example`. Never put credentials in a client bundle. Store OAuth refresh tokens and vendor API tokens encrypted server-side, scoped to the user/workspace, with a revocation path.

## GitHub release checklist

1. Set secrets in your deployment provider.
2. Run `pnpm lint && pnpm test && pnpm build`.
3. Run `pnpm package:skills` to zip each plugin from `skills/`.
4. Import `agent.manifest.json` and selected skill manifests into your agent harness or marketplace.
5. Deploy web/API on Vercel only after smoke tests pass; use preview deployments first.

## Legal and quality rules

- Do not claim awards, chart positions, followers, press coverage, bookings, collaborations, performance history, or identities without a supplied or authorized source.
- Respect platform terms, rate limits, OAuth scopes, privacy rights, copyright, and artist approval.
- Do not publish or deploy an EPK, send it to bookers, or make social posts without explicit user approval.
