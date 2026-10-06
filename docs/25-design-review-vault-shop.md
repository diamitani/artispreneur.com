# Design review — The Artist Vault, The Artist Shop, Vault Contracts

Date: 2026-10-06 · Method: screenshots at 1440×900 and 390×844 of `/contracts` (public) and the new Vault screens rendered in the real App Shell with sample data, checked against Design System v2 "Laurel" (`docs/redesign-v2/02-design-system.md`, `app/globals.css`) and the brand five-question test (`lib/brand.ts`).

## Verdict

**Ship.** The new screens read as one product with the rest of the app: parchment surfaces, white cards with warm hairlines, red for the single primary action, gold kept for the premium "Draft with Artie" moment, Playfair for display. No horizontal scroll at 390px on any screen.

## Five-question test

| Question | Result | Note |
|---|---|---|
| Is it quality work? | Yes | Contract renders as a document (centered title, legal-page leading, bordered tables), not a chat bubble. |
| Does it look professional? | Yes | Cover Sheet puts parties and key terms first, the way an attorney would. Print/PDF hides all app chrome. |
| Can any artist use it? | Yes | Plain-English summaries on every template; "Which side are you?" uses the contract's own role names; risk flags are ranked by colour **and** text (screen-reader label per severity). |
| Does it produce a result? | Yes | One click from template to a saved, pre-filled draft. "9 details filled from your Vault" makes the value visible. |
| Is it enjoyable to use? | Mostly | Steps are numbered and short. See "Next" for the one place it's still a long form. |

## Issues found and fixed in this change

| # | Severity | Issue | Fix |
|---|---|---|---|
| 1 | High | Search icon overlapped the placeholder in the template picker: the new `.ap-input` padding out-ranked Tailwind's `pl-9`. | `.ap-input` moved into `@layer components`, so utilities override it. |
| 2 | High | Signed-in **Marketplace** page opened with a dark slate/amber gradient banner and amber CTA, off-palette for Laurel (gold is for fills, not body CTAs; no dark slabs on parchment). | Replaced with the standard `PageHeader` + `SubNav` + six on-brand shelves (Skills, Contract templates, Services, Directory, Prompts, Academy) and a plain "Hire talent or sell your services" card. |
| 3 | Medium | Split Sheet, the most-used contract, sat 4th in its category (alphabetical). | `listContracts()` ranks a short most-used list first within each category. |
| 4 | Medium | Cover-sheet label column took 50% of the width. | Label column fixed at 34% and set in `ink-soft`, so values read first. |
| 5 | Low | Sidebar heading "Money terms to agree" read oddly when the template has no money terms. | Heading is now "Money". |
| 6 | Low | Copy drift: "Library", "Marketplace", "Record" across shell, Shop, public `/services`, and Artie's prompt. | One vocabulary from `PRODUCT_AREAS` in `lib/brand.ts`: The Artist Vault / The Artist Shop. |

## Navigation (IA v3)

Five sections became four: **Home · The Artist Vault · The Artist Shop · Agents**. The mobile tab bar uses short labels (Vault, Shop) and now has 25% more width per tab. Vault sub-nav has eight items; it scrolls horizontally on mobile (existing `SubNav` behaviour) with Overview and Contracts first, because those are the two new destinations.

## Next (not blocking)

1. **Builder length.** The split-sheet form is short, but the LLC operating agreement asks ~10 deal questions. Consider collapsing step 5 into "Answer now / Answer later with Artie".
2. **Live preview.** A side-by-side preview of the Cover Sheet while filling the form would make "it already knows you" even more obvious. The prefill engine is pure and client-safe, so this needs no new API.
3. **Public header density.** Eight items fit at 1440px; check 1024–1100px and consider moving "Prompts" into the footer if it wraps.
4. **Status colours.** Status badges reuse Badge tones (Draft neutral, Final gold, Sent dark, Signed green). If "Sent" becomes common, give it its own tone rather than dark.
