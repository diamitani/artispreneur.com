/**
 * Storage add-on entitlements, written by the Stripe webhook. Server-only.
 *
 * Checkout (app/api/storage/checkout) creates a subscription-mode session with
 * metadata { kind: "storage_addon", addon_id, user_id } on both the session
 * and the subscription, so every later subscription event can be matched
 * without a checkout session (portal cancel, failed renewal, resume).
 * Idempotent per subscription id: Stripe retries simply re-upsert the row.
 */
import type Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getStorageAddon } from "./plans";

export const STORAGE_ADDON_KIND = "storage_addon";
const USER_ID = /^[0-9a-f-]{36}$/i;

function idOf(value: string | { id: string } | null | undefined): string | null {
  if (typeof value === "string") return value;
  return value && typeof value === "object" ? value.id ?? null : null;
}

function periodEnd(sub: Stripe.Subscription): string | null {
  const raw = (sub as unknown as { current_period_end?: number }).current_period_end
    ?? (sub.items?.data?.[0] as unknown as { current_period_end?: number } | undefined)?.current_period_end;
  return typeof raw === "number" && raw > 0 ? new Date(raw * 1000).toISOString() : null;
}

export function isStorageAddonMetadata(meta: Stripe.Metadata | null | undefined): boolean {
  return meta?.kind === STORAGE_ADDON_KIND;
}

export type AddonResult = { ok: true; skipped?: string } | { ok: false; error: string };

/** checkout.session.completed for a storage add-on: grant it once paid. */
export async function grantStorageAddonFromCheckout(sb: SupabaseClient, session: Stripe.Checkout.Session): Promise<AddonResult> {
  const addon = getStorageAddon(session.metadata?.addon_id);
  const userId = session.metadata?.user_id;
  const subscriptionId = idOf(session.subscription);
  if (!addon || !userId || !USER_ID.test(userId) || session.mode !== "subscription" || !subscriptionId) {
    return { ok: true, skipped: "bad_metadata" };
  }
  // A subscription checkout can complete unpaid (first charge failed). The
  // add-on is then granted by customer.subscription.updated → active.
  if (session.payment_status === "unpaid") return { ok: true, skipped: "unpaid" };
  const { error } = await sb.from("storage_addons").upsert(
    {
      user_id: userId,
      addon_id: addon.id,
      bytes: addon.bytes,
      stripe_subscription_id: subscriptionId,
      stripe_checkout_session_id: session.id,
      stripe_customer_id: idOf(session.customer),
      status: "active",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "stripe_subscription_id" },
  );
  return error ? { ok: false, error: error.message } : { ok: true };
}

/**
 * customer.subscription.* for a storage add-on: keep its status in step with
 * Stripe. The webhook passes a freshly retrieved subscription, so an event
 * that arrives out of order can't resurrect a canceled add-on.
 */
export async function syncStorageAddonSubscription(sb: SupabaseClient, sub: Stripe.Subscription, deleted = false): Promise<AddonResult> {
  const addon = getStorageAddon(sub.metadata?.addon_id);
  const userId = sub.metadata?.user_id;
  if (!addon || !userId || !USER_ID.test(userId)) return { ok: true, skipped: "bad_metadata" };
  const status = deleted ? "canceled" : sub.status;
  // An incomplete subscription (checkout not paid yet) never grants storage;
  // checkout.session.completed (paid) or a later update to active does.
  if (!deleted && status === "incomplete") return { ok: true, skipped: "incomplete" };
  const { error } = await sb.from("storage_addons").upsert(
    {
      user_id: userId,
      addon_id: addon.id,
      bytes: addon.bytes,
      stripe_subscription_id: sub.id,
      stripe_customer_id: idOf(sub.customer as string | { id: string } | null),
      status,
      current_period_end: periodEnd(sub),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "stripe_subscription_id" },
  );
  return error ? { ok: false, error: error.message } : { ok: true };
}

export interface StorageAddonRow {
  addon_id: string;
  bytes: number;
  status: string;
  current_period_end: string | null;
}

/** The artist's add-ons for the Files page (any status). Missing table = none. */
export async function listStorageAddons(sb: SupabaseClient, userId: string): Promise<StorageAddonRow[]> {
  try {
    const { data, error } = await sb
      .from("storage_addons")
      .select("addon_id, bytes, status, current_period_end")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error || !data) return [];
    return data as StorageAddonRow[];
  } catch {
    return [];
  }
}
