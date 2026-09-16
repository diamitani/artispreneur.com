# Artispreneur.com — System Guide

*Written for Patrick, 2026-09-16. How the whole thing fits together, in plain language.*

---

## 1. The big picture

**artispreneur.com** is one Next.js 14 app (React 18) deployed on Vercel. It has two faces:

| Face | URL prefix | Who sees it | Look |
|---|---|---|---|
| **Marketing site** | `/`, `/academy`, `/directory`, `/services`, `/learn`… wait no — see below | Everyone | Warm editorial light theme |
| **Agent console** | `/app/*` | Signed-in users only | Same warm theme, sidebar shell |
| **Course player** | `/learn/[slug]`, `/academy/dashboard` | Signed-in users only | Console shell |
| **Public Academy** | `/academy`, `/academy/[slug]`, `/academy/certificate/[code]` | Everyone | Marketing chrome |

The code uses **route groups** — the folders named `(marketing)` and `(app)`. These names are invisible in URLs; they're just a way to give different page families different layouts:

- `app/(marketing)/…` → public pages with the marketing header/footer.
- `app/(app)/…` → the console: auth-gated, with the collapsible sidebar shell (`components/console/ConsoleShell.tsx`).

**One design system.** Everything runs on the same CSS variables in `app/globals.css` (`--ap-bg` parchment `#F9F6EF`, `--ap-ink`, `--ap-brand` red `#C0272D`, `--ap-gold` `#F5C100`). There used to be a separate dark "noir" theme for the console — it was retired 2026-09-16 so the whole product looks like one AI app.

**Database:** Supabase Postgres (project `jlwwyfdcdjcoepqjpnvi`, us-west-2). Two domains:
- **Directory** — 41,810 artist-industry listings (table `directory_listings`, public view `directory_listings_public` hides contact info).
- **Academy LMS** — tables `academy_progress`, `academy_certificates`, `academy_gamification` (migration `supabase/migrations/003_academy.sql`).

**Auth:** Supabase Auth (email + password). Server components call `getRequestUser()` / `createServerAuthClient()` from `lib/supabase/server.ts`. The `(app)` layout bounces anonymous visitors to `/login?next=…`.

---

## 2. How a page request flows

```
Browser → Next.js route → (server component) → Supabase (auth + data) → HTML
                         ↘ (client component) → fetch("/api/…") → JSON
```

- **Server components** (default): run on the server, can read the session and query Supabase directly. Used for auth gates and page shells.
- **Client components** (`"use client"`): run in the browser. Used for anything interactive (chat, quizzes, sidebar). They talk to the backend through **API routes** in `app/api/…`.

---

## 3. The agent chat — how it works

```
You type → ArtispreneurThread (assistant-ui) → artispreneurAdapter → POST /api/chat
→ AI Gateway (or mock mode) → streamed text back → renders as markdown
```

The pieces:

1. **`components/agent/ArtispreneurThread.tsx`** — the visible chat UI, built on `@assistant-ui/react` primitives (`ThreadPrimitive`, `ComposerPrimitive`, `MessagePrimitive`). Empty state = centered greeting + hero composer + suggestion chips (the Perplexity pattern). Thread view = Claude-style messages.
2. **`lib/agent/adapter.ts`** — the bridge. Takes the thread's messages, POSTs them to `/api/chat`, and yields the streamed response back chunk by chunk.
3. **`app/api/chat/route.ts`** — the backend. Prepends the **system prompt** (the agent's "system instructions": the service menu + behavior rules — this is the file that defines what the agent *is*), then:
   - If `AI_GATEWAY_API_KEY` is set → streams a real answer from the AI model.
   - If not → streams an honest, labeled **mock response** (placeholder, not AI output).
4. **`app/(app)/app/projects/`** — threads can be grouped into projects; messages persist to `localStorage` via `lib/agent/projects.ts` (browser-side, per device).

**To make the chat truly smart:** set `AI_GATEWAY_API_KEY` in Vercel env. Until then it answers in mock mode and says so.

---

## 4. The Academy LMS — how it works

The learning system has four layers:

### a) Curriculum data — `data/academy-curriculum.ts`
All 17 courses live here as TypeScript data: 3 sections each (Watch → Master the concepts → Apply the knowledge), 3 quiz questions per section (153 total), plus lesson bodies, takeaways, and checklists. **The correct answers live here, server-side only.**

### b) Rules engine — `lib/academy.ts`
Pure functions, no I/O: pass threshold (2 of 3), XP awards (100/section, +25 perfect, +150 course bonus), levels (300 XP each), streaks, badge definitions, certificate code format (`AP-XXXX-XXXX`), and a sanitizer that strips answers before anything reaches the browser.

### c) API routes — `app/api/academy/…`
| Route | What it does |
|---|---|
| `GET /api/academy/curriculum/[slug]` | Public lesson content **with answers stripped** |
| `POST /api/academy/quiz` | Auth required. Checks the previous section was passed, scores answers server-side, saves best score + XP + streak + badges, issues a certificate when all 3 sections pass |
| `GET /api/academy/progress?slug=` | Auth required. Section statuses, lock state, XP |
| `GET /api/academy/dashboard` | Auth required. Level, streak, badges, course %, certificates |
| `GET /api/academy/verify/[code]` | Public. Checks a certificate code is genuine |

**Why server-side scoring?** The browser never sees the answers (the curriculum API strips them), and the score is computed on the server — so nobody can fake a pass by editing page code. That's what makes the certificates *verifiable proof of knowledge*, not just "video was watched."

### d) Pages
- `/academy` + `/academy/[slug]` — public: browse, watch the YouTube video free.
- `/learn/[slug]` — signed-in: the interactive player (video embed, lessons, checklists, quizzes, XP toasts, section locking).
- `/academy/dashboard` — signed-in: level progress, streak, badges, course %, certificate cards.
- `/academy/certificate/[code]` — public: the verifiable certificate.

### Database tables (run `supabase/migrations/003_academy.sql` once)
- `academy_progress` — one row per user × section: best score, attempts, XP earned, pass/fail, completion time. Row-Level Security: users only see their own rows.
- `academy_certificates` — one row per user × course: unique code, issue date.
- `academy_gamification` — one row per user: total XP, level, streaks, badges.

---

## 5. The directory — how it works

- Data: Supabase table `directory_listings` (41,810 rows, seeded 2026-09-15).
- Public visitors query the view `directory_listings_public` (14 columns, **no emails/phones**). Signed-in users see contacts. CSV export is a paid entitlement (`lib/entitlements.ts`).
- Search/filter logic: `lib/directory.ts`. Page: `app/(marketing)/directory/page.tsx`.
- **Needs your Supabase key rotation** (since the 2026-09-14 exposure) before live data flows again.

---

## 6. File map — where things live

```
app/
  (marketing)/            public pages: home, academy, directory, services, login…
  (app)/                  console (auth-gated): app/*, learn/*, academy/dashboard
  api/                    backend: chat, academy/*, directory, auth, catalog…
  globals.css             the ONE theme (warm editorial tokens)
components/
  console/                ConsoleShell + collapsible sidebar + top bar
  agent/                  chat UI (ArtispreneurThread), projects
  marketing/              public-site sections, cards, headings
lib/
  academy.ts              LMS rules (XP, levels, badges, scoring)
  agent/adapter.ts        chat ↔ /api/chat bridge
  supabase/               server + client Supabase helpers, auth
  content.ts              course/service content loaders
  directory.ts            directory search logic
data/
  academy-curriculum.ts   all 17 courses, lessons, 153 quiz questions
supabase/
  migrations/             SQL: 003_academy.sql creates the LMS tables
public/
  covers/academy/         17 course cover images
  artispreneur-logo.png   the red emblem (sidebar, chat)
scripts/
  make-academy-covers.py  cover-art generator
```

---

## 7. Environment variables (Vercel → artispreneur-prod)

| Variable | What it's for | Status |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` + anon key | Browser-safe Supabase access | Set (rotation pending) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only full DB access | Set (rotation pending) |
| `AI_GATEWAY_API_KEY` | Real AI answers in chat (else mock mode) | **You need to add this** |
| `STRIPE_SECRET_KEY` | Payments (Salesgency portal) | Missing — separate track |

---

## 8. Everyday workflows

- **Run locally:** `npm install` → `npm run dev` → http://localhost:3000
- **Typecheck:** `npx tsc --noEmit` (must be clean before commit)
- **Commit style:** small, incremental commits on feature branches; push; deploy to production only with Patrick's explicit approval.
- **Add a quiz question:** edit `data/academy-curriculum.ts` (question + options + `answer` index + `explanation`), commit, deploy. Answers never ship to the browser.
- **Change agent behavior:** edit `SYSTEM_PROMPT` in `app/api/chat/route.ts`.
- **Change the sidebar nav:** edit `SECTIONS` in `components/console/ConsoleSidebar.tsx`.
- **Change the theme:** edit the `:root` tokens in `app/globals.css` — everything follows.

---

## 9. What's still yours to unblock (2026-09-16)

1. **Supabase sign-in** (card sent in chat) → I run `003_academy.sql` → Academy LMS goes live.
2. **Supabase key rotation** (since 9/14 exposure) → directory live data returns.
3. **`AI_GATEWAY_API_KEY`** → the agent chat gives real AI answers instead of mock mode.
4. **Production deploy approval** → I ship the console redesign + LMS to artispreneur.com.
