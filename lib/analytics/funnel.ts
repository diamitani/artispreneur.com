"use client";

/**
 * Funnel measurement over the analytics that are actually live in
 * production: GA4 (gtag, loaded in the root layout) is the verified sink.
 * Vercel Analytics custom events are fired too but are only RECORDED on
 * Vercel Pro/Enterprise plans (vercel.com/docs/analytics/custom-events,
 * verified 2026-10-23); on Hobby the call no-ops harmlessly. PostHog stays
 * dark until a key exists. Analytics must never break the product.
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
