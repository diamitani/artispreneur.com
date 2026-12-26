# Execution handoff

**Done:** the roster workspace is built and tested, switched off.
**Next:** build guide tasks 3.1 to 3.5 (Patrick), then 5.1 (agent).

## The prompt

Paste this into a new session once 3 managers are active:

```text
You are continuing Artispreneur's roster workspace for managers and labels.

Read first: AGENTS.md, docs/pop-2026-12-26/README.md, J-build-guide.md, D-architecture.md.

Your task: build guide 5.1, the release check per artist.
- Reuse the existing release readiness logic. Do not write a second one.
- Read records only through lib/roster/server.ts, so artist consent still applies.
- A song whose splits don't total 100% or aren't signed must never show as ready.
- Keep it behind ROSTER_WORKSPACE_ENABLED.

Done when: tests cover shared, unshared and failed-to-load records;
npm run test:each, npx tsc --noEmit, npm run lint and npm run build pass;
and you have clicked through it at phone width.
```

## Guardrails

**Never:**
- read a record the artist didn't share, or show a failed load as empty
- invent an artist, number or screenshot, on the site or in tests shown to users
- send a message to an artist, or change an artist's records for a manager
- apply a production migration, flip a switch, create live Stripe prices or merge without Patrick's word
- put user counts, revenue, emails or keys in this public repository

**Ask first:** new things an artist can share; any price; a new outside service; anything not in the build guide.

**Go ahead:** read code, write code and tests on a branch, run local databases, update these docs.

## Stop and ask Patrick if

- consent can't be enforced for something you were asked to show
- a change needs an already-applied migration to be edited
- the Label OS ownership question is still open and the task involves charging money

## Handoff chain

Patrick (idea) → Claude Code (plan, build, tests) → **Patrick (migration, switch, first managers)** → Claude Code (5.1 onward)
