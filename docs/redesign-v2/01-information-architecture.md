# 01 — Information architecture v2: the Artist Record model

Source of truth in code: `lib/ia.ts`. If this doc and that file disagree, the file wins.

> **Superseded by IA v3 (2026-10-06).** Record and Library merged into **The Artist Vault** (`/app/vault`), and Marketplace became **The Artist Shop** (`/app/shop`). Four sections: Home · The Artist Vault · The Artist Shop · Agents. Old URLs redirect. See `docs/24-ceo-review-vault-shop-contracts.md`.

## The idea

HubSpot works because every tool reads and writes one contact record. Artispreneur does the same with one **artist record**. The app is organized around the artist, not around features:

| Section | Question it answers | Route | Pages inside |
|---|---|---|---|
| **Home** | What should I do next? | `/app/home` | Today, Learning (`/academy/dashboard`) |
| **Record** | Who am I, on paper? | `/app/record` | Overview, Profile & materials (`/app/profile`), Catalog (`/app/catalog`), Connections (`/app/connections`) |
| **Library** | What have I made? | `/app/library` | All outputs, EPKs (`/app/epk`), Projects (`/app/projects`) |
| **Marketplace** | What can I get done? | `/app/marketplace` | Skills, Services (`/services`), Industry directory (`/directory`) |
| **Agents** | Who does the work? | `/app/agents` | All agents, Ask Artie (`/app`), Desks (`/app/desks`) |
| Settings | Account, plan, billing | `/app/settings` | — |

Twelve-plus menu items became five.

## Site map

```mermaid
flowchart TB
  subgraph Public["Public site (no account)"]
    H["/ Home"] --> HOW["/#how How it works"]
    H --> SV["/services Marketplace"]
    SV --> SVD["/services/[slug] Skill detail"]
    H --> DIR["/directory Industry directory"]
    H --> AC["/academy Academy"]
    H --> AR["/artists Artist showcase"]
    H --> PR["/pricing"]
    H --> FM["/for-managers"]
    H --> IN["/intake Free roadmap"]
    H --> LG["/login · /signup"]
    EPKP["/epk/[slug] · /artist/[slug] Public pages"]
  end

  subgraph App["Signed-in app (App Shell v2)"]
    AH["Home /app/home"]
    RC["Record /app/record"] --> RP["/app/profile"] & RCat["/app/catalog"] & RCon["/app/connections"]
    LB["Library /app/library"] --> LE["/app/epk"] & LP["/app/projects"]
    MK["Marketplace /app/marketplace"]
    AG["Agents /app/agents"] --> AA["/app Ask Artie"] & AD["/app/desks → /app/desks/[id]"]
    ST["Settings /app/settings"]
  end

  IN --> LG --> AH
  SVD -- "Run it" --> AD
  MK -- "Run it" --> AD
  AD -- "saves" --> LB
  EPKP -- "Made with Artispreneur" --> IN
```

## The core loop

```mermaid
flowchart LR
  R["1 · Record\nprofile, catalog, materials"] --> S["2 · Run a skill\nMarketplace or Home"]
  S --> A["3 · Agent drafts\ndesk reads the record"]
  A --> L["4 · Saved to Library\ndated, searchable"]
  L --> SH["5 · Share or export\nlink, PDF"]
  SH --> N["6 · Next action\nHome ranks what's next"]
  N --> S
  SH -. "new artists arrive" .-> R
```

## Route map: old → new

Nothing was deleted. Old routes either redirect or now live inside a section.

| Old route | v1 menu label | v2 home | Behaviour |
|---|---|---|---|
| `/app` | Home (chat) | Agents → Ask Artie | Unchanged, full-height |
| `/app/overview` | Workspace | Home | **Redirects** to `/app/home` |
| `/app/agent-services` | Marketplace | Marketplace | **Redirects** to `/app/marketplace` |
| `/app/desks`, `/app/desks/[id]` | Agents | Agents → Desks | Unchanged |
| `/app/projects`, `/app/projects/[id]` | Living Projects | Library → Projects | Unchanged |
| `/app/epk` | My EPKs | Library → EPKs | Unchanged |
| `/app/catalog`, `/app/catalog/upload` | Master Catalog | Record → Catalog | Unchanged |
| `/app/profile` | (none) | Record → Profile & materials | Unchanged |
| `/app/connections` | (none) | Record → Connections | Unchanged |
| `/academy/dashboard`, `/learn/[slug]` | Academy & Lessons | Home → Learning | Unchanged |
| `/directory` | Directory | Marketplace → Industry directory | Public page |
| `/app/settings` | Settings | Settings | Unchanged |

## How each new page stays connected to the backend

| Page | Reads | Writes | Run / navigation |
|---|---|---|---|
| Home `/app/home` | `profiles.intake`, counts from `artist_assets`, `catalog_tracks`, `epk_packages`, `desk_items`, `directory_lists`; recent `desk_items` + `epk_packages` (via `lib/record.ts`) | — | Next actions link to `/intake`, `/app/catalog/upload` or `/app/desks/go?skill=…` |
| Record `/app/record` | Same record model | — (edits go through `/intake`, `/app/profile`) | Links into each record module |
| Library `/app/library` | `desk_items` (+ desk names from `desks`), `epk_packages` | — | Item → `/app/desks/[id]`; EPK → `/app/epk` |
| Marketplace `/app/marketplace` | `lib/skills/catalog.ts` + `lib/skills/flagship.ts` | — | Flagship → `/app/desks/go?skill=slug` (existing route); others → `/services/[slug]` (rule in `lib/skills/run.ts`) |
| Agents `/app/agents` | `desks` (after `ensureDefaultDesks`) + `lib/desks/config.ts` | Creates default desks if missing (existing helper) | Desk → `/app/desks/[id]`; Artie → `/app` |
| Shell | `profiles.tier` for the plan badge | — | ⌘K searches `lib/ia.ts` + all skills |

All reads use the existing server-only service client after resolving the signed-in user (same pattern as the current catalog page). Every read fails soft: if a table is missing, the page shows "unavailable", never an invented number.

## Navigation rules

1. One primary (red) button per screen, worded as the outcome.
2. Section sub-menus open only for the active section, so the rail never shows more than ~9 rows.
3. Mobile (< 1024px): top bar + bottom tab bar with the same five sections. Chat and desk workspaces hide the tab bar so their input stays reachable.
4. ⌘K / Ctrl+K opens search from anywhere: every page in the IA plus every skill.
5. Sign-in lands on Home. Sign-up still goes to `/intake` first.
