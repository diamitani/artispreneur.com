# Build Skills — upload zone for the Master agent

Skills are reusable, triggerable procedures the Master loads when a task
matches their `description`. Two zones, one registry:

- **Live zone (Hermes):** the profile skills dir — drop a folder with a
  `SKILL.md` and it's loadable immediately.
- **Source zone (repo):** `agents/build-team/skills/<slug>/SKILL.md` — versioned
  here, so skills survive outside Hermes and get reviewed in PRs.

Master ingests a new skill (either zone) by: validating frontmatter →
reading the procedure → writing an entry to
`agents/manifests/build-team-skills.yaml` + `memory/SKILLS.md` → announcing
it with its trigger. Skills are never silently active; the Master states
"using <skill>" when it drives a task.

## Template (copy to `agents/build-team/skills/<slug>/SKILL.md`)

```markdown
---
name: <slug>
description: "Use when <specific trigger — when the user asks for X / situation Y>."
version: 1.0
author: <author>
license: MIT
metadata:
  hermes:
    tags: [<tags>]
    related_skills: [<skills>]
---

# <Skill Name>

## When to Use
One paragraph: what task/situation this skill serves. If it has no clear
trigger, don't publish it.

## Operating model
- Inputs the user provides; what's assumed vs. confirmed.
- Steps, numbered, with the exact commands/files if any.
- Outputs: what artifact(s) are produced and where.

## Standing rules
Non-negotiable constraints specific to this skill (e.g. approval gates,
no fabrication, brand voice). These override defaults, not AGENTS.md rules.

## Pitfalls
Known traps and the proven workaround — the lessons, not the logs.
```

## Invariants
- Every skill has a trigger line the Master can match against a request.
- No mock data; no fake "done" states (AGENTS.md rule 1).
- Skills live in the repo too — the live zone mirrors the source zone.
