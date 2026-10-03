/**
 * sync-stripe-products.ts — Idempotent Stripe catalog sync (Phase 1 "Real money")
 *
 * DO NOT RUN until a real key exists: requires STRIPE_SECRET_KEY,
 * SUPABASE_URL, and SUPABASE_SERVICE_ROLE_KEY in the environment.
 * There is currently NO Stripe key in the Secure Vault or env — this script
 * is committed/uncommitted-but-ready only.
 *
 * What it does:
 *   1. Reads every row in public.products via the service-role client.
 *   2. Skips any row that already has stripe_price_id set (safe to re-run).
 *   3. For each remaining row:
 *      - Creates a Stripe Product (name = products.name, metadata.slug = slug).
 *      - Creates a Stripe Price:
 *          one-time     -> one-time price (used with Checkout mode "payment")
 *          subscription -> recurring monthly price (used with Checkout mode "subscription")
 *      - Writes the price id back to products.stripe_price_id.
 *
 * Usage:
 *   npx tsx scripts/sync-stripe-products.ts            # live sync
 *   npx tsx scripts/sync-stripe-products.ts --dry-run  # RECOMMENDED first:
 *                                                      # logs what would be created
 */

import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

const DRY_RUN = process.argv.includes("--dry-run");

interface ProductRow {
  slug: string;
  name: string;
  department: string;
  group_name: string;
  billing_model: "one-time" | "subscription";
  stripe_price_id: string | null;
  amount_cents: number;
  currency: string;
  blurb: string;
}

function requiredEnv(name: string): string {
  const v = process.env[name];
  if (!v) {
    throw new Error(`Missing required env var ${name}. Set it before running (never commit it).`);
  }
  return v;
}

async function main(): Promise<void> {
  const stripeKey = requiredEnv("STRIPE_SECRET_KEY");
  const supabaseUrl = requiredEnv("SUPABASE_URL");
  const serviceRoleKey = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");

  const stripe = new Stripe(stripeKey);
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  const { data: products, error } = await supabase
    .from("products")
    .select("slug, name, department, group_name, billing_model, stripe_price_id, amount_cents, currency, blurb")
    .is("stripe_price_id", null)
    .order("slug");

  if (error) throw new Error(`Failed to read products: ${error.message}`);

  const pending = (products ?? []) as ProductRow[];
  if (pending.length === 0) {
    console.log("Nothing to sync: every product already has a stripe_price_id.");
    return;
  }

  console.log(`${DRY_RUN ? "[DRY RUN] Would" : "Will"} create ${pending.length} Stripe price(s):\n`);

  for (const p of pending) {
    const recurring = p.billing_model === "subscription";
    const summary =
      `  ${p.slug} — ${p.name} — ${p.amount_cents / 100} ${p.currency.toUpperCase()}` +
      (recurring ? " / month (recurring)" : " (one-time)");

    if (DRY_RUN) {
      console.log(summary);
      continue;
    }

    // Create the Stripe Product.
    const product = await stripe.products.create({
      name: p.name,
      description: p.blurb,
      metadata: { slug: p.slug, department: p.department, group: p.group_name },
    });

    // Create the Price. One-time rows -> payment mode; subscription rows
    // (all-access, label) -> recurring monthly, for Checkout subscription mode.
    const price = await stripe.prices.create({
      product: product.id,
      unit_amount: p.amount_cents,
      currency: p.currency,
      ...(recurring ? { recurring: { interval: p.slug === "all-access" ? "year" : "month" } } : {}),
      metadata: { slug: p.slug },
    });

    const { error: updateError } = await supabase
      .from("products")
      .update({ stripe_price_id: price.id })
      .eq("slug", p.slug);

    if (updateError) {
      throw new Error(
        `Created Stripe price ${price.id} for ${p.slug} but failed to write it back: ${updateError.message}`
      );
    }

    console.log(`${summary} -> ${price.id}`);
  }

  console.log(`\nDone${DRY_RUN ? " (dry run — nothing was created)" : ""}.`);
}

main().catch((err: unknown) => {
  console.error("sync-stripe-products failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
