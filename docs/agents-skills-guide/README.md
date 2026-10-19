# Artispreneur Agents & Skills Guide

A branded, plain-English guide to every agent and skill in Artispreneur.

| File | What it is |
|---|---|
| `index.html` | The guide. Open it in any browser. Includes the Skill Book: one branded one-sheet per Artist Shop skill. |
| `inventory.csv` | The full listing (agents, sub-agents, teams, skills, tools) as a spreadsheet. |

## Updating it

Both files are generated from the codebase, so they never drift from the product. After you add or change an agent or skill, run this from the repo root:

```bash
python3 scripts/build-agents-skills-guide.py
```

It reads `lib/products.ts`, `lib/skills/`, `lib/desks/config.ts`, `lib/downloads/catalog.ts`, `agents/`, `AGENTS_INVENTORY.csv` and `artispreneur-epk-agent/`. It needs Python 3 with Pillow (`pip install pillow`).
