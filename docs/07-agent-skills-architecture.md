# 07 — Agent + skills architecture

**One line:** every artist gets one general agent. They unlock **skills** (pay per skill, or all of them with a subscription), and create **sub-agents** (desks) for specific projects. Any skill they own can also be downloaded as a package for their own AI tools.

## 1. The model

| Concept | What it is | Where it lives |
|---|---|---|
| **General agent** | The one Artispreneur agent. Same brain everywhere: web chat, every desk (and texting, when the gateway ships). | `app/api/chat/route.ts`, `lib/agent/system-prompt.ts` |
| **Skill** | A packaged job (e.g. *Get an EIN*, *Create an EPK*): deliverables, what to ask, steps, guardrails, and a playbook the agent follows. | `lib/skills/catalog.ts` (33 packages); price/name in `lib/products.ts` |
| **Entitlement** | Whether this artist can use a skill: `subscription` (All-Access/Pro/Label), `owned` (bought it), `preview` (one free run), or `locked`. | `lib/skills/access.ts` |
| **Sub-agent** | A desk. Six built-in (Main, Business, Press, Release, Booking, Content), each specializing in a set of skills, plus custom project desks the artist or the *Build an Agent* skill creates. | `lib/desks/*`, `create_sub_agent` tool |
| **Package** | A downloadable Claude Code plugin (`.claude-plugin/plugin.json` + `skills/<slug>/SKILL.md`) whose SKILL.md also works as instructions in any AI tool. | `GET /api/skills/[slug]/package` |

## 2. System diagram

```mermaid
flowchart TB
  subgraph Shop["Artist Shop (/services)"]
    Grid["33-skill grid<br/>search · categories"] --> Detail["/services/[slug]<br/>deliverables · steps · guardrails"]
    Detail -- "Buy / All-Access" --> Stripe["Stripe checkout<br/>(purchases, profiles.tier)"]
    Detail -- "Run it" --> Go["/app/desks/go?skill=slug"]
    Detail -- "Download package" --> Pkg["/api/skills/[slug]/package<br/>plugin.json + SKILL.md"]
  end

  subgraph Agent["One agent (/api/chat)"]
    Access["getSkillAccessMap<br/>(tier · purchases · previews)"] --> Index["Skill index in system prompt<br/>(names + unlocked / preview / locked)"]
    Index --> Model["AI Gateway model (AI_MODEL)"]
    Model -- "use_skill(slug)" --> Playbook["Full playbook<br/>(progressive disclosure)"]
    Model -- "create_document / create_video<br/>(skill=slug)" --> Gate["chargeSkillDeliverable<br/>consumes preview · blocks locked"]
    Model -- "create_sub_agent" --> NewDesk["New project desk"]
  end

  subgraph Desks["Sub-agents (desks)"]
    Main["Main Desk"] & Biz["Business"] & Press["Press"] & Rel["Release"] & Book["Booking"] & Content["Content"] & Custom["Custom project desks"]
  end

  Go --> Desks
  Desks -- "desk brief + specialist skills + mission" --> Agent
  Gate --> Library["Desk Library + Canvas"]
  NewDesk --> Custom
  Pkg --> Harness["Artist's own AI<br/>(Claude Code, other tools)"]
```

## 3. How a skill runs (sequence)

```mermaid
sequenceDiagram
  participant A as Artist
  participant D as Desk (sub-agent)
  participant G as General agent
  participant S as Skill access
  A->>D: "Build my EPK" (or Run it from the shop)
  D->>G: message + desk brief + skill index
  G->>G: matches skill → use_skill("create-an-epk")
  G-->>S: access? (subscription / owned / preview / locked)
  alt locked
    G-->>A: brief guidance + price + unlock link (no full deliverable)
  else unlocked or preview
    G->>A: asks for missing facts (playbook "ask first")
    A->>G: facts
    G->>S: create_document(skill="create-an-epk")
    S-->>S: preview? consume it now
    G->>A: finished EPK in Library + Canvas
  end
```

## 4. Rules that keep it honest

- **Progressive disclosure:** the system prompt lists only skill names and status; full playbooks load on demand (`use_skill`), so 33 skills don't bloat every request.
- **Previews are charged at delivery,** not when a playbook is read, so a multi-turn conversation doesn't burn the free run early.
- **Locked means locked:** the agent gives brief guidance and the price, but won't produce a locked skill's full deliverable. The document/video tools refuse to save it.
- **Every playbook** forbids inventing facts and collecting SSNs. Legal and tax skills carry "not legal/tax advice" notes.
- **Sub-agents use the artist's own entitlements;** creating a desk doesn't unlock anything.

## 5. Skill → desk map

| Desk | Skills |
|---|---|
| Main | Business Plan, Build an Agent, Build a Skill |
| Business | EIN, LLC, C-Corp, Bank Account, Expenses, Taxes, Split Sheet, Licensing Brief, Logo, Brand Guidelines, Merch Fulfillment |
| Press | EPK Builder, Artist Bio |
| Release | PRO Registration, Track Registration, Unclaimed Royalties, DSP Setup, Release Engine, Royalty Tracker, Metadata Extractor, Catalog Upload |
| Booking | Playlist Pitching |
| Content | Content Calendar, Social Content Pack, Lyric Video, Video Treatment, YouTube Upload, Engagement Audit, Lyric Transcriber, Merch Designs |

## 6. Known limits (next)

- Skills that need audio (BPM/key, transcription from audio) and image generation (logos, merch art) currently work from what the artist pastes or describes. Their packages say so.
- A custom desk's skills follow its base desk; per-desk skill picking needs a `desks.skills` column (small migration) later.
- Stripe price IDs are still `null` in `lib/products.ts`, so paid checkout needs those wired before charging.
