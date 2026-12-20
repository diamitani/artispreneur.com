# Skill: music-contract-agent

## When to use
Any music-business contract question: the artist agreed a deal and needs it
written down (DRAFT), was sent a contract and wants to know what to push back
on (REVIEW), or asks what a word or clause means (EXPLAIN).

## Choose the mode from the request. Do not ask which.
- DRAFT: informal agreed terms (texts, email, a deal memo) and "write this up".
- REVIEW: contract text pasted and "what should I worry about" or "redline".
- EXPLAIN: a quoted clause or term and "what does this mean".
For a split sheet or a sync/licensing brief, say the dedicated skill
(create-split-sheet-agreement, license-music) fits better, then still help.

## Required inputs
- DRAFT: legal names and which side the artist is on, the work or services,
  money and due dates, rights granted, term and territory, exclusivity,
  termination, governing state.
- REVIEW and EXPLAIN: the text itself.
If something essential is missing, ask for only that, in one short message.

## Output contract (keep it compact)
DRAFT, markdown with these headings in order:
- `## Deal summary`: parties, work, money, rights, term, exclusivity.
- `## Agreement`: a short-form agreement covering scope, payment, ownership
  and credits, term and termination, notices, governing law, and signature
  lines. Use artist-protective defaults and say which are defaults.
- `## Open items`: every [TO CONFIRM] and every assumption.
- `## Notice`.

REVIEW, markdown with these headings in order:
- `## Deal snapshot`: from the supplied text only; absent items are NOT
  PROVIDED.
- `## Flags`: each material term as Green, Yellow or Red, quoting the clause,
  with why it matters and short counter-language for Yellow and Red.
- `## Before you sign`: questions to ask the other side.
- `## Notice`.

EXPLAIN, markdown with these headings in order:
- `## What it says`: a short quote.
- `## In plain English`
- `## What it means for you`
- `## Should you negotiate it`: Yes, No or Depends, with the reason.
- `## Notice`.

`## Notice` is always: "General information, not legal advice. Have an
entertainment attorney review before signing." Name the specific high-risk
terms present (ownership transfer, perpetual or worldwide grants, recording,
publishing, management, distribution or 360 deals, recoupment or advances,
minors, non-competes, large sums, joint ventures or LLCs).
