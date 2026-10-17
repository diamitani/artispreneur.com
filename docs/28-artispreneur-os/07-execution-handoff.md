# K · Execution Handoff: Artispreneur OS

## 1. Execution context

| | |
| --- | --- |
| **Done so far** | Backend QA pass (Oct 17, 2026): 4 blockers fixed on branch `claude/pensive-franklin-65hnmy` (commit `bebbd04`): Connect product creation auth, server-side checkout pricing and fees, marketplace listing auth and ownership, fake sellers removed. `tests/mcp.test.ts` added to `npm test`. This POP package written. |
| **Handed off** | The first Necessity and Anxiety tasks a build agent can do without Patrick's account access: **D1.1** (registry compiler), **D1.3** (3 flagship IP skills), **D1.4** (workspace and ledger migrations, local only), plus **PreD.4** (`.env.example`). |
| **Not handed off (🔑 Patrick only)** | PreD.1 merge/deploy, PreD.2 production env flags, PreD.3 production migration repair, PreD.5 the OpenAI demo, PreD.6 legal paper. |
| **Expected output** | One PR per task, each with CI green, tests for the new behaviour, and a short description in plain English. |

## 2. The execution prompt (copy and paste into Claude Code, opened on `diamitani/artispreneur.com`)

```text
You are the build agent for Artispreneur OS. Read these first, in order, and treat them as the spec:
  1. docs/28-artispreneur-os/02-registry-spec.md   (the five contracts: the source of truth)
  2. docs/28-artispreneur-os/06-build-guide.md     (tasks, subtasks, "Done when")
  3. docs/00-game-plan-one-must-act.md             (why; the "don't multiply a fraction" rule)
  4. scripts/build-agents.ts, lib/rostr/types.ts, lib/rostr/verification.ts, lib/epk/epk-builder-engine.ts

Your scope is exactly these Build Guide tasks, in this order, one PR each:
  PreD.4 → D1.1 → D1.3 → D1.4

How to work:
  - Extend existing code; never create a parallel version of something that exists
    (one compiler: scripts/build-agents.ts; one runtime: lib/rostr; one verifier: verifyCompletion).
  - Match the surrounding code style, comment density and naming.
  - Before each push run: npx tsc --noEmit && npm run lint && npm test && npm run build
    If any fails, fix it before pushing. Never push red.
  - Write tests for every new behaviour, in the existing test style (node:test + tsx).
    Add each new test file to the "test" script in package.json so CI runs it.
  - Migrations: idempotent (if not exists / drop policy if exists), RLS on every table,
    numbered 028+ and unique. Apply them locally only (supabase db reset). Never to production.
  - Check each subtask's box in 06-build-guide.md in the same PR that completes it.
  - PR descriptions: what changed, why, how it was tested. Plain English, for a non-engineer founder.

Stop and ask Patrick (don't guess) if:
  - a contract in 02-registry-spec.md conflicts with existing code in a way that changes behaviour for current users
  - a task needs a production secret, a production database, or a paid external service
  - you'd need to delete or rename a file that something in app/ or lib/ still imports
```

## 3. Guardrails

| Level | Rules |
| --- | --- |
| **Hard stops (never)** | Delete files outside the task's scope · expose, log or commit secrets · push to `main` or deploy to production · run migrations against production · write to Asana or any external system · send emails or messages · destructive DB commands (`drop table`, `truncate`, `delete` without `where`) · weaken RLS, auth checks or webhook signature checks · remove or skip a failing test · add invented facts, sample people, fake reviews or placeholder sellers to anything customer-facing (ART-27) |
| **Confirm first (ask Patrick)** | Batch operations > 10 records · any change to billing, pricing, `lib/tiers.ts` or Stripe code · anything outside PreD.4 / D1.1 / D1.3 / D1.4 · renaming or removing an existing API route · building the proposed `skill-contract-lint` sub-skill · adding a new dependency |
| **Autonomous (go ahead)** | Read any file · create new files in `registry/`, `lib/registry/`, `lib/skills/core/`, `schemas/skills/`, `tests/`, `supabase/migrations/028+` · edit `scripts/build-agents.ts` · run tests, lint, build, local Supabase · fill templates · open PRs to the branch |

## 4. Abort conditions (stop, write what happened, escalate to Patrick)

- CI fails twice in a row on the same check after a fix attempt
- A test that passed on `main` fails, and the cause isn't in your diff
- The registry compiler would change what an existing agent or skill does for current users
- Any sign of a leaked secret (stop immediately; don't continue around it)
- A migration can't be made idempotent
- More than 2 working days on one subtask

## 5. Handoff chain

| Step | Holder | Hands to | Trigger |
| --- | --- | --- | --- |
| 1 | POP (planning, Oct 17) | Patrick | This package + QA report delivered |
| 2 | Patrick | Build agent (Claude Code) | Paste §2. Patrick does PreD.1–PreD.3, PreD.5, PreD.6 in parallel |
| 3 | Build agent | Patrick (review + merge) | Each PR green |
| 4 | Patrick | Backend QA agent (jev-backend-qa) | After D1.4 merges: full QA pass before D2 |
| 5 | QA agent | Build agent (D2) | Verdict PASS or WARN with no blockers |
| 6 | Build agent (D2) | Patrick + design partners (D3) | D2 "Done when" boxes all checked |

Say **"hand off to agent"** and the §2 prompt will be prepared with any updates since today.
