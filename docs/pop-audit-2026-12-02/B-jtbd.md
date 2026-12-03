# B. Jobs To Be Done (as-is)

## Overview

Who hires Artispreneur: an independent artist, usually alone, who needs business work done without a team and without being given invented information. Secondary: a manager running several artists; a small label.

## Jobs

| # | Job (artist's words) | Where it lives today | Verified state |
|---|---|---|---|
| 1 | "Tell me what to do next for my career" | Ask Artie, `/app/home` | Live |
| 2 | "Make me a press kit I can send to bookers" | EPK Builder, `/app/epk`, `/epks` | Live, $19.99 |
| 3 | "Is this contract okay? Draft one for me" | `/app/contracts` | Live Dec 2 |
| 4 | "Get my catalog and metadata in order" | `/app/catalog` | Live |
| 5 | "Am I missing royalties?" | `/app/royalties`, `/royalty-check` | Live |
| 6 | "Who do I pitch? Who books me?" | `/app/shop/directory`, `/directory`, `/venues` | Live; `/venues` errors in prod (table missing) |
| 7 | "Teach me how this business works" | Academy, Daily, Blog | Live |
| 8 | "Hire help or sell my services" | Connect, Economy | Demo-grade, not trustworthy yet |
| 9 | "Run my own label" | Label OS | Planned only |

## Steps (NPAO-tagged) for the core journey

1. N: visitor lands on `/`, sees the chat-first first screen and `/epks` examples.
2. N: signs up (`/signup`), lands in `/app` with 100 starter credits (credit ledger starter grant).
3. N: first session: Artie asks for facts; artist supplies them; Artie stores them as memory.
4. A: artist runs a skill (EPK, bio, contract review). Entitlement is checked before any model call; output is a draft.
5. A: artist reviews and approves the draft (human-review criterion).
6. P: artist saves to Files or exports (PDF).
7. O: artist upgrades (All-Access $20/mo, Pro $200/mo) or buys credits ($5, $20, $50) or the EPK ($19.99, $5.99 updates).

## Output and deliverables

Approved drafts: EPK (HTML plus PDF), bios, contract summaries and drafts, split sheets, catalog metadata, royalty check results, saved files. Receipts for each run. The truth standard: numbers, names, titles, links and contacts must re-derive from artist-supplied facts.

## Where the journey breaks today (from the audit)

Step 4: only 3 of 57 registry skills execute end to end through the harness; the rest are labeled-only or run through chat. Step 4/6: chat saves skip `checkDraft`. Step 7: webhook errors can silently drop a tier update. Job 6: contact directory is open to any signed-in user, which weakens the paid gate. Job 8: success pages confirm payments that never happened.
