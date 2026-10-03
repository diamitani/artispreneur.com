# Sitemap — current routes and the redesign

## Public routes (stay as they are)
`/` · `/pricing` · `/services` and `/services/[slug]` (public marketplace) · `/academy`,
`/academy/[slug]`, `/academy/certificate/[code]` · `/directory`, `/directory/[id]` ·
`/artists`, `/artists/[slug]`, `/artist/[slug]` · `/epk/[slug]` (public EPK) · `/audit` ·
`/prompts` (new: 257-prompt library) · `/start` · `/free` · `/first-session` · `/for-managers` · `/intake` · `/login` · `/signup` ·
`/legal/privacy`, `/legal/terms`, `/legal/refunds` · `/billing/success`, `/billing/cancel`

## App: 12+ menu items → 5

| New section | New route | Absorbs (current route) | Redirect |
|---|---|---|---|
| **Home** | `/app/home` | `/app/overview`, onboarding checklist | `/app/overview` → `/app/home` |
| **Workspace** | `/app/workspace` | `/app/profile` (Record tab), `/app/epk` + desk items (Library tab), `/app/projects` (Projects tab), directory lists (Contacts tab), `/app/catalog` (Catalog tab) | each old route → its tab |
| **Marketplace** | `/app/marketplace` | `/app/agent-services`, in-app skill shop | `/app/agent-services` → `/app/marketplace` |
| **Agents** | `/app` (chat stays the default) | `/app/desks`, `/app/desks/[id]` | none (kept) |
| **Settings** | `/app/settings` | `/app/connections` (Connections tab) | `/app/connections` → tab |

Academy dashboard (`/academy/dashboard`) moves under Marketplace → Academy shelf.

## Shipped (October 2, 2026)
`/app/home`, `/app/workspace?tab=library|record|projects|contacts|catalog`, `/app/marketplace` and
`GET /api/library` are live in code. `/app/overview`, `/app/agent-services` and `/app/profile`
forward to them (temporary redirects). `/app/epk`, `/app/catalog`, `/app/projects` and `/app/desks` still work directly.

`GET /api/skills/export-all` (download everything, signed in) and `GET /api/prompts/export` (public prompt downloads) are live too.

## Route details (new and changed)
| Route | Access | Purpose | Key components |
|---|---|---|---|
| `/app/home` | Signed in | Goal, stage, readiness, next 3 actions | StageChecklist, NextActions, RecentOutputs |
| `/app/workspace` | Signed in | Artist record, library, projects, contacts, catalog (tabs) | RecordForm, LibraryList, ProjectBoard |
| `/app/workspace/library/[id]` | Owner | One output: preview, versions, update, share, download | OutputViewer, VersionList, ShareDialog |
| `/app/marketplace` | Signed in | Skills / Workflows / Services / Academy shelves | ShelfTabs, SkillCard (with preview), RunButton |
| `/app/marketplace/[slug]` | Signed in | Run page: form prefilled from record + live preview | SkillForm, LivePreview, RunStatus |
| `/app` | Signed in | Chat with the agent team | Thread, DeskSwitcher |
| `/app/settings` | Signed in | Account, billing, connections, data | Tabs |

## API routes (60 today)
Unchanged except: new `GET/POST /api/library` (unified outputs with versions) and
`POST /api/library/[id]/update` (rebuild from the record). `/api/epk/*` and
`/api/desks/[id]/items/*` keep working and write into the library.
