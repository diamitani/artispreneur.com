# Artispreneur: the next path (One Must Act, Plan mode)

Written October 3, 2026 using the `omaskill` skill. Each statement is labeled **Fact**, **Assumption**, **Recommendation**, **Risk** or **Decision needed**.
P&L owner: **Patrick Diamitani** (Fact: sole owner; no other owner named).

## 1. The one-line answer
The next path is **not** more features. The "1" (a stranger signs up, runs a skill, keeps a finished document, pays $9.99) has never been proven in production, so every multiplier (GPT, referrals, partners, ads) would multiply a fraction. **Prove the 1 first, then add multipliers one at a time.**

## 2. The 100 and the threshold
| | |
|---|---|
| **Decision needed** | You have not given a number. Pick the real one. |
| **Recommendation (candidate 100)** | **100 paying artists at $9.99/month ($999/month) by January 2, 2027.** Checkable by a stranger with the Stripe dashboard. |
| **Threshold T (Recommendation)** | 60 paying artists ($599/month). Accept this as success if the 100 isn't reached. Set it now, before the work. |
| **Why 100 paying** | Fact: price is $9.99/month everywhere in code. The candidate figures are my proposal, not data. Replace them with your own. |

## 3. The 1 (the whole), JTBD
**Job:** "When I'm an independent artist with no team, I want to get a professional deliverable (EPK, bio, release plan) finished and saved in one sitting, so I look credible to bookers and press."
**The 1 =** signup → intake → run a skill → saved output in My Library → pay, working end to end, in production, for a stranger, in under 10 minutes.

| # | Foundation item | Done-when (checkable by someone else) | Status | Evidence |
|---|---|---|---|---|
| 1 | All 48 skills load and are runnable | Contract test passes in CI | **Done** | Fact: `tests/skills-load.test.ts` |
| 2 | One price, $9.99/month, everywhere | No old price strings; checkout interval is monthly | **Done** | Fact: tests + build |
| 3 | Downloadable pack for ChatGPT/Claude | Zip builds; instructions under limit | **Done (unsigned paths only)** | Fact: `tests/export-pack.test.ts`. Not tested while signed in |
| 4 | Custom GPT connection | Key, read, save, revoke, limits | **Done against a fake database** | Fact: 7 tests + live route test. Not tested with real ChatGPT |
| 5 | App deployed with all keys set (database, AI, Stripe) | Production URL loads and sign-up works | **Not done** | none |
| 6 | A signed-in user runs a skill and the output appears in Library | Gate 1: 2 skills save for a test account in production | **Not done** | none |
| 7 | Checkout charges $9.99 and unlocks All-Access | Stripe test-mode payment flips the tier | **Not done** | none |
| 8 | Three fresh people finish signup → skill → saved output | Three screen recordings or logs | **Not done** | none |

**W = done ÷ total = 2 ÷ 8 = 0.25** (items 3 and 4 count as half-done, so a generous reading is 0.38). Fact for the count; the weighting is my judgment.
**FPE Finish gate: W < 1, so stop adding multipliers. Finish the foundation.**

## 4. The 0 (honest start)
- **Fact:** code is built, tested and pushed; the redesigned shell (Home, Workspace, Marketplace), 48 skills, 257 prompts, EPK builder v3, brand values, download pack and GPT connection exist.
- **Fact:** nothing here has been run signed-in against real data. Real AI runs and real payments have not been checked.
- **Fact:** the branch is not merged into `main` for this latest work (no pull request opened; I only open one when you ask).
- **Assumption (verify):** your hosting project already has the database, AI and Stripe keys. Check in the hosting dashboard.
- **Decision needed:** the date and number in section 2.

## 5. Multipliers (2–99): who joins, and when
| Multiplier | Adds | Est. factor | Verdict | Enters when |
|---|---|---|---|---|
| Custom GPT + download pack | Free distribution inside ChatGPT where artists already are | unknown (no data) | **Approved, later**: built, wait for step 6 | After Gate 1 |
| Public prompt library (`/prompts`) | Free search traffic and email capture | unknown | **Candidate** | After Gate 1 |
| First 10 beta artists (you pick them) | Real feedback, testimonials | unknown | **Approved, first multiplier** | Right after item 8 |
| Referral credit | Word of mouth | unknown | **Deferred** (needs database change and your approval) | After 20 paying |
| Label/manager partnerships | Seats at the $99/seat label tier | unknown | **Deferred** | After 60 paying |
| Paid ads | Reach | unknown | **Rejected for now**: multiplies an unproven funnel | After T reached |
Rule applied (Law 6): any factor below 1 shrinks the result; none of these has evidence yet, so none is a trusted number. Estimated factors stay "unknown" until measured.

## 6. Stage ladder
| Stage | Milestone | Must be whole | Who joins | Gate |
|---|---|---|---|---|
| 0 → 1 (Oct 3–10) | Production works for a stranger | Items 5–7 | You only | Gate 1: 2 skills save in production |
| 1 → 10 (Oct 10–31) | 10 beta artists finish the flow | Item 8 | 10 beta artists | 8 of 10 save a first output in under 10 minutes |
| 10 → 60 (Nov–Dec) | T | Intake → first output → upgrade | Custom GPT, prompt library | 60 paying artists |
| 60 → 100 (to Jan 2) | The 100 | Retention loop | Referral, label seats | 100 paying artists |
Dates are **Recommendations**, set by me; change them.

## 7. NPAO plan (Necessity → Anxiety → Priority → Opportunity)
| # | Task | NPAO | Phase | Serves | Doer | Done-when |
|---|---|---|---|---|---|---|
| 1 | Confirm hosting has database, AI and Stripe keys set | **Necessity** | Deployment | 1 | You (I give exact steps) | Production loads; sign-up email arrives |
| 2 | Merge the work to `main` and deploy (you ask me to open the pull request) | **Necessity** | Deployment | 1 | You + me | Production shows the new Home |
| 3 | Run Gate 1: sign in as a test account, run 2 skills, see both in Library | **Necessity** | Debugging | 1 | You, I fix what breaks | Both saved, screenshots kept |
| 4 | Stripe test-mode payment unlocks All-Access at $9.99 | **Necessity** | Debugging | 1 | You + me | Tier flips; invoice shows $9.99 |
| 5 | Fix whatever Gate 1 finds (root cause first) | **Necessity** | Debugging | 1 | Me | Re-run passes |
| 6 | Update your outside brand skill (`artispreneur-brand`): old tiers and price | **Anxiety** | Deployment | 1 | You (I draft the text) | Skill shows $9.99 |
| 7 | Update the Claude Doc plan to say pricing is decided and what shipped | **Anxiety** | Deployment | 1 | Me | Doc matches reality |
| 8 | Pick 10 beta artists and send them the link | **Priority** | Deployment | 2–99 | You | 10 invites sent |
| 9 | Measure time to first saved output | **Priority** | Debugging | 100 | Me (add a simple counter) | Number on a dashboard |
| 10 | Build your own Custom GPT from the pack; test the connection for real | **Priority** | Deployment | 2–99 | You, with my steps | GPT saves a bio to your Library |
| 11 | ⌘K search, versions ("updates available"), share links, referral credit | **Opportunity** | Design | 2–99 | Me | **Waits until W = 1** |
**First Necessity, today:** task 1.

## 8. KPI tree
North star = the 100: paying artists. All figures below are **targets**, not measurements (nothing is measured yet).
| Metric | Baseline | Target | Source | Cadence |
|---|---|---|---|---|
| Paying artists | not measured | 100 by Jan 2 | Stripe | weekly |
| Sign-ups that save a first output in week 1 | not measured | 40% | Library table | weekly |
| Minutes from sign-up to first saved output | not measured | under 10 | Library vs. sign-up time | weekly |
| Skills passing in production | not measured | 48 of 48 | Gate 1 run | per release |

## 9. Map
```mermaid
flowchart LR
  Z["0: code built, never run for a stranger"] --> G1{"Gate: W = 1?<br/>deploy, 2 skills save, $9.99 works"}
  G1 -- no --> F["Fix root cause (NPAO Debugging)"] --> G1
  G1 -- yes --> O["1: whole flow proven"]
  O --> M["Add multipliers one at a time:<br/>10 beta artists, GPT, prompts, referrals"]
  M --> G2{"Result >= 60 (T)?"}
  G2 -- no --> D["Diagnose: which factor is below 1?"] --> M
  G2 -- yes --> H["100 paying artists"]
```

## 10. FPE check
- **Finish:** not yet (W = 0.25).
- **Process:** yes. Skills, tests and the pack are repeatable.
- **Effective:** unknown. No measured result yet.

## 11. The one thing to do today
Open your hosting dashboard and confirm the database, AI and Stripe keys are set. Tell me what you see (or paste the variable **names**, never the values) and I'll give the exact next click. Per the rule: a plan is not active until its first real-world action produces evidence.

## Decisions needed from you
1. The number and date for the 100 (section 2).
2. Whether the Custom GPT connection stays free for all signed-in artists or becomes an All-Access perk.
3. Permission for me to open a pull request so this can go live.
