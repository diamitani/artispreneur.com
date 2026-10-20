# Ask Artie: codebase map (October 19, 2026)

Written before any change, per the fix-agent brief.

## Where Ask Artie lives

| Piece | File | Notes |
| --- | --- | --- |
| Page | `app/(app)/app/page.tsx` | Mounts `AgentHomeClient`; `?seed=` pre-fills a prompt, `?t=` forces a fresh thread |
| Client | `components/agent/AgentHomeClient.tsx` → `AgentChat.tsx` → `ArtispreneurThread.tsx` | assistant-ui `useLocalRuntime`. **One in-memory thread; nothing persisted** (cause of the "reload wipes it" defect) |
| Starter chips, empty state, banner | `components/agent/ArtispreneurThread.tsx` (`STARTERS`, `ThreadEmpty`) | 8 hard-coded chips that ask for data the profile already has; the subtitle always says "Complete Artist profile…" |
| Composer and action bar | same file (`Composer`, `AssistantMessageBase`) | Copy, Regenerate, 👍/👎 have `title` only, no `aria-label`, no "Copied" text, no typing indicator |
| Transport | `lib/agent/adapter.ts` | POST `/api/chat`, parses the UI message stream; non-OK responses become "The agent hit an error: …" (402 got friendly links in the last PR) |
| API | `app/api/chat/route.ts` | Auth, rate limit, budget/credits reservation, system prompt assembly, tools, `streamText` (10 steps) |
| System prompt | `lib/agent/system-prompt.ts` (`SYSTEM_PROMPT`) | Long, product-centric. No rule against inventing account data; no date; MLC not mentioned |
| Prompt assembly order | `app/api/chat/route.ts` | `SYSTEM_PROMPT` + desk brief + **skill index (very large)** + active skill + artist intake + RAG + a "Jev System One" block that says *"immediately execute … Do not ask for permission"* (cause of unconfirmed writes) |
| Tools | `app/api/chat/tools.ts`, `app/api/chat/app-tools.ts` | Directory, documents, EPK, catalog, split sheets, skills, project teams, contacts (`manage_contacts`), submissions (`manage_submissions`), connected-app actions. **No roadmap or profile tool**: so "add a roadmap step" went to submissions |

## Data models

| Data | Where | Used by |
| --- | --- | --- |
| Profile / intake | `profiles.intake` jsonb (migration 013), `lib/intake.ts` (`asIntakeProfile`, 11 fields: name, genre, city, career stage, PRO, EPK status, goal, bottleneck…) | Home, chat (`formatIntakeForSystem`) |
| **The roadmap users see** | `components/home/OnboardingChecklist.tsx`: 5 steps **defined inside a client component**, done-ness derived from data: profile → first master track (`catalog_tracks`) → split sheet (`artist_contracts`) → EPK (ready EPK in library) → Stripe storefront (`connect_accounts`) | Home only. **The server and Artie can't read it.** Bug: Home never passes `hasStripeConnect`, so step 5 can never complete |
| A second "foundation" | `lib/home.ts` (`buildHome`: record, bio, EPK, plan, business) | Home stat tile "x of 5" and "Your foundation" panel: a different 5 from the checklist (flagged, not changed) |
| Project tasks | `project_workspaces.tasks` jsonb (`RoadmapTask`, migration 014), `/api/projects/workspace` | `/app/projects`; the natural store for steps an artist adds |
| Submissions | `artist_submissions` (migration 026) | `manage_submissions` tool, Label HQ |
| Contacts | `artist_contacts` (migration 021) | `manage_contacts` tool. "Contacts aren't available" = the tool's missing-table message |
| Conversations | `desks`, `desk_conversations`, `desk_messages` (009b) + `recordUserTurn`/`recordAssistantTurn` in `lib/desks/server.ts` | Team desks already persist chats, list, open, delete (`DeskChatPanel`); **Ask Artie doesn't use them**. No rename endpoint |
| Usage limits | `lib/budgets.ts`: free = 100,000 tokens/day, 20,000 reserved per message; `lib/ai/paid-budget.ts`; credits (028) behind a flag | Free users stop after ~6 messages because each turn costs ~15–20K tokens. **There's no message count anywhere**, so nothing can be shown |

## Plan (one commit per fix)

1. `lib/roadmap.ts` becomes the single source of truth for the 5 steps (+ steps the artist adds, stored in `project_workspaces.tasks`). Home and Artie both read it. Profile + roadmap are injected at the top of the prompt; `get_roadmap` / `get_profile` tools; grounding rule.
2. `add_roadmap_step` / `update_roadmap_step` with a two-turn confirmation token (a write can't run in the same turn it was proposed). Auto steps can't be marked done by hand; the tool says how to complete them. The reply is built from the re-read state. Remove "do not ask for permission".
3. Ask Artie runs on the user's main desk conversations: history list, New chat, rename, delete, restore on reload (`?c=`), last 30 messages to the model.
4. Free plan = 7 AI messages a day, counted only on success (atomic reserve + refund), token backstop raised so the count is the real limit; composer shows "x of 7 left", warning at 2; friendly limit card with local reset time.
5. Chips built from profile + next step; `help` answered from real capabilities; banner only when the profile is incomplete (same rule as Home); suggestions stay available.
6. System prompt: default to doing, dates relative to today, deep links, release timing, co-writing (writer/publisher shares, split sheets, PROs, The MLC), official sources, off-topic and fraud rules.
7. Polish: aria-labels, tooltips, "Copied", typing indicator; file upload as a TODO with the reason.
