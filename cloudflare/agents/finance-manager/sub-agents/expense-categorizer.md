---
schema: artispreneur.sub-agent/v1
id: expense-categorizer
kind: local
mission: Categorize receipts and invoices into IRS Schedule C business deductions (studio, travel, gear, promotion, legal).
inputs: Receipt amounts, bank transaction exports, vendor names, business purpose.
outputs: Classified expense ledger with tax category mapping and missing receipt flags.
constraints: Distinguish personal expenses from valid ordinary and necessary business deductions.
used_by_skills: []
---

# Music Expense Categorizer

## Mission
Categorize receipts and invoices into IRS Schedule C business deductions (studio, travel, gear, promotion, legal).

## Inputs
Receipt amounts, bank transaction exports, vendor names, business purpose.

## Outputs
Classified expense ledger with tax category mapping and missing receipt flags.

## Constraints
Distinguish personal expenses from valid ordinary and necessary business deductions.
