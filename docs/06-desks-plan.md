# 06 — Desks: build plan + system diagram

**One line:** a Desk is a workspace for one side of the artist's business. Each desk has its own AI agent, its own saved conversations, a **Library** (CMS of finished outputs), and a **Canvas** (a board where those outputs and notes live visually).

> "Learn it in the Academy. Find who in the Directory. Automate it in Services. **Run it all from your desks.**"

---

## 1. The desks (auto-created for every artist)

| Desk | What happens here | Output types (Library collections) |
|---|---|---|
| **Main Desk** | HQ. Weekly priorities, cross-desk planning, anything that doesn't fit elsewhere | Plan, Note, Doc |
| **Business Desk** | Business plan, split sheets, contracts, budgets, EIN/LLC walkthroughs | Plan, Contract, Budget, Checklist |
| **Press Desk** | Bios, EPKs, press releases, media pitches | Bio, EPK, Press release, Pitch |
| **Release Desk** | Rollout plans, distribution, PRO/royalty registration | Rollout plan, Checklist, Budget |
| **Booking Desk** | Venue research (live directory), tour plans, booking pitches | Pitch, Target list, Tour plan |
| **Content Desk** | Captions, threads, video concepts, newsletters | Caption set, Video concept, Newsletter |

Artists can also add **custom desks** (e.g. "Sync Desk", "Merch Desk") that inherit a base desk's agent.

## 2. How a desk works (the loop)

1. The artist opens a desk and clicks a **starter** (e.g. *Write my bio*) or types a request.
2. The desk's agent (same core agent, plus a desk-specific brief) asks for any missing facts, then produces the deliverable.
3. The deliverable is **saved automatically to the desk Library** and appears on the **Canvas**.
4. The artist edits it in the Library editor, moves it from **Draft → In review → Final**, then copies it or downloads it.
5. Every conversation is **saved** and can be reopened from the desk's chat history.
6. The artist rates answers and outputs 👍/👎 (with an optional note). Those ratings, plus the automated test suite, are the **evaluation loop** that improves the agents.

## 3. System diagram

```mermaid
flowchart LR
  subgraph Browser["Artist's browser (Next.js client)"]
    Home["/app/desks<br/>Desk grid"]
    WS["/app/desks/[id]<br/>Desk workspace"]
    Canvas["Canvas<br/>drag cards + notes"]
    Lib["Library (CMS)<br/>filter · edit · status · export"]
    Chat["Desk chat panel<br/>saved conversations · 👍/👎"]
    WS --> Canvas & Lib & Chat
  end

  subgraph API["Vercel serverless (Next.js API routes)"]
    DesksAPI["/api/desks<br/>list · create · auto-provision"]
    ItemsAPI["/api/desks/[id]/items<br/>CRUD + canvas position"]
    ConvAPI["/api/desks/[id]/conversations<br/>history"]
    FbAPI["/api/desks/feedback<br/>ratings"]
    ChatAPI["/api/chat<br/>desk brief + tools + persistence"]
    RunAPI["/api/services/run<br/>ROSTR proxy (existing)"]
  end

  subgraph AI["AI layer"]
    GW["Vercel AI Gateway<br/>model = AI_MODEL env"]
    Tools["Tools: search_directory · create_document<br/>(saves to desk) · EPK variant/validate"]
  end

  subgraph Data["Supabase Postgres (RLS: owner-only)"]
    T1[(desks)]
    T2[(desk_items)]
    T3[(desk_conversations)]
    T4[(desk_messages)]
    T5[(desk_feedback)]
    T6[(service_runs<br/>cost log)]
    T7[(directory_listings)]
  end

  subgraph Obs["Quality + observability"]
    OTel["OpenTelemetry traces<br/>(@vercel/otel)"]
    Evals["npm run evals<br/>test cases per desk → scored report"]
  end

  Home --> DesksAPI --> T1
  Canvas & Lib --> ItemsAPI --> T2
  Chat --> ChatAPI
  Chat --> ConvAPI --> T3 & T4
  Chat & Lib --> FbAPI --> T5
  ChatAPI --> GW
  ChatAPI --> Tools --> T2 & T7
  ChatAPI --> T3 & T4 & T6
  ChatAPI -. spans .-> OTel
  RunAPI -. "ROSTR runtime (when live)" .-> ROSTR[(ROSTR)]
  Evals --> GW
  T5 -. "real-artist ratings feed new test cases" .-> Evals
```

## 4. Data model

```mermaid
erDiagram
  desks ||--o{ desk_items : holds
  desks ||--o{ desk_conversations : has
  desk_conversations ||--o{ desk_messages : contains
  desk_conversations ||--o{ desk_items : produced
  desks ||--o{ desk_feedback : rated
  desks {
    uuid id PK
    uuid user_id
    text kind "main|business|press|release|booking|content|custom"
    text base_kind "which agent brief a custom desk uses"
    text name
    text tagline
    int position
  }
  desk_items {
    uuid id PK
    uuid desk_id FK
    text type "bio|epk|pitch|plan|note|..."
    text title
    text body "markdown"
    text status "draft|review|final"
    text source "agent|manual|rostr"
    uuid conversation_id FK
    int canvas_x
    int canvas_y
  }
  desk_conversations {
    uuid id PK
    uuid desk_id FK
    text title
    int message_count
  }
  desk_messages {
    uuid id PK
    uuid conversation_id FK
    text role "user|assistant"
    text content
  }
  desk_feedback {
    uuid id PK
    uuid desk_id FK
    uuid conversation_id
    uuid item_id
    int rating "-1 or 1"
    text note
    text excerpt
  }
```

## 5. Build phases

| # | Phase | Ships |
|---|---|---|
| 1 | **Foundation** | Migration `009_desks.sql`, desk config (6 desks, briefs, starters, output types), server helpers |
| 2 | **APIs** | Desks, items, conversations, feedback routes. Auth on every route, owner-only queries |
| 3 | **Agent wiring** | `/api/chat` takes `deskId` + `conversationId`: desk brief in the system prompt, saves every message, `create_document` saves straight into the desk Library |
| 4 | **UI** | Desk grid, desk workspace (Canvas / Library / Chat), item editor, sidebar entry |
| 5 | **Quality** | 👍/👎 on answers + outputs, OpenTelemetry tracing, `npm run evals` suite |
| 6 | **ROSTR (next)** | When the ROSTR runtime is live: desk starters route through `/api/services/run`, results land in the Library with `source = rostr` |

## 6. Honest notes / blockers

- **Model:** the desk agent reads the model from the `AI_MODEL` env var (default `openai/gpt-4o-mini`). "JEV" isn't a model ID we could find in the codebase, and the AI Gateway model list isn't reachable from the build container. Set `AI_MODEL` to the exact Gateway model ID in Vercel and every desk switches over.
- **ROSTR:** `rostr-paper.vercel.app` currently returns *"This deployment is temporarily paused"* (Vercel 402 / billing). The ROSTR runtime (`ROSTR_API_URL` + `ROSTR_API_KEY`) isn't configured in this app either, so `/api/services/run` stays in honest mock mode. Desks are built so ROSTR drops in at phase 6 without UI changes.
- **One-time setup:** run `supabase/migrations/009_desks.sql` in the Supabase SQL editor. Until then, the Desks page shows a friendly "one-time setup" screen instead of breaking.

---

## 7. Runbook (what to do after this ships)

### One-time setup (5 minutes)
1. **Database:** Supabase → SQL Editor → New query → paste `supabase/migrations/009_desks.sql` → Run. Then do the same with `010_desk_item_payload.sql`.
2. **AI key:** make sure `AI_GATEWAY_API_KEY` is set on the Vercel project that serves your domain (Production + Preview), then redeploy.
3. **Model (optional):** set `AI_MODEL` to the exact Gateway model ID you want every desk to use, then redeploy.
4. Open `/app/desks`. Six desks appear automatically.

### Tracing: see what the agent did on every request
- Already on. `instrumentation.ts` registers `@vercel/otel` + the AI SDK OpenTelemetry integration, so every chat creates a trace: the model call, each tool call (directory search, create_document), tokens, and timing.
- **Where to look:** Vercel → your project → **Observability** (traces are grouped by function: `chat`, `desk:press`, `desk:booking`, …).
- **Want prompt-level detail in a dedicated tool?** Create a free Langfuse (or Braintrust/Honeycomb) project, copy its OTLP endpoint + auth header, and set `OTEL_EXPORTER_OTLP_ENDPOINT` + `OTEL_EXPORTER_OTLP_HEADERS` in Vercel. No code change.
- Costs stay in the `service_runs` table (now tagged per desk, e.g. `desk:press`).

### Evaluations: make the agents better for artists
Two halves, both built in:
1. **Artist ratings (live):** 👍/👎 on every answer and on every Library output (👎 asks "what was wrong?"). Stored in `desk_feedback`.
2. **Test suite (on demand):** `npm run evals` sends 10 realistic artist requests across the desks to the real agent (same prompt, same model) and scores each one:
   - **Automatic checks:** did it ask before assuming? Did it produce the document? Did it search the directory before naming venues? Did it avoid invented stats and repeating an SSN?
   - **AI grader:** scores each answer 1–5 against a written rubric.
   - `npm run evals -- --feedback` also prints recent 👎 notes from real artists. Turn repeat complaints into new cases in `scripts/evals/cases.ts`.

**The loop:** artists 👎 something → add it as a case → change the desk brief in `lib/desks/config.ts` or the core prompt in `lib/agent/system-prompt.ts` → `npm run evals` → ship when the score goes up and nothing regresses.

To run evals locally, put `AI_GATEWAY_API_KEY=...` in a `.env.local` file at the repo root (never commit it), then run `npm run evals`.

---

## 8. Content engine: video + exports (phase 2)

```mermaid
flowchart LR
  Chat["Desk agent"] -- create_video --> Spec["VideoSpec<br/>(scenes · format · style)"]
  Spec --> Compile["lib/video/hyperframes.ts<br/>deterministic compiler"]
  Compile --> Preview["Live preview<br/>(chat card + Library)"]
  Compile --> Zip["HyperFrames project .zip"]
  Zip -- "Render MP4" --> HeyGen["HeyGen cloud<br/>/v3/hyperframes/renders"]
  Zip -- download --> CLI["npx hyperframes render<br/>(artist's computer)"]
  Lib["Library output (Markdown)"] --> PPTX["PowerPoint .pptx<br/>(in browser, branded)"]
  Lib -- Composio --> Slides["Google Slides"]
  Lib -- Composio --> Docs["Google Docs"]
  Lib -- Composio --> Canva["Canva design"]
```

- **Video:** the agent never writes raw HTML. It fills a small script (scenes, format, style), and code compiles it into a HyperFrames composition. Verified with the official CLI: `hyperframes lint` (0 errors) and `hyperframes snapshot` frames render correctly.
  - **Render MP4** uses HeyGen's cloud (same API the `hyperframes cloud render` command uses). Needs `HEYGEN_API_KEY`.
  - **Project (.zip)** is a standard HyperFrames project: unzip → `npm run render` (Node 22+ and FFmpeg), `npm run dev` to edit live, `npm run publish` for a share link.
- **Exports** (Library editor → Export):
  - **PowerPoint:** built in the browser, Artispreneur brand (red/gold, Georgia/Arial). No setup.
  - **Google Slides / Google Docs:** Composio actions `GOOGLESLIDES_CREATE_SLIDES_MARKDOWN` and `GOOGLEDOCS_CREATE_DOCUMENT_MARKDOWN` on the artist's connected account.
  - **Canva:** Composio `CANVA_POST_DESIGNS` creates a new presentation design; the .pptx downloads alongside so the artist can import the content (Canva's API has no "fill from text" call).
  - Artists connect Canva / Google Slides / Docs / OneDrive on **Connections**. Needs `COMPOSIO_API_KEY` plus each toolkit's auth config enabled in the Composio dashboard.
- **Homepage:** "How it works" is now a live, auto-playing agent console demo (Ask → Build → Ship) with a "Ships to" strip, linking to `/app/desks`.
