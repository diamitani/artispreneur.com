"use client";

/**
 * Funnel measurement over the analytics that are actually live in
 * production: GA4 (gtag, loaded in the root layout) and Vercel Analytics
 * custom events. PostHog stays dark until a key exists; these calls are
 * no-ops when the scripts are absent, so events never break the product.
 */
export function trackFunnel(event: string, properties?: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  try {
    const w = window as unknown as {
      gtag?: (command: string, eventName: string, params?: Record<string, unknown>) => void;
      va?: (command: string, payload: { name: string; data?: Record<string, unknown> }) => void;
    };
    w.gtag?.("event", event, properties ?? {});
    w.va?.("event", { name: event, data: properties ?? {} });
  } catch {
    /* analytics must never break the product */
  }
}
