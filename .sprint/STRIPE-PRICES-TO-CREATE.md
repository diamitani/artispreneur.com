# Stripe prices Patrick must create (pricing ladder, 2026-10-28 tap)

**Owner tap — do NOT run `npm run stripe:sync -- --apply` against live Stripe
until Patrick approves.** Preview first (`npm run stripe:sync`, no writes),
then apply with a test key, then live on his word. The script
(`scripts/stripe/sync-products.ts`) creates exactly these three prices; the
table below is what to verify in the Stripe dashboard afterwards. No other
prices are needed for the ladder. Currency is USD throughout.

## Prices to create

| # | Product (Stripe product id) | Product slug (metadata.slug) | Price lookup key | Amount | Currency | Recurring cadence | Checkout? |
|---|---|---|---|---|---|---|---|
| 1 | All-Access (`ap_all_access_monthly`) | `all-access` | `all_access_monthly` | **$20.00 (2000 cents)** | USD | **month** | Yes — $20/mo |
| 2 | Pro (`ap_pro_monthly`) | `pro` | `pro_monthly` | **$200.00 (20000 cents)** | USD | **month** | Yes — $200/mo (see note) |
| 3 | Label (per artist seat) (`ap_label_seat_monthly`) | `label` | `label_seat_monthly` | **$25.00 (2500 cents)** per seat | USD | **month** | **NO — waitlist only** |

Notes:

- **Product ids** (`ap_<lookup_key>`) are fixed by the sync script; if the
  products already exist in Stripe under those ids, the script updates their
  name/description/metadata instead of duplicating them.
- **Lookup keys are the checkout contract.** `lib/stripe-prices.ts`
  (`SUBSCRIPTION_TIER_LOOKUP_KEYS`) resolves All-Access by
  `all_access_monthly` and Pro by `pro_monthly`. If a key is misspelled in
  Stripe, that tier's checkout honestly 503s ("its Stripe price has not
  been created") instead of charging anything — check the key first when
  debugging a 503.
- **Env alternative (optional).** Instead of, or in addition to, lookup
  keys, Vercel may set `STRIPE_PRICE_ALL_ACCESS_MONTHLY` and
  `STRIPE_PRICE_PRO_MONTHLY` to the created price IDs. The route prefers
  the env ID and falls back to the lookup key. Never set the retired annual
  env var — code no longer reads it, and an annual price ID must never be
  attached to a monthly plan.
- **Label price is created for readiness only.** Label stays
  `availability: "planned"` in code, so the synced price cannot be bought
  until Patrick flips it live. Creating it now does not enable checkout.
- **Pro entitlement gate.** Do not enable the Pro CTA until WS3 maps the
  `pro` slug to an entitlement tier (see `.sprint/WS4-report.md`); checkout
  without that mapping would collect $200/mo and grant nothing.

## What NOT to create / what to retire

- Do **NOT** create any annual (`year`) price for All-Access, Pro, or Label.
  The retired annual All-Access price must not be reused: after the ladder
  prices are live, **archive the old annual price in the Stripe dashboard**
  and remove the retired annual env var from Vercel.
- Do **NOT** recreate $99/yr, $96.45/yr, or $9.99/mo prices. Nothing in the
  codebase references them anymore; recreating them would only create a
  stale-price hazard.
- Existing subscribers on the old annual price keep that price (the sync
  script does not touch the retired key). Migrating them is a separate
  Patrick decision — not part of this creation list.

## Verification after creation

1. In Stripe: each lookup key above resolves to one active price at the
   exact amount and monthly interval shown.
2. In the app: All-Access and Pro checkouts succeed (test mode first) at
   $20 and $200; an `annual` cadence request to `/api/billing/checkout`
   returns 400; a Label checkout request returns 503.
3. If a tier's price is missing, its checkout returns 503 with the
   "Stripe price has not been created" message — that is the designed safe
   failure, not a bug.
