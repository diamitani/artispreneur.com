# WS4 report — checkout wiring (SAFE), pricing ladder 2026-10-28

Owner: Patrick Diamitani. Base: worktree `ap-pricing-ladder-wt`, branch
`pricing-ladder-2026-10-28`, base commit `94508cd` (tree-identical to remote
main `diamitani/artispreneur.com @ 61beb740`; verified clean at start except
untracked `.sprint/` scaffold). No push, no deploy, no Stripe writes, no
env/migration changes, no external sends. All WS4 edits left uncommitted.

## Approved ladder implemented (do not change)

- Free $0 forever (no product row, unchanged).
- All-Access **$20/mo, billed monthly**.
- Pro (NEW tier) **$200/mo, billed monthly**.
- Label **$25/seat/mo, billed monthly, waitlist only, NO checkout**.
- Retired, never chargeable again: $99/yr, $96.45/yr, $9.99/mo
  Artispreneur monthly price. Untouched by design: $19.99 directory download,
  per-release $29 (planned, amount 0), AI credit plans, CD Baby pricing,
  RevenueCat fallback amount.

## Files changed (WS4 only)

| File | Change |
|---|---|
| `lib/products.ts` | Canonical ladder. `ALL_ACCESS_PRICE_CENTS = 2000`, `ALL_ACCESS_MONTHLY_PRICE_CENTS = 2000`; `PRO_SLUG = "pro"`, `PRO_PRICE_CENTS = 20000`, `PRO_MONTHLY_PRICE_CENTS = 20000`; `LABEL_SLUG = "label"` (unchanged), `LABEL_PRICE_CENTS = 2500`, `LABEL_MONTHLY_PRICE_CENTS = 2500`. New `PRO` product (subscription, available, monthly variant). Label stays `planned` with an explicit monthly variant that is itself `planned`, and `stripePriceId: null`. All-Access blurb now $20/mo monthly. Points floor `ALL_ACCESS_MINIMUM_CHECKOUT_CENTS`: 4950 → **1000** (half the $20 price; the old floor was half the retired annual price and exceeded the new full price). |
| `lib/products.ts` (removals) | `ALL_ACCESS_ANNUAL_PRICE_CENTS` and `ALL_ACCESS_EFFECTIVE_MONTHLY_CENTS` **REMOVED, not renamed** — any stale caller fails loudly at build time. `resolveCheckoutPrice` returns `null` for `"annual"` on every subscription product (no annual variant exists anywhere). All-Access now reads `STRIPE_PRICE_ALL_ACCESS_MONTHLY`; Pro reads `STRIPE_PRICE_PRO_MONTHLY`. The retired annual env var is never read. |
| `lib/stripe-prices.ts` | Ladder safety policy documented. New `SUBSCRIPTION_TIER_LOOKUP_KEYS` (`all-access → all_access_monthly`, `pro → pro_monthly`), `lookupKeyForSubscriptionSlug`, `isSyncedPriceOnlyTier`. `oneTimeLineItem` (inline fallback) unchanged and still one-time-only. |
| `app/api/billing/checkout/route.ts` | Monthly-only for ladder tiers. `"annual"` for All-Access or Pro → **400**, never remapped. Slug-only (no cadence) defaults to monthly via `resolveCheckoutPrice`. Ladder tiers are **synced-price-only**: env price ID, else synced lookup-key price; when neither exists → **503** "`<Name> checkout is not available yet: its Stripe price has not been created.`" with **no Stripe call and no charge**. Inline `price_data` survives ONLY for non-ladder products at canonical amounts. Label still hard-rejected (503) before the planned-product gate. Subscription mode for both ladder tiers (unchanged `mode` logic). Points-discount inline path (All-Access only) now runs only *after* the synced-price gate, at an amount derived from the resolved monthly price, floored at $10.00 (comment corrected from $49.50). |
| `scripts/stripe/sync-products.ts` | `all_access_monthly` $20/mo, `pro_monthly` $200/mo, `label_seat_monthly` $25/seat/mo. Retired annual key is NOT synced. **NOT run with `--apply`** (see below). |
| `tests/ws4-pricing.test.ts` | All assertions rewritten to the ladder (16 tests). Pricing-page copy assertions removed on purpose: the pricing page is WS1-owned; this file now asserts the checkout contract only. |
| `lib/stripe.ts` | **Unchanged** — checkout needed nothing from it. |

## Checks run (results)

- `npx tsx --test tests/ws4-pricing.test.ts` — **16/16 pass**.
- `npx tsx --test tests/billing-entitlements.test.ts` — **3/3 pass** (route
  source patterns for promotion-code scoping still hold).
- `npx tsc --noEmit` — **2 errors, both NOT in WS4 files**: WS1's in-progress
  `app/(marketing)/pricing/page.tsx` (lines 238, 291) passes a `billingCadence`
  prop to `components/billing/CheckoutButton`, whose props do not accept it.
  Left for WS1/coordinator (see below). No type errors in any WS4 file.
- Grep over all WS4 files for `9900`, `96.45`, `ALL_ACCESS_ANNUAL`,
  `EFFECTIVE_MONTHLY`, the retired annual env var, the retired annual lookup
  key, `recurring: "year"` — **zero matches**. Grep for remaining importers
  of the removed constants anywhere in the repo — **zero matches**.
- `npx tsx scripts/stripe/sync-products.ts` (no key, no `--apply`) — exits
  asking for `STRIPE_SECRET_KEY`, makes **no Stripe call**. `--apply` was
  deliberately NOT run: it creates real Stripe objects = Patrick's tap.
- Webhook/entitlement logic read, not changed: `app/api/billing/webhook/route.ts`
  + `lib/stripe-tiers.ts` + `lib/tiers.ts` (WS3-owned) resolve tiers from
  `metadata.slug` via `tierForProductSlug`. See risk #1.

## Safety argument: no stale charge path remains (WS4 scope)

1. **One canonical amount per tier, one resolution helper.** Display and
   checkout both read `lib/products.ts`; the route charges exactly what
   `resolveCheckoutPrice` returns and contains no hardcoded `price_*` ID and
   no `unit_amount: product.amountCents` path (asserted in tests).
2. **Annual cannot resolve.** No product has an annual variant, so
   `resolveCheckoutPrice(product, "annual")` is `null` for every tier, and
   the route additionally 400s annual requests for All-Access/Pro before
   resolution. There is no annual price, ID, env var, or lookup key left
   for any code path to reach.
3. **Synced-price-only for ladder tiers.** A ladder checkout either uses a
   real synced Stripe price (env ID or lookup key, both at the NEW amount
   and monthly interval) or it does not happen at all (503, no session).
   The old inline-fallback danger is closed for these tiers: the only
   inline ladder path is the WS4b points discount, which runs after the
   gate and derives its amount from the resolved monthly price.
4. **Label cannot be sold.** Three independent gates: route hard-rejects the
   label slug, `isPurchasableProduct` rejects `planned`, and Label's
   `stripePriceId` is `null` — there is nothing to charge with.
5. **Sync cannot recreate the old price.** The sync script no longer lists
   any annual price; running it (preview or `--apply`, on Patrick's tap)
   creates only the three ladder prices in `.sprint/STRIPE-PRICES-TO-CREATE.md`.

## For the coordinator (files WS4 did NOT touch, needing action)

1. **Pro entitlement mapping (WS3, BLOCKS Pro going live).**
   `lib/tiers.ts tierForProductSlug("pro")` currently returns `null`, so the
   webhook would grant no tier to a paying Pro subscriber. WS4 wired Pro
   checkout exactly as tasked, but Pro must not be sold until WS3 decides
   whether Pro maps to `all_access`, a new tier, or something else, and the
   webhook test (`webhook denies unmapped subscription product`) is updated.
   All-Access mapping is unchanged and safe.
2. **WS1 pricing page tsc errors (2).** `app/(marketing)/pricing/page.tsx`
   passes `billingCadence` to `CheckoutButton`, which does not accept that
   prop. Safe options: add the prop to `components/billing/CheckoutButton`
   (not a WS4 file) or drop it — slug-only checkout already defaults to
   monthly for ladder tiers, so dropping changes nothing at checkout.
3. **`lib/env.ts` + `.env.example` (coordinator-owned).** They still declare
   the retired annual env var. Add `STRIPE_PRICE_ALL_ACCESS_MONTHLY` and
   `STRIPE_PRICE_PRO_MONTHLY` (optional, presence-only) and retire the
   annual entry; WS4 code reads the new vars directly from `process.env`,
   so this is boot-log hygiene, not a functional blocker. Production env
   must then set the new vars (or rely on lookup keys) — see the
   companion doc.
4. **Tests outside WS4 scope that encode the old ladder.** `tests/ws4b-points-referral.test.ts`
   asserts the old $99 price and an annual resolution, and `lib/points.ts`
   (WS1) computes its discount cap from `ALL_ACCESS_PRICE_CENTS` (now $20,
   so its cap self-adjusts to $10 — verify WS1's page copy matches the
   $10 floor). WS4 did not edit them per the do-not-touch list.
5. **Old Stripe objects (Patrick's tap, after ladder prices exist).**
   Archive the retired annual All-Access price in the Stripe dashboard and
   remove the retired annual env var from Vercel. Not required for code
   safety (nothing references them anymore) — hygiene so nobody reuses them.
6. **Existing subscribers.** The sync script archives a price only when its
   lookup key changes amount; the retired annual key is untouched by it, so
   existing annual subscriptions keep their old price until Patrick decides
   migration. WS4 made no migration decision and changed no webhook logic.

## Remaining risks (honest)

- **Pro entitlement gap (#1 above)** is the one live-money risk: checkout
  works, granting does not yet. Do not enable the Pro CTA until WS3 closes it.
- **Until Patrick creates the ladder Stripe prices, ladder checkout 503s
  honestly** (by design). That is the safe failure, but it means the pricing
  page CTAs must surface the 503 message rather than a generic error — WS1
  to confirm CTA error handling.
- **Points-discount inline path** is the single remaining inline charge for
  a ladder tier; it is amount-safe (resolved monthly price, $10 floor) but
  the QA gate should exercise one discounted All-Access checkout end-to-end
  against a test Stripe price before launch.
