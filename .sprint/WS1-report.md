# WS1 Report: Pricing Surfaces (pricing-ladder sprint, 2026-10-28)

Owner decision applied: ChatGPT ladder, superseding the Oct 23 $96.45/yr
annual-only decision and the live $99/yr figure. Approved ladder used
exactly, no numbers changed: Free $0 forever, All-Access $20/mo billed
monthly, Pro $200/mo billed monthly (new tier), Label $25/seat/mo billed
monthly per seat, roster features still planned and not purchase-ready.

## Files changed (WS1 files only, left uncommitted)

- `app/(marketing)/pricing/page.tsx`
  - Four tiers in a `md:grid-cols-2 xl:grid-cols-4` grid: Free $0 forever,
    All-Access $20/mo, Pro $200/mo, Label $25/seat/mo.
  - All annual framing removed: no $99/yr, $96.45/yr, "about $8.25/mo",
    "one annual plan", "billed once a year", "covers your full release
    cycle", and no `/year` or `per year` anywhere in WS1 files.
  - All-Access card: "Monthly, billed monthly, cancel anytime", access
    until the end of the paid month. Points note now reads "Your next
    month would be ...".
  - Pro card (draft, derived only from All-Access plus the brief):
    "Everything in All-Access", "20x token capacity, up from 5x on
    All-Access", "Priority processing", "Expanded allowances", plus the
    Academy/contracts/EPK line and monthly cancel terms. Nothing else
    invented.
  - Label card: $25/seat/mo shown, badge and copy "Planned, not
    available for purchase yet", waitlist CTA to `/for-managers` only.
    No Label checkout button anywhere.
  - FAQ: "Is there a monthly All-Access plan?" now answers YES, $20/mo
    billed monthly. Cancel FAQ is monthly. Label FAQ states the
    $25/seat/mo planned price and that checkout is unavailable until
    features are built and tested. Added a Pro FAQ with the draft set.
  - CTAs: All-Access and Pro use `<CheckoutButton slug billingCadence="monthly">`.
    Purchasability now checks the `monthly` cadence variant (was `annual`).
    Fallback buttons read "Monthly checkout coming soon".
  - Imports use the WS4 contract names (see Interface notes).
- `app/(marketing)/legal/terms/page.tsx`
  - All-Access and Pro are monthly subscriptions renewing each month.
    Pro description matches the pricing page draft set. Label is
    "planned, not available for purchase yet" and will be per seat per
    month when it launches. Payments section: billed monthly, access
    until the end of the month paid for, no prorated refunds for partial
    months (policy kept, period changed to month). Liability cap now
    refers to the subscription month.
- `app/(marketing)/legal/refunds/page.tsx`
  - Heading now "Subscriptions (All-Access, Pro & Label)". Subscriptions
    billed monthly, access through the end of the month paid for, no
    prorated refunds for partial months (kept). Label seats take effect
    on next renewal once Label launches, and a line states no Label
    charge can occur until it launches. The $19.99 directory download
    line was left untouched.
- `app/(marketing)/points-and-referrals/page.tsx`
  - Metadata, hero math, how-points, stacking example and rules are all
    monthly. Hardcoded old cents (9,645 / 4,823 / 965 per year) replaced
    with computed values from the live constants, so they cannot drift
    again.
  - Referral: 20 percent of the amount actually paid each month, paid as
    account credit, no self referral, reverses on refund, stacks
    independently with points.
  - Draft floors stated: All-Access $10/mo, Pro $100/mo, Label
    $12.50/seat/mo, all at up to 50 percent off a monthly payment.
- `components/settings/PointsReferralCard.tsx`
  - Points copy: up to 50 percent off a monthly payment (was annual
    price). Referral copy: 20 percent of what they actually pay each
    month, plus the no self referral and reverses-on-refund rules.
- `lib/points.ts` (monthly adaptation only, no earn-table or ledger changes)
  - Header and comments rewritten from annual to monthly checkout.
  - `MAX_POINTS_DISCOUNT_CENTS` is still `floor(ALL_ACCESS_PRICE_CENTS / 2)`,
    which is now 1000 on 2000.
  - New: `POINTS_MONTHLY_FLOORS_CENTS = { "all-access": 1000, pro: 10000,
    label: 1250 }`, `PointsTierSlug`, and `pointsMonthlyFloorCents(tier)`.
  - `discountCentsForBalance` cap is now per amount: `floor(amountCents / 2)`,
    so the same function serves Pro ($100 cap) and Label ($12.50 cap)
    when the caller passes the tier floor. For All-Access the result is
    identical to the old constant cap, and it stays backward compatible
    with the old 9900/4950 values if run against pre-WS4 constants.

Copy rules: plain language throughout WS1 files, no em dashes and no
en dashes in any WS1 file (verified by grep), brand line kept: "We share
in your wealth and growth, not just another taker."

Not touched, per instructions: `lib/products.ts`, `lib/stripe-prices.ts`,
`app/api/billing/**`, `scripts/stripe/**`, any WS2/WS3/WS4 file, AI
credit plans, the $19.99 directory download, CD Baby, RevenueCat,
per-release $29. Other modified files in `git status` belong to the
other workstreams sharing this worktree.

## Checks run, with results

- `git log --oneline -5` / `git status` (read-only, first): base
  `94508cd`, branch `pricing-ladder-2026-10-28`, worktree clean except
  `.sprint/` before WS1 edits.
- Grep sweeps over all six WS1 files: zero matches for `annual`, `year`,
  em dash, en dash, `$99/yr`, `96.45`, `8.25`, "billed once a year",
  "full release cycle", "one annual plan", `/year`, `per year`, and
  `ALL_ACCESS_EFFECTIVE_MONTHLY_CENTS`. The only "annual" style negation
  was deliberately removed too, so the word does not appear at all.
- `node_modules/.bin/tsc --noEmit` (full repo, after WS4 landed in the
  shared worktree): exactly 2 errors, both in the pricing page, both the
  same cause (see Remaining risks). No errors in terms, refunds,
  points-and-referrals, PointsReferralCard, or lib/points.ts, and no
  errors for any WS4 contract name.
- Live math check via `tsx` against the landed WS4 constants:
  `ALL_ACCESS_PRICE_CENTS = 2000`, `ALL_ACCESS_MINIMUM_CHECKOUT_CENTS = 1000`,
  `MAX_POINTS_DISCOUNT_CENTS = 1000`, floors `{ all-access: 1000,
  pro: 10000, label: 1250 }`. Verified: All-Access max discount 1000,
  100 points = 100, max-points plan charges 1000; Pro max discount
  10000; Label max discount 1250 and max-points plan charges 1250;
  zero/negative balances discount 0. All as expected.
- No dev server render was run: the worktree is shared and other
  workstreams were mid-edit, and no deploy or commit was made.

## Interface notes for the coordinator

- WS4 contract names are already present in the worktree and resolve:
  `ALL_ACCESS_PRICE_CENTS = 2000`, `ALL_ACCESS_MONTHLY_PRICE_CENTS = 2000`,
  `PRO_SLUG = "pro"`, `PRO_PRICE_CENTS = 20000`,
  `PRO_MONTHLY_PRICE_CENTS = 20000`, `LABEL_SLUG = "label"`,
  `LABEL_PRICE_CENTS = 2500`, `LABEL_MONTHLY_PRICE_CENTS = 2500`,
  `getProduct("pro")`, `formatPriceCents`. The pricing page and
  points page use exactly these names. `ALL_ACCESS_MINIMUM_CHECKOUT_CENTS`
  is now 1000.
- The points page imports `POINTS_MONTHLY_FLOORS_CENTS` from
  `lib/points.ts` (a WS1 export). If WS4 prefers to own floors in
  `lib/products.ts`, that import is the one place to repoint.

## Remaining risks / coordinator actions (WS1 cannot clear these alone)

1. BLOCKER FOR CLEAN TYPECHECK (1 fix, not a WS1 file): the pricing
   page passes `billingCadence="monthly"` to `CheckoutButton`, but
   `components/billing/CheckoutButton.tsx` still only accepts `slug`.
   tsc errors at pricing page lines 238 and 291 (TS2322). Required fix:
   add `billingCadence?: "monthly" | "annual"` to `CheckoutButtonProps`
   and include it in the POST body to `/api/billing/checkout` (that
   route already accepts a `billingCadence` field). Until that lands,
   a slug-only checkout would fall back to the route default, so this
   must land with the WS1 page. I did not edit CheckoutButton because
   it is outside my file list.
2. Stripe price IDs and the checkout route's cadence handling are WS4 /
   coordinator owned. In particular, confirm the route no longer rejects
   a monthly All-Access request (base code rejected it) and that the
   monthly Stripe prices for All-Access and Pro exist before these
   CTAs go live; otherwise the page honestly shows "Monthly checkout
   coming soon".
3. Tests: `tests/ws4b-points-referral.test.ts` still pins the old
   9900/4950 values and was not in my file list, so I did not update
   it. The coordinator should update it to 2000/1000 (and add Pro/Label
   floor cases) before calling the suite green. My `discountCentsForBalance`
   change is compatible with both old and new values, so the pure-math
   assertions only fail on their hardcoded constants, not on behavior.
4. Pro feature set is draft only, per the brief: everything in
   All-Access plus 20x tokens, priority processing, expanded allowances.
   "Expanded allowances" is intentionally vague; do not ship Pro as
   final until Patrick defines what those allowances are.
5. Label copy says $25/seat/mo "when it launches". That price display
   is approved, but no Label checkout, entitlement, or seat logic was
   added by WS1, and none should be inferred from the card.
