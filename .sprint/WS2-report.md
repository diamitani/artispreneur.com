# WS2 Report: site-wide pricing mentions (pricing-ladder sprint, 2026-10-28)

Owner: Patrick Diamitani. Ladder applied (approved 2026-10-28 tap, supersedes
$96.45/yr annual-only and live $99/yr): Free $0 forever; All-Access $20/mo,
billed monthly; Pro $200/mo, billed monthly (new tier); Label $25/seat/mo,
billed monthly, per seat, waitlist only, no checkout.

Worktree: `/home/hatch/workspace/ap-pricing-ladder-wt`, branch
`pricing-ladder-2026-10-28`, base `94508cd` (tree-identical to remote main
`diamitani/artispreneur.com @ 61beb740`). At WS2 start, `git status` showed
only untracked `.sprint/` (other workstreams' edits landed during this run;
see "Concurrent work" below). No commits, pushes, deploys, Stripe, env, or
migration changes were made by WS2. All WS2 edits are left uncommitted.

Copy rules followed: plain language, no em dashes and no en dashes in any
added line (verified by diff grep, see Checks), no feature-description
rewrites, only price/cadence changes. Brand rule kept: "we share in their
wealth and growth, not just another taker" was untouched (mission page).

## Files changed (22 files, 49 insertions, 48 deletions)

All-Access $99/year (and variants $99/yr, $99 per year, annual only,
billed annually, /yr, year plan, about $8.25/mo) became $20/month,
billed monthly, unless noted:

1. `app/(marketing)/academy/page.tsx` — All-Access $99/yr annual only
   became $20 per month, billed monthly. Points floor $49.50 became
   $10 per month (50 percent of $20; see Risk 1, needs WS1 confirmation).
2. `app/(marketing)/directory/PitchListEntry.tsx` — $99 per year, annual
   only became $20 per month, billed monthly.
3. `app/(marketing)/label-os/page.tsx` — Label $99 per artist seat per
   month became $25 per artist seat per month, billed monthly, with
   "Label is on waitlist" added to the metadata description, hero line,
   and seat-math intro. Seat math recomputed at $25/seat: 5 seats
   $125/month ($1,500 per year arithmetic total), 10 seats $250/month
   ($3,000 per year), 25 seats $625/month ($7,500 per year). The file
   header comment was updated to the ladder (it quoted the old $99
   package offer); the primary CTA stays "Book a roster review", no
   checkout exists on this page.
4. `app/(marketing)/label-os/RosterReviewForm.tsx` — $99 per artist seat
   per month became $25 per artist seat per month, billed monthly, with
   "Label is on waitlist" added.
5. `app/(marketing)/mission/page.tsx` — "the $99 annual plan" became
   "the All-Access plan at $20 per month, billed monthly".
6. `app/(marketing)/page.tsx` (homepage) — All-Access `per: "per year"`
   became `per: "per month, billed monthly"` (price itself renders from
   the WS4 constant, now $20; see Dependency 1). Label card: price
   "Planned" became "$25/seat/mo" and `per` became "per seat, waitlist
   only"; body copy ("are planned") unchanged.
7. `app/(marketing)/recover/page.tsx` — "$99 per year" display and
   "All-Access is $99 per year, annual only" became $20 per month,
   billed monthly.
8. `app/(marketing)/services/[slug]/page.tsx` — All-Access $99 per year,
   annual only became $20 per month, billed monthly.
9. `app/(marketing)/services/page.tsx` — WAYS foot "$99/year, one annual
   plan" became "$20/month, billed monthly"; All-Access card price
   "$99/year" became "$20/month"; Label card price "Planned" became
   "$25/seat/mo" (its note already said planned/waitlist only, not
   available for purchase, and is unchanged).
10. `app/(marketing)/split-sheets/page.tsx` — both mentions ($99 per year,
    annual only; $99 per year) became $20 per month (billed monthly on
    the first).
11. `app/(marketing)/start/page.tsx` — metadata "All-Access $99 per year,
    annual only" became "$20 per month, billed monthly"; body
    "({allAccess} per year, billed annually)" became "({allAccess} per
    month, billed monthly)". The rendered number comes from the WS4
    constant (now $20; see Dependency 1). Page title "for $100 or less"
    and the under-$100 ceiling were left alone: $20/month plus a $0 EIN
    is still under $100.
12. `app/(marketing)/worth/page.tsx` — all three mentions ($99 per year
    in metadata, FAQ, and Pricing section) became $20 per month
    (billed monthly where cadence was stated).
13. `app/api/chat/tools.ts` — locked-skill note "All-Access at $99/year"
    became "All-Access at $20/month".
14. `components/agent/ToolWidgets.tsx` — "All-Access ($99/year)" became
    "All-Access ($20/month)".
15. `components/content/AdSlot.tsx` — "All-Access is $99 per year, about
    $8.25 per month effective" became "All-Access is $20 per month,
    billed monthly".
16. `components/marketing/FlagshipSkillsShowcase.tsx` — both
    "All-Access ($99/year)" / "All-Access Pass ($99/year)" became
    "($20/month)".
17. `components/tools/ArtispreneurAudit.tsx` — "Upgrade to All-Access
    ($99/year)" became "($20/month)". See Risk 3 on the "Artispreneur
    Pro" body line in the same widget.
18. `components/profile/ArtistProfilePage.tsx` — "discount on the
    All-Access year plan at checkout" became "monthly plan".
19. `components/royalty/RoyaltyAuditGate.tsx` — "{price}/yr, billed
    annually" became "{price}/mo, billed monthly" (price renders from
    the WS4 constant, now $20).
20. `lib/content.ts` — `START_PATH_LINE_ITEMS` All-Access costLabel
    "$99/yr" became "$20/mo" (feeds /start; `inSoftwareCeiling` still
    true, $20 is under $100).
21. `lib/email/service.ts` — weekly email HTML "$99/year" and text
    "($99/year)" both became "$20/month".
22. `lib/skills/prompt.ts` — agent prompt "(or everything with All-Access,
    $99/year)" became "($20/month)".

## Surfaces checked and deliberately NOT changed

- `app/(marketing)/quiz/QuizFunnel.tsx` + `quiz-content.ts`: already
  render `{price}/mo` from the WS4 constant; no edit needed. Once WS4's
  constant is $20, the quiz shows $20/mo. No hardcoded price added.
- `app/(marketing)/free/page.tsx`, `app/(marketing)/directory/page.tsx`,
  `app/(app)/app/settings/page.tsx`, `app/(app)/app/shop/page.tsx`,
  `app/(app)/app/worth/page.tsx`, `components/marketing/DirectoryShowcase.tsx`,
  `components/marketing/AcademySpotlightSection.tsx`,
  `components/catalog/*`, `components/release/*`,
  `components/marketplace/*`: "Included with All-Access" / "or All-Access"
  with no price attached, or non-subscription prices. No stale figure found.
- `components/marketing/ServicePurchaseActions.tsx`: only per-product
  `amountCents` labels and a "Label subscription" logic comment; no
  user-facing stale subscription price. Untouched.
- `app/(marketing)/services/[slug]/page.tsx` `service.pricingLabel`:
  per-service prices (Free/Workspace), not subscription prices. Untouched.
- Allowed prices left alone, per brief: $19.99 one-time directory
  download (`components/marketing/DirectoryShowcase.tsx`); CD Baby
  "from $9.99" third-party note and FL Studio "paid editions from $99"
  third-party note (`lib/artist-resources.ts`); AI credit plans
  ($19.99/mo Regular, $199/mo Unlimited) not present in WS2 files and
  untouched; per-release $29 proposed price not found in WS2 scope;
  RevenueCat 9.99 fallback untouched (WS4 file).
- No surface in WS2 scope referenced a higher tier by price, so no
  Pro $200/mo insertion was made. Pro presentation belongs to WS1's
  pricing page. If the coordinator wants a Pro upsell line on any WS2
  surface, that is a new copy decision, not a sweep fix.
- `app/(marketing)/for-managers`, `/royalty-check`, `/audit`, `/billing`,
  `/contracts`, `/daily`, `/developers`, `/intake`, `/label`,
  `/marketplace`, `/resources`, `/support`, `/tools`, `/blog`, `/artist`,
  `/artists`, `/free-ai-key`, `/official`, `/first-session`: grep found
  no stale Artispreneur subscription price.

## Grep evidence

Before (baseline sweep, patterns `$99`, `96.45`, `annual only`,
`one annual plan`, `billed once a year`, `about $8`, `8.25`, `/yr`,
`billed annually`, `year plan` over `app/`, `components/`, `lib/`,
`content/`, `seo/`, `docs/`): WS2-scope hits were exactly the 22 files
above plus the allowed third-party/download prices. Representative
before lines: academy "All-Access is $99 per year, annual only";
services page foot "$99/year, one annual plan"; AdSlot "$99 per year,
about $8.25 per month effective"; label-os "$99 per artist seat per
month" (page, form, seat math $495/$990/$2,475 per month);
RoyaltyAuditGate "{price}/yr, billed annually"; ArtistProfilePage
"All-Access year plan"; start page "({allAccess} per year, billed
annually)".

After (same patterns, restricted to the 22 edited files):

```
grep -rn -E '\$99|96\.45|annual only|one annual plan|billed once a year|about \$8|8\.25|/yr|billed annually|year plan' <22 WS2 files>
(empty output)
```

After (same patterns, full WS2 scope: marketing pages, directory,
label-os, mission, recover, services, split-sheets, start, worth, free,
quiz, app settings/shop/worth, marketing/tools/agent/catalog/profile/
release/royalty/marketplace/content components, lib/email, lib/skills,
lib/content.ts, app/api/chat):

```
(empty output)
```

After (`9.99` / `$99` in WS2 scope): only the three allowed lines remain
(DirectoryShowcase $19.99 download; CD Baby from $9.99; FL Studio
from $99, both third-party).

Dash check: added lines in the 22 WS2 files contain no em dash and no
en dash:

```
git diff -- <22 WS2 files> | grep '^+' | grep -v '^+++' | grep -P '—|–'
(empty output)
```

(Note: a whole-tree added-line dash grep does show em dashes, but they
are in other workstreams' in-progress comments, e.g. `lib/tiers.ts`,
not in WS2 lines.)

## Checks run

- `git log --oneline -5` / `git status` (read-only, at start): base
  `94508cd`, only untracked `.sprint/`.
- Post-edit `git diff --stat` restricted to WS2 files: 22 files, 49
  insertions, 48 deletions (above).
- `npx tsc --noEmit` (npm install had finished; `node_modules/.bin/tsc`
  present): exit 2 with exactly 2 errors, both in WS1's
  `app/(marketing)/pricing/page.tsx` (lines 238, 291: `billingCadence`
  prop not on `CheckoutButtonProps`). Zero errors in any WS2 file.
  Cross-workstream contract error, noted not hacked around, for the
  coordinator/WS1.
- No `git add`, commit, push, deploy, or production/Stripe/env change.

## Dependencies

1. Rendered price values on the homepage, /start, /quiz, and
   RoyaltyAuditGate come from WS4's `lib/products.ts`
   (`ALL_ACCESS_PRICE_CENTS`). Verified read-only at WS2 finish:
   `ALL_ACCESS_PRICE_CENTS = 2000`, `PRO_PRICE_CENTS = 20000`,
   `LABEL_PRICE_CENTS = 2500`. WS2 changed only the cadence copy
   around those values. If WS4's constant moves, those surfaces move
   with it; the monthly cadence wording stays correct either way.
2. WS1 owns the pricing page, points, and referrals. WS2's academy and
   profile points lines assume the monthly points adaptation (up to
   50 percent off a monthly payment). See Risk 1.

## Remaining risks

1. Academy $49.50 floor became $10 per month on the assumption that
   points still redeem up to 50 percent off, now off a $20 monthly
   payment (matching the brief's WS1 draft). WS1 must confirm the
   monthly points mechanic; if points work differently monthly, the
   academy line and the profile "monthly plan" line need a WS1-led
   correction.
2. Label-os seat math keeps a yearly column, now recomputed at $25/seat
   ($1,500 / $3,000 / $7,500 per year). Those are 12x monthly arithmetic
   totals, not a billed-annually offer, and the copy says billed
   monthly plus waitlist. If the coordinator prefers no yearly figure
   anywhere near Label, drop the `yearly` field from `SEAT_MATH` and
   its render line.
3. `components/tools/ArtispreneurAudit.tsx` body copy still says
   "Artispreneur Pro gives you unlimited EPK runs..." while its button
   says "Upgrade to All-Access ($20/month)". That "Pro" is legacy
   product naming, not a price, so WS2 left it, but it now collides
   with the new Pro $200/mo tier name. Recommend the coordinator/WS1
   decide whether that line becomes "All-Access" or the new Pro tier.
4. Label waitlist framing on /label-os and /services is now explicit,
   but the /label-os page still shows seat math and a roster-review
   form, which reads as a sales offer. That matches the brief's
   instruction (display price + waitlist framing), but Patrick/WS1
   should confirm the waitlist wording is strong enough before ship.
5. Out-of-scope stale mentions below still render the old ladder until
   their owners land; WS2 did not touch them. A user can still reach
   old prices via those surfaces until WS1/WS3/WS4 integrate.

## Out-of-scope mentions found (for the coordinator, NOT edited)

WS1 (pricing, points, legal):
- `app/(marketing)/pricing/page.tsx` — old ladder (being rewritten by WS1).
- `app/(marketing)/points-and-referrals/page.tsx:32,92,100,218,227` —
  "$99 a year", "per year, annual only", "$49.50 floor", "9,645 cents
  per year", "4,823 cents per year".
- `app/(marketing)/legal/refunds/page.tsx:14` — only the allowed $19.99
  directory download; no stale subscription price (checked, no action).
- `lib/points.ts`, `PointsReferralCard` — not re-grepped in detail;
  owned by WS1.

WS3 (MCP, RAG, system prompt, tiers, entitlements, SEO):
- `lib/agent/system-prompt.ts:92` — "All-Access is $99/year (annual
  only, one plan)".
- `lib/tiers.ts:8,12` — "all_access $99/year", "label $99/mo/seat"
  (note: whole-tree diff shows WS3/WS4 already editing this file
  toward the ladder during WS2's run; verify at integration).
- `lib/entitlements.ts:6,7` — "all_access $99/year (annual only)",
  "label $99/mo/seat".
- `content/rag/corpus.json` — contains the old All-Access line
  ("$96.45/yr, Full Agent Access: $96.45/year, annual only").
- `seo/AEO-STRATEGY.md`, `seo/CITATION-TRACKER.md`,
  `seo/llms.txt.draft` — matched the stale-price grep; WS3-owned.

WS4 (billing, Stripe, products):
- `lib/products.ts`, `lib/stripe-prices.ts`, `lib/credits/pricing.ts`,
  `app/api/billing/checkout/route.ts:108` ("All-Access is annual
  only: a monthly cadence request has no variant"), `scripts/stripe/*`,
  `tests/ws4-pricing.test.ts` — in active WS4 edit during WS2's run
  (products.ts already reads 2000/20000/2500 cents at WS2 finish);
  verify at integration, do not let WS2's copy diverge from WS4's
  final constants.

Non-user-facing (not edited by WS2; coordinator to decide if docs need
a sweep): `docs/00-game-plan-one-must-act.md`, `docs/20-playbook.md`,
`docs/24-catalogue-homepage-storage-plan.md`,
`docs/28-artispreneur-os/*`, `docs/29-label-os-review.md`,
`docs/label-agents/*`, `docs/redesign/*`, `docs/v2-layout-plan.md`,
`docs/Artispreneur Redesign Plan HubSpot for Artists.md`,
`docs/agents-skills-guide/index.html` — all matched the stale-price
grep. These are internal docs, not user-facing surfaces.
