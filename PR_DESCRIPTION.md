# Directory download — $19.99 one-time

Adds a one-time **Directory download** product ($19.99) so buyers can unlock verified contacts + CSV export without All-Access.

## Product
- Slug: `directory-download` in `lib/products.ts` (`billingModel: "one-time"`, `amountCents: 1999`, `stripePriceId: null`)
- Seed migration: `supabase/migrations/014_directory_download_product.sql`
- Excluded from Artist Shop marketplace grid (pricing + directory only)

## Entitlement
- `hasDirectoryUnlock` accepts All-Access/Label **or** a completed `directory-download` purchase (mirrors skill purchases via `hasPurchase`)

## UI
- **/pricing** — “Directory download — $19.99 once” card beside subscriptions + FAQ
- **/directory** — checkout CTA when not entitled; export/unlock copy mentions $19.99
- Homepage Directory showcase — light secondary CTA to pricing

## Notes
- Stripe price stays null until sync script; checkout uses the same `price_data` fallback as other one-time skills
- Docs $49 export mentions → $19.99
- Subscriptions unchanged; no Vercel deploy in this PR
