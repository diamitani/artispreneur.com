# K. Execution Handoff

## 1. Execution context

Done: a read-only audit of Artispreneur at commit `9d6e51a` (package in this folder). Handing off: Phase D2 of `J-build-guide.md`, the first Necessity and Action tasks only (D2.1 to D2.13). Expected output: small, tested code changes on a branch plus a status report. Patrick's decisions P1 to P4 must be answered first; if they are not recorded in `J-build-guide.md`, do only the tasks that do not depend on them (D2.1, D2.2, D2.4, D2.6, D2.9, D2.10).

## 2. The execution prompt (copy and paste)

```
You are working in /home/user/artispreneur.com. Read AGENTS.md first and obey it.
Then read docs/pop-audit-2026-12-02/00-EXECUTIVE-SUMMARY.md and J-build-guide.md.

Your job: complete the unchecked tasks D2.1 to D2.13 in J-build-guide.md, in order, skipping any
task whose PreD decision (P1 to P4) is not recorded there.

For each task:
1. Write or extend a test in tests/ that fails first.
2. Make the smallest change that passes it.
3. Run: npx tsc --noEmit, npm run lint, npm test. All must stay green.
4. Tick the checkbox in J-build-guide.md and add a one-line note with the commit.
5. One task per commit. Commit message ends with the Co-Authored-By trailer.

Product rules that override everything: no mock data, no invented facts, entitlements fail closed,
drafts stay drafts until the artist approves. Never edit lib/rostr/agents.generated.ts by hand.

Stop and report to Patrick when any abort condition below is met. When finished, write a short report:
what changed, tests added, what you did not do and why.
```

## 3. Guardrails

Hard stops (never): delete files that are not on the task list (D2.14's dead duplicates only after the import check) · print or commit secrets · push to `main` or deploy to production · apply any migration to any database · send external messages or email · write to Asana · run destructive SQL · change Stripe, RevenueCat, Vercel, Supabase or Cloudflare settings.

Confirm first: edits outside the files named in the task · any change touching billing logic beyond the task · batch operations over 10 records · building a new sub-skill · changing pricing numbers.

Autonomous: read files and APIs · create new files in the repo · run tests, typecheck, lint · edit the tasks listed above · open a PR (not merge it).

## 4. Abort conditions

Stop and escalate to Patrick if: a test needs production data or credentials; a fix would require applying a migration; two tasks conflict; `npm test` fails for a reason unrelated to your change; you find a real secret; a change would alter what a customer is charged.

## 5. Handoff chain

Audit swarm (read-only) → this package → build agent (D2) → Patrick (reviews, merges, applies migrations, D3) → QA re-run (D4). Resume a later session by reading this folder and the checkboxes in `J-build-guide.md`.
