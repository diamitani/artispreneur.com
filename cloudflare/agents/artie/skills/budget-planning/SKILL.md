---
schema: artispreneur.skill/v1
id: budget-planning
name: Budget Planning
maturity: playbook
deliverable: "`structured_result`: budget breakdown + runway estimate"
source: agents/skills/budget-planning/SKILL.md
specialist: finance-manager
---

# SKILL.md — Simple Budget Planning

## Purpose
Give a plain-language budget/runway view per project or period, without requiring accounting expertise.

## When to use
Before a spend decision, or periodic financial check-in.

## Inputs
- `period_or_project`: string
- `known_income`: number optional
- `known_expenses`: array optional
- `plaid_connected`: bool

## Steps
1. Pull transaction data via Plaid if connected; otherwise ask for rough figures.
2. Categorize income/expenses (recording, marketing, travel, gear, distribution fees).
3. Calculate simple runway = available funds / average monthly burn.
4. Answer the specific spend question if asked (e.g. 'can I afford X').
5. Recommend one financial action; explicitly defer tax questions to an accountant.

## Output fields
- `structured_result`: budget breakdown + runway estimate
- `next_action`: one financial action (e.g. delay spend, set aside PRO fee)

## References
- None required

## Example

**Input:**
```
'Can I afford a $500 publicist this month?' known_income=800, known_expenses=[distribution $30]
```

**Output:**
```
{runway: '2.5 months at current burn', next_action: 'Yes, but set aside $200 buffer first'}
```


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.
