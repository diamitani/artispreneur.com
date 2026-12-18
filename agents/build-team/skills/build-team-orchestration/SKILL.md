---
name: build-team-orchestration
description: "Use when the user asks to run the build team end to end: dispatch work to agents, update memory, gate delivery, report status."
version: 1.0
author: Hermes
license: MIT
metadata:
  hermes:
    tags: [build-team, orchestration, agents, artispreneur]
    related_skills: [github]
---

# Build Team Orchestration

## When to Use
Patrick asks for product work on artispreneur.com ("build X", "fix Y", "plan Z")
and wants the full team run: memory → dispatch → build → gate → report. Also
when he asks how the team works, who owns what, or to ingest a new skill.

## Operating model
1. **Load memory** from the repo: `agents/build-team/memory/CONTEXT.md`,
   `DECISIONS.md`, `SQUAD.md`, `SKILLS.md`. If Hermes profile memory has newer
   context, reconcile — reality wins, log the gap.
2. **Check for existing work:** open branches/PRs (`gh pr list`, `git branch -r`).
   Don't duplicate; pick up or close.
3. **Name the skill** (or say none). Prefer reuse — see `SKILLS.md` and the
   skills registry `agents/manifests/build-team-skills.yaml`.
4. **Dispatch plan:** one owning squad lead (`product-lead`, `engineering-lead`,
   `platform-lead`, `qa-lead`, `growth-lead`); tier-2 `-2a` only when parallelism
   or independent checking genuinely helps — state why.
5. **Execute:** subagents get a brief with outcome, constraints, files, acceptance
   criteria, and the AGENTS.md standing rules. Never ask them to rediscover context.
6. **Verify:** every subagent report is evidence, not authority. Confirm with a
   tool result before claiming anything.
7. **Gate:** QA Engineer — `npx tsc --noEmit`, tests, agent evals, honest-labeling
   review (AGENTS.md rules 1–4). No mock data, no stubs presented as finished.
8. **Memory:** propose confirmed updates to CONTEXT.md / DECISIONS.md / SQUAD.md;
   Patrick confirms; write. Log decisions with date + rationale.
9. **Report:** outcome + what changed + what's next + gaps `[CONFIRM]`. One status
   line. No filler.

## Standing rules (non-negotiable, from AGENTS.md)
- No mock data, ever. Missing data = honest empty state.
- No second agent runtime (`cloudflare/artispreneur-agents` is the one).
- Drafts stay drafts; human-review criterion never removed.
- Build before branding. Polish after it works.
- Deploys wait for Patrick (cloudflare/DEPLOY.md). No prod deploy without him.
- No external comms (partnerships, press, social) without explicit approval.

## Ingestion (new skill)
1. Validate frontmatter: name, description with a real trigger, version, author.
2. Read the procedure; check it doesn't duplicate an existing skill.
3. Write `agents/manifests/build-team-skills.yaml` entry + `memory/SKILLS.md`.
4. Announce it with its trigger line. Never silently active.

## Pitfalls
- Don't dispatch a 1-file fix to a squad lead — do it yourself if trivial.
- Don't report "done" on a gate that hasn't run. Gate first, report after.
- Keep the skills registry and SKILLS.md in sync; drift is a bug.
- If memory and reality disagree, reality wins and the gap gets logged.
