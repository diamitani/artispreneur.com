import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_PREVIEW_QUOTA, getProduct, isFreeSkillProduct } from "@/lib/products";
import { asTier, tierAtLeast } from "@/lib/tiers";
import { authorizeServiceRun } from "@/lib/entitlements";
import { getSkills } from "./catalog";
import { skillAccessFor } from "./access-rules";

/**
 * How a user can use each skill:
 *   subscription — All-Access / Pro / Label: every skill, unlimited
 *   owned        — bought this skill (one-time purchase)
 *   preview      — free preview left (consumed when a deliverable is saved)
 *   locked       — needs a purchase or subscription
 */
export type { SkillAccess } from "./access-rules";
import type { SkillAccess } from "./access-rules";

/** Every skill's access for one user, in three queries. Fails closed. */
export async function getSkillAccessMap(sb: SupabaseClient, userId: string): Promise<Record<string, SkillAccess>> {
  const [profileRes, purchasesRes, previewsRes] = await Promise.all([
    sb.from("profiles").select("tier").eq("user_id", userId).maybeSingle(),
    sb.from("purchases").select("product_slug").eq("user_id", userId).eq("status", "completed"),
    sb.from("service_previews").select("product_slug, used_count").eq("user_id", userId),
  ]);
  const subscribed = tierAtLeast(asTier((profileRes.data as { tier?: unknown } | null)?.tier), "all_access");
  const owned = new Set((purchasesRes.data ?? []).map((r) => r.product_slug as string));
  const used = new Map((previewsRes.data ?? []).map((r) => [r.product_slug as string, Number(r.used_count) || 0]));
  const previewsOk = !previewsRes.error;

  const map: Record<string, SkillAccess> = {};
  for (const s of getSkills()) {
    map[s.slug] = skillAccessFor({
      product: getProduct(s.slug),
      isFree: isFreeSkillProduct,
      subscribed,
      owned: owned.has(s.slug),
      previewsLeft: DEFAULT_PREVIEW_QUOTA - (used.get(s.slug) ?? 0),
      previewsKnown: previewsOk,
    });
  }
  return map;
}

/** EPK Builder is free for signed-in members (Patrick, 2026-12-07). */
export const EPK_BUILDER_SLUG = "create-an-epk";

export function canUse(access: SkillAccess | undefined): boolean {
  return access === "subscription" || access === "owned" || access === "preview";
}

/**
 * Gate for saving a deliverable produced under a skill. Previews are consumed
 * here (the moment the artist gets the finished thing), not when the playbook
 * is read, so a multi-turn conversation doesn't burn the preview early.
 */
export async function chargeSkillDeliverable(
  sb: SupabaseClient,
  userId: string,
  slug: string,
  access: Record<string, SkillAccess>,
): Promise<{ ok: true; usedPreview: boolean } | { ok: false; needsUpdate?: boolean }> {
  const a = access[slug];
  if (a === "subscription") return { ok: true, usedPreview: false };
  if (a === "owned") {
    return { ok: true, usedPreview: false };
  }
  if (a !== "preview") return { ok: false };
  const auth = await authorizeServiceRun(sb, userId, slug);
  if (!auth.allowed) return { ok: false };
  access[slug] = "locked"; // the one preview is now spent
  return { ok: true, usedPreview: auth.reason === "preview" };
}
