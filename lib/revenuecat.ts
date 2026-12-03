/**
 * RevenueCat Web SDK Client Wrapper for Artispreneur
 *
 * Entitlement: 'artispreneur_pro'
 * Products:
 *   - 'monthly' (Monthly subscription)
 *   - 'yearly' (Annual subscription)
 *   - 'lifetime' (Lifetime one-time purchase)
 *
 * Fail-closed: Missing session, errors, or offline states treat Pro as false.
 */
import { Purchases, CustomerInfo, Offerings, Package } from "@revenuecat/purchases-js";

export const PRO_ENTITLEMENT_ID = "artispreneur_pro";
// No fallback key: a hard-coded test-store key in production would take real
// purchases into the sandbox. Unset means RevenueCat is not configured.
export const REVENUECAT_PUBLIC_KEY = process.env.NEXT_PUBLIC_REVENUECAT_PUBLIC_KEY ?? "";

let isInitializing = false;

/**
 * Initialize RevenueCat SDK instance.
 * Safe to call in browser context only. Idempotent across Next.js re-renders.
 */
export async function initializeRevenueCat(appUserId?: string): Promise<Purchases> {
  if (typeof window === "undefined") {
    throw new Error("RevenueCat Web SDK must only be initialized in browser context.");
  }

  if (Purchases.isConfigured()) {
    const instance = Purchases.getSharedInstance();
    if (appUserId && instance.getAppUserId() !== appUserId) {
      await instance.changeUser(appUserId);
    }
    return instance;
  }

  if (isInitializing) {
    while (!Purchases.isConfigured()) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    return Purchases.getSharedInstance();
  }

  if (!REVENUECAT_PUBLIC_KEY) {
    throw new Error("RevenueCat is not configured (NEXT_PUBLIC_REVENUECAT_PUBLIC_KEY is unset).");
  }

  isInitializing = true;
  try {
    const finalUserId = appUserId || Purchases.generateRevenueCatAnonymousAppUserId();
    const purchases = Purchases.configure({
      apiKey: REVENUECAT_PUBLIC_KEY,
      appUserId: finalUserId,
    });
    return purchases;
  } finally {
    isInitializing = false;
  }
}

/**
 * Safely get the active Purchases singleton instance if configured.
 */
export function getPurchasesInstance(): Purchases | null {
  if (typeof window !== "undefined" && Purchases.isConfigured()) {
    return Purchases.getSharedInstance();
  }
  return null;
}

/**
 * Helper to check if a CustomerInfo object has an active 'artispreneur_pro' entitlement.
 */
export function checkProEntitlement(customerInfo: CustomerInfo | null | undefined): boolean {
  if (!customerInfo || !customerInfo.entitlements) return false;
  const entitlement = customerInfo.entitlements.active[PRO_ENTITLEMENT_ID];
  return Boolean(entitlement && entitlement.isActive);
}
