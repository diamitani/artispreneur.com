-- 014_directory_download_product.sql — one-time directory CSV/contact export
--
-- Founder pricing: $19.99 once (docs previously mentioned $49). Stripe Price ID
-- stays null until scripts/sync-stripe-products.ts wires it; checkout falls
-- back to price_data like other one-time skills.

insert into public.products (slug, name, department, group_name, billing_model, amount_cents, blurb) values
  (
    'directory-download',
    'Directory download',
    'Directory',
    'Directory',
    'one-time',
    1999,
    'One-time CSV / verified contact export of the industry directory. Unlock contacts and bulk export without a subscription.'
  )
on conflict (slug) do update set
  name = excluded.name,
  department = excluded.department,
  group_name = excluded.group_name,
  billing_model = excluded.billing_model,
  amount_cents = excluded.amount_cents,
  blurb = excluded.blurb;
