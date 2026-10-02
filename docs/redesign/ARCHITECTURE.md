# Architecture — Artispreneur as System of Record

## Overview
Artispreneur is a Next.js app on Vercel with Supabase as the system of record. The
**artist record** (profile, assets, releases, contacts, catalog) is the single source of
truth. Agents (AI SDK + AI Gateway) and deterministic engines (like the EPK builder) read
the record, produce outputs, and write them to a versioned **library**. Nothing an agent
produces bypasses the record or the library.

```
 Browser (artist, manager, label)
    │  HTTPS
    ▼
 Vercel Edge ── middleware.ts (session check for /app/*)
    │
    ▼
 Next.js App Router
  ├─ Server components (Home, Workspace, Marketplace)      ┌──────────────────────────┐
  ├─ API routes (60) ───────────────────────────────────►  │ Supabase                 │
  │    /api/chat ─► AI SDK ─► AI Gateway ─► LLM providers  │  Auth (JWT, cookies)     │
  │    /api/epk/build ─► EPK engine (deterministic)        │  Postgres + RLS          │
  │    /api/library (new) ─► outputs + versions            │   profiles · outputs     │
  │    /api/billing/* ─► Stripe / RevenueCat webhooks      │   desk_* · catalog_*     │
  │    /api/catalog/* ─► Catana                            │  Storage (assets, audio) │
  └─ Vercel Sandbox (document/video rendering)             └──────────────────────────┘
 Observability: Sentry (errors) · PostHog (funnel) · OpenTelemetry (AI traces)
```

## Layers
| Layer | Lives in | Rule |
|---|---|---|
| Record | `profiles`, `artist_assets`, `catalog_*`, `directory_lists` | The truth. Changed only by the artist or an approved agent action |
| Skills | `lib/skills/catalog.ts` (+ engines like `lib/epk/`) | One contract per skill; tested in CI |
| Agents | `app/api/chat/*`, `lib/agent/*`, desks | Read the record, call allowlisted tools, never invent facts |
| Library | `outputs`, `output_versions` (Phase 2) | Every result saved and versioned |
| Access | `lib/skills/access-rules.ts`, `lib/entitlements.ts`, `lib/tiers.ts` | One rule for billing and chat; fail closed |

## Agent harness (folder map)
The skill's standard folders map onto what already exists:

| Folder (standard) | In this repo |
|---|---|
| agents/ | `agents/agents/*` (orchestrator + desk roles), `lib/desks/config.ts` |
| sub-agents/ | `create_sub_agent` tool, custom desks |
| skills/ | `lib/skills/catalog.ts` (live), `agents/skills/*` (docs, to be generated), `.claude/skills/*` (portable: epk-builder, omaskill) |
| tools/ | `app/api/chat/tools.ts` (use_skill, build_complete_epk, create_document, …), `agents/tools/*.md` |
| functions/ | `lib/epk/epk-builder-engine.ts`, `lib/one-must-act.ts`, `lib/skills/access-rules.ts` |
| knowledge/ | `content/rag/corpus.json`, `rag_chunks`, Academy content, `agents/references/epk/examples` |
| memory/ | `desk_conversations`, `desk_messages`, `rostr_reference_log` |
| instructions/ | `lib/agent/system-prompt.ts`, `agents/instructions/*.md`, `SOUL.md` |
| harness/ | `lib/rostr/*` (runs, hub), `app/api/harness/*` |
| runtime/ | `lib/agent/sandbox.ts`, document/video render routes |
| gateway/ | `@ai-sdk/gateway` with `AI_GATEWAY_API_KEY`, `token_budgets` |
| sandbox/ | Vercel Sandbox (`@vercel/sandbox`) |

## Security
Supabase httpOnly cookie sessions; `middleware.ts` guards `/app/*`; RLS on every tenant
table; zod validation on new routes; EPK HTML escaped, https-only links; previews in
`sandbox=""` iframes; webhook signatures verified; approval required before any agent
publishes, pays, emails or signs on the artist's behalf (Agent of Record rule).

## Performance
Server components by default; static marketing pages; `next/image`; heavy engines run
server-side with a browser fallback (EPK). Targets: < 2s page load, < 200ms API p50 for
library reads.

## Scalability (1 → millions)
| Stage | Artists | Change |
|---|---|---|
| Now | < 1k | Supabase + Vercel as is; per-instance rate limits acceptable |
| Beta | 1k–10k | Move rate limits to Supabase/Redis; index `outputs(user_id, updated_at)` (in spec) |
| Paying | 10k–100k | Supabase Pro + connection pooling; queue skill runs (Workflow SDK); cache marketplace |
| Growth | 100k–1M | Read replicas for public share pages; CDN for shared EPKs; per-tier AI budgets enforced at the Gateway |
| Millions | 1M+ | Partition `outputs`/`desk_messages` by user; multi-region read; formal SLOs and incident response |

The record/library data model stays the same at every stage; only infrastructure changes.

## Deployment pipeline
Local → feature branch → pull request → CI (lint → typecheck → **tests** → build) →
Vercel preview → merge to `main` → Vercel production. Supabase migrations applied in order
(`supabase/migrations/0xx_*.sql`) before the code that needs them.

## Third-party integrations
Stripe + RevenueCat (billing) · Resend (email) · Sentry · PostHog · Composio (connected
accounts) · Catana (catalog) · HeyGen (video) · TypeSafe Jev (quality gate). Voice
(SignalWire) is deferred until it's a validated need.
