# UX copy — Contracts on the home pages

Source of truth in code: `lib/contracts/copy.ts`. If this doc and that file disagree, the file wins. Counts (30 templates, songs, contracts) always come from code or the database, never from this text.

**Where it appears:** the public home page section `#contracts` (`components/marketing/ContractsSection.tsx`) and the signed-in Home panel (`components/vault/HomeContractsPanel.tsx`).

**User state.** Public home: an independent artist, new to business software, scanning for "what does this do for me". Wary of legal paperwork and of AI. Signed-in Home: an artist with a to-do list in mind who needs one clear next step.

**Tone.** Plain, calm, confident. Reassuring about legal and AI, never salesy. Matches the rest of the home page: short sentences, "you" first, "assistant" (not "AI") on the public site and "Artie" inside the app.

## Recommended copy: public home page

| Element | Copy |
|---|---|
| Eyebrow | Music contracts |
| Headline | Contracts that already know you. |
| Subhead | Pick from {30} agreements, from split sheets to management deals. Your name, company and songs fill in for you, so you review instead of retype. |
| Card 1 | **Filled in for you.** Your name, company and PRO come from your profile. Pick a song and its title and every writer's split come from your catalog. |
| Card 2 | **Warnings in plain English.** Each agreement tells you what to watch for before you sign, like a manager's commission that never ends. |
| Card 3 | **Kept private, kept together.** Every contract lives in your Artist Vault. Upload the signed copy and see every change ever made. |
| Card 4 | **An assistant that suggests.** It can fill the blanks that are left. You read every word before you keep it. |
| Primary CTA | Create a free split sheet |
| Secondary CTA | Browse all {30} templates |
| Trust line | Only you can see your contracts. Your assistant reads one only when you ask it to. |
| Disclaimer | Templates are starting points, not legal advice. Have an entertainment lawyer read it before you sign. |
| Example document | Caption: "What you fill in, and what we fill in for you". Rows: Your legal name · From your profile / Your company and PRO · From your profile / Song title and ISRC · From your catalog / Each writer's share · From your catalog / Co-writer's name · You type it |

## Recommended copy: signed-in Home panel

| State | Copy | Button |
|---|---|---|
| Has contracts | **3 contracts in your Vault** (1 contract…) + "Split sheets, beat licenses, management deals and more. Your details fill in for you." | Open contracts (header) · New contract |
| Has songs, no contracts (the nudge) | "You have 4 songs in your catalog and no split sheet. Lock in who owns what while everyone remembers." | Create a split sheet |
| Neither | "Split sheets, beat licenses, management deals and more. Your details fill in for you." | Browse templates (header) |
| Can't load | "Contracts aren't available right now. Try again in a minute." | none |

## Alternatives considered

| Element | Option | Copy | Tone | Best for |
|---|---|---|---|---|
| Headline | A (chosen) | Contracts that already know you. | Warm, confident | Home page; echoes `/contracts` ("Music contracts that already know you.") |
| | B | Stop retyping your name into contracts. | Direct, a little cheeky | Paid social or email |
| | C | Your contracts, filled in and kept safe. | Reassuring | Visitors worried about legal paperwork |
| Primary CTA | A (chosen) | Create a free split sheet | Concrete, low stakes | The most common first contract; "free" removes the pricing worry |
| | B | Try a contract | Soft | Lower intent audiences |
| | C | Get started | Generic | Avoid: says nothing about the outcome |
| Nudge | A (chosen) | …no split sheet. Lock in who owns what while everyone remembers. | Helpful, slightly urgent | Gives the reason to act now |
| | B | Songs without a split sheet are easy to dispute later. | Cautionary | Risk-averse users; heavier |

## Rationale

- **Lead with the outcome, not the feature.** "Review instead of retype" is what changes for the artist. "Pre-fill" and "template engine" are ours, not theirs.
- **Show where every value comes from.** The example document never invents an artist, name or percentage (the page's own rule is that every number comes from code). Each row says "From your profile", "From your catalog" or "You type it", so the benefit is visible without fake data. A test (`tests/vault-contracts.test.ts`) fails if a digit sneaks into those rows.
- **Say "assistant", not "AI", on the public page.** The same choice the "AI that works for you" section makes; the AI card is last and says "suggests" and "you read every word".
- **Promise only what the code does.** "Only you can see your contracts" is enforced by server-only tables; "reads one only when you ask" is true because contracts are never added to chat context unless the artist presses Draft with Artie; "see every change ever made" is the audit log. We do not say "encrypted", "never used to train AI" or "legally binding", because we can't verify those.
- **The legal line is a fixed sentence, not a hedge.** "Starting points, not legal advice. Have an entertainment lawyer read it before you sign." Same meaning as the in-app disclaimer, shorter.
- **One term per thing.** Vault (not "library", "locker"), contract (not "document" in headings), split sheet, template, assistant (public) / Artie (in app).
- **The nudge appears only when it is true.** It needs at least one catalog song and zero contracts, and it counts the songs in plain words.

## Edge cases

- **1 song / 1 contract:** singular forms are handled in code and tested.
- **Migration not applied:** the in-app panel says contracts aren't available instead of showing 0.
- **Not signed in:** the public CTA goes to `/signup?next=…`, and after signing up the artist lands in the split sheet builder.

## Localization notes

- Avoid idioms: "review instead of retype" and "lock in" are short but figurative. Translators should keep the meaning "check it, don't type it again" and "make it official".
- "Split sheet", "PRO", "ISRC" and "management deal" are industry terms; keep them untranslated or glossed once in the Academy.
- "Vault" is a brand name. Keep "The Artist Vault" in English.
- German and Finnish expand ~30%: the benefit cards are two lines at 390px, so give them room for three.
- Counts use the browser's number formatting; the sentence order may need to change in languages that put numbers after the noun.
