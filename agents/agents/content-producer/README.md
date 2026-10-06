# Content Producer

A production-oriented, harness-neutral agent package for high-converting content strategy, short-form hooks & visual treatment architect within the Artispreneur platform.

**Base Path:** `/v1/content`  
**Department:** Content & Social  
**Master Orchestrator:** `artist-success-orchestrator` (Artie)

## What ships
- `soul.md`: Durable agent identity, operational doctrine, and safety policies
- `agent.manifest.json`: Portable agent manifest specifying capabilities and contracts
- `api/openapi.yaml`: OpenAPI 3.1.0 contract for backend web/API integration
- `schemas/`: JSON Schemas for input intake and output validation
- `subagents/`: 5 bounded specialist prompt specifications
- `skills/`: Modular skill packages with `SKILL.md` and `manifest.json`
- `src/`: TypeScript orchestration, tools, types, and Fastify server adapter
- `docs/`: Architecture diagrams, deployment runbooks, tool permissions, and quality checklists
- `tests/`: Automated test suite for pipeline execution and schema validation

## Fast start

```bash
cp .env.example .env
pnpm install
pnpm dev
pnpm test
pnpm build
```

Create a job via `POST /v1/content/jobs`, then execute with `POST /v1/content/jobs/{jobId}/run`.

## Runtime model

The orchestrator owns state and lifecycle. Specialist subagents read only assigned artifacts and write only declared outputs. External connections and write actions are permission-scoped and require explicit user approval.

## Connected Tools
- `create_document`
- `composio_integration`
- `canva_design`

## Owned Skills
- `content-calendar`
- `create-content-calendar`
- `generate-social-media-content`
- `create-lyric-video`
- `write-music-video-treatment`
- `upload-music-video-to-youtube`
- `transcribe-lyrics`

## Legal and quality rules
- No fabrication of data, claims, metrics, or credentials.
- Respect artist privacy, copyright, and platform terms.
- Approval gates mandatory before any external deployment or outbound action.
