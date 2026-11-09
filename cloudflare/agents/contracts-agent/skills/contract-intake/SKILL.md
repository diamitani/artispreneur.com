---
schema: artispreneur.skill/v1
id: contract-intake
name: Contract Intake
maturity: playbook
deliverable: "`structured_result`: clause explanations + red-flag list"
source: agents/skills/contract-intake/SKILL.md
---

# SKILL.md — Contract Intake & Explanation

## Purpose
Classify an incoming contract, explain key clauses in plain language, and flag red flags before recommending attorney review.

## When to use
Artist receives or needs to prepare any music-industry agreement (management, booking, licensing, split sheet, label deal).

## Inputs
- `contract_text_or_summary`: string
- `contract_type_hint`: optional

## Steps
1. Classify contract type (management, booking, licensing, recording, split sheet, other).
2. Identify and explain in plain language: term length, scope, compensation/commission, exclusivity, termination, ownership/rights.
3. Flag anything unusual vs. typical industry norms as a red-flag list.
4. Recommend a matching template from `references/` if the artist is drafting, not reviewing.
5. Always close with an explicit attorney-review recommendation before signing.

## Output fields
- `structured_result`: clause explanations + red-flag list
- `next_action`: always includes 'have an entertainment attorney review before signing'

## References
- None required

## Example

**Input:**
```
'My manager wants 25% commission with no end date.'
```

**Output:**
```
{red_flags: ['no term/end date is unusual — most management deals run 1-3 years'], next_action: 'Ask for a fixed term before signing; have an attorney review'}
```


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.
