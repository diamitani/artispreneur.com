/**
 * Account storage plans: how much an artist can keep in Artispreneur, and how
 * buying more raises it. Pure config and math only (no I/O), so the routes,
 * the webhook, the UI and the tests share one set of numbers.
 *
 * One account-wide quota covers everything the artist stores with us:
 *   - Catalogue masters and track assets (catalog_tracks, catalog_assets)
 *   - Files uploaded in chat or on the Files page (chat_attachments)
 *   - Files the agents made: PDFs, EPK PDFs, DOCX, XLSX, PPTX (agent_files)
 *
 * Limit = the plan's included storage (or a larger admin override on
 * profiles.storage_limit_bytes) + every active storage add-on.
 *
 * Add-on prices below are PLACEHOLDERS proposed for Patrick's approval. No
 * Stripe product or price exists for them until `npm run stripe:sync -- --apply`
 * creates them, and checkout refuses (503, no Stripe charge) until a synced
 * price with the lookup key exists AND ARTISPRENEUR_STORAGE_ADDONS_ENABLED=true.
 */
import type { Tier } from "@/lib/tiers";

export const KB = 1024;
export const MB = 1024 * KB;
export const GB = 1024 * MB;

/** Storage included with each plan. Free stays at the long-standing 5 GB. */
export const STORAGE_TIER_LIMITS: Record<Tier, number> = {
  free: 5 * GB,
  all_access: 50 * GB,
  // 4x All-Access, matching Pro's 20x vs 5x token capacity; below Label so the
  // tier order free < all_access < pro < label holds (see lib/catana/storage.ts).
  pro: 200 * GB,
  label: 250 * GB,
};

export interface StorageAddon {
  id: "storage-100gb" | "storage-500gb" | "storage-1tb";
  name: string;
  bytes: number;
  /** PLACEHOLDER monthly price in cents. Patrick approves before stripe:sync --apply. */
  priceCents: number;
  /** Stripe price lookup key (recurring monthly). scripts/stripe/sync-products.ts creates it. */
  lookupKey: string;
}

export const STORAGE_ADDONS: readonly StorageAddon[] = [
  { id: "storage-100gb", name: "+100 GB storage", bytes: 100 * GB, priceCents: 499, lookupKey: "storage_100gb_monthly" },
  { id: "storage-500gb", name: "+500 GB storage", bytes: 500 * GB, priceCents: 1499, lookupKey: "storage_500gb_monthly" },
  { id: "storage-1tb", name: "+1 TB storage", bytes: 1024 * GB, priceCents: 2499, lookupKey: "storage_1tb_monthly" },
];

export function getStorageAddon(id: unknown): StorageAddon | undefined {
  return STORAGE_ADDONS.find((a) => a.id === id);
}

/** Add-on sales stay off until Patrick flips this (after the Stripe prices exist). */
export function storageAddonsEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.ARTISPRENEUR_STORAGE_ADDONS_ENABLED === "true";
}

/** Stripe subscription statuses that keep an add-on's bytes. */
export function addonStatusIsActive(status: string | null | undefined): boolean {
  return status === "active" || status === "trialing" || status === "past_due";
}

/**
 * The account's storage limit. `overrideBytes` (profiles.storage_limit_bytes)
 * only counts when it is larger than the plan's allowance: the column defaults
 * to 5 GB for every profile, so treating it as the limit would cap paid plans
 * at the free amount.
 */
export function accountStorageLimit(args: { tier: Tier; overrideBytes?: number | null; addonBytes?: number }): number {
  const base = STORAGE_TIER_LIMITS[args.tier] ?? STORAGE_TIER_LIMITS.free;
  const override = Number(args.overrideBytes);
  const included = Number.isFinite(override) && override > base ? override : base;
  const addons = Math.max(0, Number(args.addonBytes) || 0);
  return included + addons;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 MB";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  const num = parseFloat((bytes / Math.pow(k, i)).toFixed(2));
  return `${num} ${sizes[i]}`;
}

export interface StorageFit {
  ok: boolean;
  /** Artist-facing message when it doesn't fit. */
  message?: string;
}

/** Would `incomingBytes` fit? The message names the numbers and the way out. */
export function checkStorageFits(quota: { usedBytes: number; limitBytes: number }, incomingBytes: number, fileName?: string): StorageFit {
  const after = quota.usedBytes + Math.max(0, incomingBytes);
  if (after <= quota.limitBytes) return { ok: true };
  const remaining = Math.max(0, quota.limitBytes - quota.usedBytes);
  const what = fileName ? `${fileName} (${formatBytes(incomingBytes)})` : `This file (${formatBytes(incomingBytes)})`;
  return {
    ok: false,
    message: `${what} won't fit: you're using ${formatBytes(quota.usedBytes)} of your ${formatBytes(quota.limitBytes)} storage, ${formatBytes(remaining)} left. Delete files you no longer need on the Files page, or add more storage there.`,
  };
}

/** Where the "add storage" links point. */
export const STORAGE_UPGRADE_URL = "/app/files#storage";
