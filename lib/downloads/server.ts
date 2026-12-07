/** Download ownership and fulfillment (server-only). Table: download_purchases (migration 029). */
import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import { getTier } from "@/lib/entitlements";
import { tierAtLeast } from "@/lib/tiers";
import { sendDownloadReadyEmail } from "@/lib/email/service";
import { purchaseCovers, type DownloadItem } from "./catalog";

/** True for All-Access (and above): every download is included while subscribed. */
export async function isMember(userId: string): Promise<boolean> {
  return tierAtLeast(await getTier(createServiceClient(), userId), "all_access");
}

export async function ownedSkus(userId: string): Promise<string[]> {
  const { data, error } = await createServiceClient()
    .from("download_purchases").select("sku").eq("user_id", userId).limit(500);
  if (error) throw new Error("downloads_unavailable");
  return (data ?? []).map((r) => r.sku as string);
}

/** Bought it, bought the library, or has All-Access (every skill and agent download is included while subscribed). */
export async function canDownload(userId: string, item: DownloadItem): Promise<boolean> {
  if (purchaseCovers(await ownedSkus(userId), item.sku)) return true;
  return isMember(userId);
}

/**
 * Record a paid download and email the buyer once. Idempotent per checkout
 * session. Throws on a database failure so the webhook asks Stripe to retry.
 */
export async function fulfillDownload(input: {
  userId: string; item: DownloadItem; sessionId: string; amountCents: number; email: string | null;
}): Promise<void> {
  const sb = createServiceClient();
  const { error } = await sb.from("download_purchases").upsert({
    user_id: input.userId, sku: input.item.sku, stripe_session_id: input.sessionId, amount_cents: input.amountCents,
  }, { onConflict: "stripe_session_id", ignoreDuplicates: true });
  if (error) throw new Error("download_fulfillment_failed");
  if (!input.email) return;
  // Claim the email send so a Stripe retry doesn't send it twice.
  const { data: claimed } = await sb.from("download_purchases")
    .update({ email_sent_at: new Date().toISOString() })
    .eq("stripe_session_id", input.sessionId).is("email_sent_at", null).select("id");
  if (!claimed?.length) return;
  const sent = await sendDownloadReadyEmail(input.email, input.item.name, input.item.sku);
  if (!sent.success) {
    await sb.from("download_purchases").update({ email_sent_at: null }).eq("stripe_session_id", input.sessionId);
  }
}
