/**
 * Saved cards via Stripe. The card number goes from the artist's browser to
 * Stripe (Checkout in setup mode creates a SetupIntent; no Stripe.js bundle
 * needed). We store the PaymentMethod id, brand and last 4 only.
 *
 * The portal runner never types a card: payment steps are a pause and the
 * artist pays on the portal through Live View. pm_ references exist for
 * charges Artispreneur itself makes (Artist Shop) and a future Stripe Issuing
 * virtual card flow.
 */
import type Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getProfile } from "../entitlements";

export async function customerFor(stripe: Stripe, sb: SupabaseClient, userId: string, email?: string): Promise<string> {
  const profile = await getProfile(sb, userId).catch(() => null);
  if (profile?.stripe_customer_id) return profile.stripe_customer_id;
  const { data: refs } = await sb.from("payment_method_refs").select("stripe_customer_id").eq("user_id", userId).limit(1).maybeSingle();
  if (refs?.stripe_customer_id) return refs.stripe_customer_id as string;
  const c = await stripe.customers.create({ email, metadata: { supabase_user_id: userId } });
  return c.id;
}

export async function startCardSetup(stripe: Stripe, sb: SupabaseClient, userId: string, origin: string, email?: string): Promise<string> {
  const customer = await customerFor(stripe, sb, userId, email);
  const session = await stripe.checkout.sessions.create({
    mode: "setup",
    customer,
    payment_method_types: ["card"],
    client_reference_id: userId,
    metadata: { purpose: "artispreneur_saved_card", supabase_user_id: userId },
    success_url: `${origin}/api/secure/card/complete?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/app/royalties?card=cancelled`,
  });
  if (!session.url) throw new Error("no_session_url");
  return session.url;
}

/** Called on return from Checkout: verify ownership, store the reference. */
export async function completeCardSetup(stripe: Stripe, sb: SupabaseClient, userId: string, sessionId: string) {
  const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["setup_intent.payment_method"] });
  if (session.client_reference_id !== userId || session.mode !== "setup") return { ok: false as const };
  const si = session.setup_intent as Stripe.SetupIntent | null;
  const pm = si?.payment_method as Stripe.PaymentMethod | null;
  if (!si || si.status !== "succeeded" || !pm || typeof pm === "string") return { ok: false as const };
  await sb.from("payment_method_refs").upsert(
    {
      user_id: userId,
      stripe_customer_id: String(session.customer),
      stripe_payment_method_id: pm.id,
      brand: pm.card?.brand ?? null,
      last4: pm.card?.last4 ?? null,
      exp_month: pm.card?.exp_month ?? null,
      exp_year: pm.card?.exp_year ?? null,
    },
    { onConflict: "stripe_payment_method_id" },
  );
  return { ok: true as const, brand: pm.card?.brand ?? null, last4: pm.card?.last4 ?? null };
}
