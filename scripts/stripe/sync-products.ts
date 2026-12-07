/**
 * Create every Artispreneur product and price in Stripe, idempotently.
 *
 *   npm run stripe:sync              preview only (no writes)
 *   npm run stripe:sync -- --apply   create what's missing
 *
 * Needs STRIPE_SECRET_KEY in the environment (test key first, then live).
 * Products get fixed ids (ap_<lookup_key>) and metadata.slug, prices get
 * lookup keys. Checkout finds prices by lookup key (lib/stripe-prices.ts),
 * so nothing needs copying into Vercel afterwards. If an amount changes in
 * code, a new price is created and the lookup key moves to it; the old price
 * is archived, and existing subscriptions keep their old price.
 *
 * LADDER (Patrick's 2026-10-28 tap — supersedes every prior price):
 * All-Access $9.99/mo (all_access_monthly), Pro $200/mo (pro_monthly),
 * Label $25/seat/mo (label_seat_monthly, waitlist only).
 * DO NOT run --apply against live Stripe without Patrick's explicit tap:
 * --apply creates real Stripe objects. The retired annual key is
 * deliberately NOT synced here; archive that old price in the
 * Stripe dashboard after the ladder prices are live (see
 * .sprint/STRIPE-PRICES-TO-CREATE.md). Lookup keys here MUST match
 * lib/stripe-prices.ts SUBSCRIPTION_TIER_LOOKUP_KEYS exactly.
 */
import Stripe from "stripe";
import { CREDIT_PACKS } from "../../lib/credits/pricing";
import { DOWNLOADS } from "../../lib/downloads/catalog";
import { STORAGE_ADDONS } from "../../lib/storage/plans";
import { ALL_ACCESS_PRICE_CENTS, ALL_ACCESS_SLUG, LABEL_PRICE_CENTS, LABEL_SLUG, PRO_PRICE_CENTS, PRO_SLUG } from "../../lib/products";

interface Item {
  lookupKey: string;
  name: string;
  description: string;
  amountCents: number;
  recurring?: "month" | "year";
  metadata: Record<string, string>;
}

const ITEMS: Item[] = [
  { lookupKey: "all_access_monthly", name: "All-Access", description: "Every agent and skill, the full Academy, directory contacts and 5x assistant capacity. Billed monthly.", amountCents: ALL_ACCESS_PRICE_CENTS, recurring: "month", metadata: { slug: ALL_ACCESS_SLUG, kind: "subscription" } },
  { lookupKey: "pro_monthly", name: "Pro", description: "Pro tier. Billed monthly.", amountCents: PRO_PRICE_CENTS, recurring: "month", metadata: { slug: PRO_SLUG, kind: "subscription" } },
  { lookupKey: "label_seat_monthly", name: "Label (per artist seat)", description: "Roster workspace, team seats, 3,000 AI credits a month per seat. Waitlist only until launched.", amountCents: LABEL_PRICE_CENTS, recurring: "month", metadata: { slug: LABEL_SLUG, kind: "subscription" } },
  ...CREDIT_PACKS.map((p) => ({ lookupKey: p.lookupKey, name: `AI credits: ${p.name}`, description: "Prepaid Artispreneur AI credits. 1 credit = $0.01. Never expire.", amountCents: p.priceCents, metadata: { kind: "credit_pack", pack_id: p.id } })),
  // Storage add-ons: PLACEHOLDER prices in lib/storage/plans.ts, Patrick approves before --apply.
  ...STORAGE_ADDONS.map((a) => ({ lookupKey: a.lookupKey, name: `Storage: ${a.name}`, description: "Extra Artispreneur storage for uploads, generated files, EPKs and catalogue masters. Billed monthly, cancel anytime.", amountCents: a.priceCents, recurring: "month" as const, metadata: { kind: "storage_addon", addon_id: a.id } })),
  ...DOWNLOADS.map((d) => ({ lookupKey: d.lookupKey, name: `Download: ${d.name}`, description: d.blurb.slice(0, 300), amountCents: d.priceCents, metadata: { kind: "download", sku: d.sku } })),
];

async function main() {
  const apply = process.argv.includes("--apply");
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) { console.error("Set STRIPE_SECRET_KEY first (use a test key to try it)."); process.exit(1); }
  const stripe = new Stripe(key);
  console.log(`${key.startsWith("sk_live_") ? "LIVE" : "TEST"} mode · ${ITEMS.length} prices · ${apply ? "APPLYING" : "preview (add --apply to write)"}\n`);

  for (const item of ITEMS) {
    const productId = `ap_${item.lookupKey}`;
    const [existing] = (await stripe.prices.list({ lookup_keys: [item.lookupKey], limit: 1 })).data;
    const same = existing && existing.active && existing.unit_amount === item.amountCents &&
      (existing.recurring?.interval ?? undefined) === item.recurring;
    if (same) { console.log(`ok      ${item.lookupKey.padEnd(44)} $${(item.amountCents / 100).toFixed(2)}`); continue; }
    console.log(`${existing ? "update" : "create"}  ${item.lookupKey.padEnd(44)} $${(item.amountCents / 100).toFixed(2)}${item.recurring === "year" ? "/yr" : item.recurring ? "/mo" : ""}`);
    if (!apply) continue;

    let product: Stripe.Product;
    try {
      product = await stripe.products.retrieve(productId);
      await stripe.products.update(productId, { name: item.name, description: item.description, metadata: item.metadata, active: true });
    } catch {
      product = await stripe.products.create({ id: productId, name: item.name, description: item.description, metadata: item.metadata });
    }
    await stripe.prices.create({
      product: product.id,
      currency: "usd",
      unit_amount: item.amountCents,
      lookup_key: item.lookupKey,
      transfer_lookup_key: true,
      metadata: item.metadata,
      ...(item.recurring ? { recurring: { interval: item.recurring } } : {}),
    });
    if (existing) await stripe.prices.update(existing.id, { active: false });
  }
  console.log(apply ? "\nDone. Checkout now uses these prices." : "\nPreview only. Run again with --apply to create them.");
}

main().catch((err) => { console.error(err instanceof Error ? err.message : err); process.exit(1); });
