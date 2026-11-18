# Information Architecture v3 — "Vault + Shop" Model

## Architecture Overview

The Information Architecture (IA) defines the signed-in navigation structure for Artispreneur.com. It uses a **"Vault + Shop"** model with four primary sections.

## IA Sections

### 1. Home (`/app/home`)
- **Purpose**: Your next moves, career progress, and latest outputs
- **Owner**: Home section
- **Legacy Routes**: `/app/overview`
- **Links**:
  - Today — Next actions and progress
  - Learning — Academy progress and lessons

### 2. The Artist Vault (`/app/vault`)
- **Purpose**: Everything the artist OWNS: record, catalog, contracts, files, outputs, EPKs, projects
- **Owner**: Vault section
- **Legacy Routes**: `/app/record`, `/app/profile`, `/app/workspace`, `/app/catalog`, `/app/connections`, `/intake`, `/app/library`, `/app/epk`, `/app/projects`
- **Links**:
  - Overview — Your Vault at a glance
  - Contracts — Private agreements, pre-filled from your record
  - Catalog — Masters, ISRCs, splits and audio
  - Files & profile — Private files and facts agents use
  - Outputs — Docs, bios, pitches, plans and more
  - EPKs — Press kits with readiness scores
  - Projects — Plans, tasks and roadmaps
  - Connections — Linked accounts and integrations

### 3. The Artist Shop (`/app/shop`)
- **Purpose**: Everything the artist can GET DONE: skills, services, directory
- **Owner**: Shop section
- **Legacy Routes**: `/app/marketplace`, `/app/agent-services`, `/learn`
- **Links**:
  - Skills — Run a skill, get a finished deliverable
  - Services — Book human experts
  - Industry directory — Curators, venues, press and more

### 4. Agents (`/app/agents`)
- **Purpose**: Artie (the main agent) and the specialist teams
- **Owner**: Agents section
- **Legacy Routes**: `/app/desks`
- **Links**:
  - All agents — Artie and the seven teams
  - Ask Artie — Chat with your main agent
  - Teams — Specialist workspaces

## IA Navigation Logic

### Section Detection
The `sectionForPath()` function determines which primary section owns a given path:

```typescript
export function sectionForPath(path: string): SectionId | null {
  if (path === "/app") return "agents";
  let best: { id: SectionId; len: number } | null = null;
  for (const section of IA_SECTIONS) {
    for (const prefix of section.owns) {
      if ((path === prefix || path.startsWith(`${prefix}/`)) && (!best || prefix.length > best.len)) {
        best = { id: section.id, len: prefix.length };
      }
    }
  }
  return best?.id ?? null;
}
```

### Key Rules
1. `/app` → Agents (main agent chat)
2. `/app/home`, `/app/overview` → Home
3. `/app/vault` and all sub-routes → Vault
4. `/app/shop` and all sub-routes → Shop
5. `/app/agents` and all sub-routes → Agents
6. `/app/settings` → Always appears as Settings link

## Legacy Route Redirects

The following legacy routes are preserved but redirect to their new sections:
- `/app/record` → Vault
- `/app/marketplace` → Shop
- `/app/agent-services` → Shop

## Access Tiers

| Tier | Access |
|------|--------|
| Free | Directory browsing, Academy previews, one free preview per service |
| All-Access ($9.99/mo) | Unlimited service runs, CSV export, 5x token budget |
| Label ($99/mo/seat) | Roster dashboard, team seats, consolidated royalty analytics |

## Files

- **Primary**: `lib/ia.ts` — Single source of truth for signed-in navigation
- **Reference**: `lib/brand.ts` — Product areas configuration
- **Usage**: App shell, command palette, and docs all read this file

## Design Principles

1. **Single Source of Truth**: `IA_SECTIONS` is the canonical navigation definition
2. **Deep Link Preservation**: Old routes are NOT removed; each section claims legacy routes
3. **Client-Safe**: No server imports; usable in browser context
4. **Search Consistency**: Menu, search, and site map can never drift apart
5. **Fail Closed**: Missing data defaults to "free" tier access

---
*Information Architecture Document*
*Version: 3*
*Last Updated: 2026-10-06

---

# System Architecture — Backend Technical Analysis

## Overview

Artispreneur.com is built on Next.js 14 with React Server Components, providing a modern, server-first architecture optimized for performance and developer experience.

## Technology Stack

| Layer | Technology |
|-------|-------------|
| Framework | Next.js 14 (React Server Components) |
| Language | TypeScript |
| Database | Supabase (PostgreSQL) |
| AI Provider | OpenAI + Typesafe AI Jev |
| Integrations | Composio API |
| Payments | Stripe Connect |
| Auth | Supabase Auth |
| Deployment | Vercel |
| Monitoring | Sentry, Vercel Analytics |

## Core Architecture Components

### 1. **Frontend Architecture** (`app/`)
- **Pages**: React Server Components with App Router
- **API Routes**: Edge functions for API endpoints
- **Middleware**: Authentication and session management
- **Static Site**: Marketing pages with ISR

### 2. **Database Layer** (`lib/supabase/`)
```
Supabase Client Architecture:
├── Service Role Client (bypasses RLS)
│   └── API Routes: All data operations
├── Anon SSR Client
│   └── Auth session handling
│   └── Bearer token validation
└── Access Control
    ├── profiles.tier (subscription tier)
    ├── purchases (payment history)
    └── service_previews (quota tracking)
```

### 3. **Agent System** (`lib/agent/`)

#### Main Agent (Artie)
- **Role**: "Artie, the Artispreneur master agent — the artist's day-to-day career operating partner"
- **Brand Voice**: "Art Means Business" — Direct, encouraging, specific
- **Safety**: Facts-only boundary, claim verification first

#### Specialist Desks (7+ domains):
- Press/PR
- Release Distribution
- Business/Legal
- Booking/Touring
- Sync/Licensing
- Content Creation
- General Inquiry

#### Key Modules:
- `jev.ts` — TypeSafe AI integration for intent classification
- `system-prompt.ts` — Core agent instructions
- `adapter.ts` — Chat interface adapter

### 4. **Skill System** (`lib/skills/`)

#### Product Catalog (`lib/products.ts`)
- Canonical source of truth for all sellable products
- EPK Builder ($29) — one-time purchase
- All-Access ($9.99/mo) — subscription
- Label ($99/mo/seat) — team tier
- Directory Download ($19.99) — one-time unlock

#### Skill Packages (`lib/skills/catalog.ts`)
- 20+ Artist Shop skills
- Each package includes: deliverables, inputs, steps, guardrails, playbook
- Client-safe definitions (no server imports)

### 5. **API Layer** (`app/api/`)

#### Key Endpoints:
- `/api/health` — System health check
- `/api/chat` — Main AI agent streaming endpoint
- `/api/artist-listing` — Public artist pages
- `/api/catalog/*` — Music catalog operations
- `/api/epk/*` — EPK builder workflows
- `/api/integrations/*` — Composio connections
- `/api/ledger-sql` — Enterprise SQL tests

#### API Patterns:
- Server-only implementations
- Supabase service client for all data access
- Entitlement checks before operations
- Token budget reservations

### 6. **Authentication Flow**

```
1. User visits /app/*
2. Middleware.ts intercepts request
3. Session refresh via Supabase SSR client
4. Cookies updated in response
5. Server Components call getUser()
6. User context available in Server Components
7. API routes validate via Bearer token or session cookies
```

### 7. **AI Integration Pipeline**

```
User Message
    ↓
evaluateSkillIntent() (Jev classifier)
    ↓
Skill gate check (entitlements.ts)
    ↓
Token budget check (budgets.ts)
    ↓
Tool definitions (tools.ts, app-tools.ts)
    ↓
streamText() with model provider
    ↓
Cost logging (logRun)
    ↓
Settlement (settlePaidAi)
```

### 8. **Security Model**

**Zero Trust Principles:**
1. No service keys in browser
2. All SQL access via service-role client
3. Entitlement checks in code (not RLS)
4. Fail closed on any error

**Access Control:**
- Anonymous → `directory_listings_public`
- Signed-in → `directory_listings`
- Tier checks via `getTier()`, `hasTierAtLeast()`
- Service run gates via `authorizeServiceRun()`

### 9. **Data Flow Examples**

#### Artist Profile Update:
1. PUT `/api/artist-listing`
2. `getRequestUser()` validates auth
3. `cleanListingInput()` sanitizes data
4. `saveOwnListing()` updates database
5. Response returned with updated profile

#### Chat with Artie:
1. Client sends messages to `/api/chat`
2. Middleware ensures valid session
3. `evaluateArtistIntent()` classifies message
4. `streamText()` generates response with tools
5. Tools execute (directory search, document creation, etc.)
6. Response streamed to client
7. `logRun()` records usage for billing

#### EPK Build:
1. User initiates skill: "Build my EPK"
2. `evaluateSkillIntent()` routes to EPK Builder
3. `getArtistContext()` loads catalog data
4. `buildDeskBrief()` creates task list
5. `validate_epk` tool validates claims
6. `build_complete_epk` generates web page + PDF
7. Saved to user's EPK collection

### 10. **Component Directory Structure**

```
lib/
├── agent/           # Main agent logic
│   ├── adapter.ts   # Chat interface
│   ├── jev.ts       # Intent classification
│   ├── model.ts     # Model configuration
│   └── system-prompt.ts
├── skills/          # Skill definitions
│   ├── catalog.ts   # Skill packages
│   ├── prompt.ts    # Skill prompts
│   └── access.ts    # Skill permissions
├── catalog/         # Music catalog operations
├── entitlements.ts  # Subscription tier checks
├── products.ts      # Product catalog
├── ia.ts            # Information architecture
├── middleware.ts    # Auth middleware
└── supabase/        # Database clients

app/
├── api/             # Route handlers
│   ├── chat/
│   ├── catalog/
│   ├── epk/
│   └── ...
├── (marketing)/     # Public marketing pages
└── (app)/           # Authenticated console pages

components/
├── agent/           # Agent UI components
├── vault/           # Vault-related UI
├── shop/            # Marketplace UI
└── ui/              # Shared UI primitives
```

### 11. **Environment Configuration**

**Required Environment Variables:**
- `SUPABASE_URL` — Database URL
- `SUPABASE_ANON_KEY` — Public key
- `SUPABASE_SERVICE_ROLE_KEY` — Server key (never in browser)
- `NEXT_PUBLIC_SUPABASE_URL` — Client URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Client key

**Optional:**
- `AI_GATEWAY_API_KEY` — AI provider
- `TYPESAFE_API_KEY` — Intent classifier
- `COMPOSIO_API_KEY` — External integrations
- `HEYGEN_API_KEY` — Video generation

### 12. **Testing & Quality**

```bash
# Unit & Integration Tests
npm test

# EPK Preview
npm run epk:preview

# Build Agents
npm run agents:build

# Health Check
GET /api/health
```

### 13. **Audit Checklist**

✅ **Verified:**
- [x] Single source of truth for IA (`lib/ia.ts`)
- [x] Supabase service client pattern
- [x] Tier-based access control
- [x] Entitlement checks everywhere
- [x] AI provider abstraction
- [x] Chat streaming implementation
- [x] Error handling patterns
- [x] Cost tracking
- [x] Security (no service keys in browser)

⏳ **Needs Review:**
- [ ] Full EPK builder implementation status
- [ ] Composio integration workflow
- [ ] Database schema documentation
- [ ] API rate limiting specifics
- [ ] Monitoring dashboard setup

## Conclusion

This analysis provides a comprehensive view of Artispreneur.com's backend and information architecture. The system is built for scalability, security, and developer experience, with clear boundaries between components and fail-safe patterns throughout.

Key Strengths:
1. **Clear separation of concerns** between IA, API, and agent logic
2. **Zero-trust security model** with service-role client pattern
3. **Single source of truth** for products and navigation
4. **Comprehensive testing** infrastructure
5. **Modern stack** (Next.js 14, TypeScript, Supabase)

Ready for future audits and onboarding.