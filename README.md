# Artispreneur

AI-powered business platform for independent music artists. Signed-in artists use two areas: **The Artist Vault** (their record, catalog, contracts, files and every saved output) and **The Artist Shop** (skills, human services, contract templates and the industry directory), plus AI manager agents and the Academy. Live at [www.artispreneur.com](https://www.artispreneur.com).

**Start here:** [`docs/00-game-plan-one-must-act.md`](docs/00-game-plan-one-must-act.md) is the master plan: where the product is today, what "working and ready to scale" means, and the ordered list of engineering work.

## Stack

- Next.js 14 (App Router). Route groups: `(marketing)`, `(app)`, `(epk)`, plus `api/`
- Supabase (Postgres, Auth, row-level security). Migrations are in `supabase/migrations/`
- Stripe (web payments) and RevenueCat (mobile) for billing. Prices live in `lib/tiers.ts`
- Vercel AI Gateway for AI calls
- Sentry (errors), PostHog (analytics), Resend (email)

## Run it locally

```bash
npm install
cp .env.example .env.local   # then fill in the values (see below)
npm run dev                  # http://localhost:3000
```

Useful checks (the same ones CI runs):

```bash
npx tsc --noEmit   # typecheck
npm run lint
npm run build
```

## Environment variables

Every variable is documented in [`.env.example`](.env.example). The minimum to boot the app is the three Supabase keys. Billing, AI, email, and monitoring features each need their own keys. Never commit real keys; `.env*` files are git-ignored.

Before going live, make sure these secrets are set in Vercel: `STRIPE_WEBHOOK_SECRET`, `REVENUECAT_WEBHOOK_SECRET`, `CATANA_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`.

## Deploy

The app is built for Vercel (see `vercel.json`). CI runs lint, typecheck, and build on every pull request to `main`. Before the first production launch, follow [`docs/v1-launch-checklist.md`](docs/v1-launch-checklist.md) (apply database migrations, Stripe setup, cross-account security test). Operations and incident steps are in [`docs/22-runbook.md`](docs/22-runbook.md).

## Where things are

| Path | What it is |
| --- | --- |
| `app/` | Pages and API routes |
| `components/` | UI components |
| `lib/` | Business logic: tiers, rate limiting, Catana (catalogue), AI helpers |
| `lib/contracts/`, `lib/vault/` | Vault Contracts: the 30-template library, the prefill engine, and server data access |
| `content/contracts/library.json` | Contract templates imported from `diamitani/contract_agent` (`node scripts/import-contract-library.mjs <path>`) |
| `supabase/migrations/` | Database schema, in order |
| `agents/` | Source files the app compiles (Rostr review agents, desk souls, skill playbooks); see `agents/README.md` |
| `cloudflare/` | The one agent runtime: one agent (Artie) with skills and specialists, draft runs and background jobs (Cloudflare Worker) |
| `docs/` | PRD, architecture, roadmap, runbook, launch checklist; [`docs/automation-setup.md`](docs/automation-setup.md) for page-reading and form-filling keys |
| `tests/` | Test harness |

## Docs index

- [`docs/00-game-plan-one-must-act.md`](docs/00-game-plan-one-must-act.md): master plan and scorecard
- [`docs/01-prd.md`](docs/01-prd.md): product requirements
- [`docs/03-system-architecture.md`](docs/03-system-architecture.md): system architecture
- [`docs/05-roadmap.md`](docs/05-roadmap.md): roadmap
- [`docs/07-catana-catalogue-architecture.md`](docs/07-catana-catalogue-architecture.md): catalogue system
- [`docs/v1-launch-checklist.md`](docs/v1-launch-checklist.md): launch checklist
- [`docs/22-runbook.md`](docs/22-runbook.md): runbook
- [`docs/24-ceo-review-vault-shop-contracts.md`](docs/24-ceo-review-vault-shop-contracts.md): CEO review of The Artist Vault, The Artist Shop and Vault Contracts
- [`docs/25-design-review-vault-shop.md`](docs/25-design-review-vault-shop.md): design review of those screens
- [`docs/26-design-handoff-vault-contracts.md`](docs/26-design-handoff-vault-contracts.md): developer handoff spec
- [`docs/28-artispreneur-os/`](docs/28-artispreneur-os/README.md): Artispreneur OS plan: workspaces, agent and skill registry, workflow ledger, OpenAI acquisition thesis
