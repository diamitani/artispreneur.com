"use client";

/**
 * PostHog analytics provider — wraps the app for client-side event tracking.
 *
 * Active only when NEXT_PUBLIC_POSTHOG_KEY is set. Zero overhead otherwise.
 * Tracks: page views (auto), signup funnel, activation events, feature usage.
 *
 * Privacy: respects Do Not Track, masks IPs in PostHog project settings.
 * PII: only user ID and email are identified — never SSN, payment details, etc.
 */
import posthog from "posthog-js";
import { PostHogProvider as PHProvider } from "posthog-js/react";
import { useEffect, type ReactNode } from "react";

const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY || "";
const POSTHOG_HOST =
  process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";

export function PostHogProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (!POSTHOG_KEY) return;
    posthog.init(POSTHOG_KEY, {
      api_host: POSTHOG_HOST,
      // Auto-capture page views, clicks, and form submissions
      autocapture: true,
      // Capture page views on route change (Next.js SPA navigation)
      capture_pageview: true,
      capture_pageleave: true,
      // Session replay — off by default, enable in PostHog dashboard
      disable_session_recording: true,
      // Privacy
      respect_dnt: true,
      // Performance: batch events
      request_batching: true,
    });
  }, []);

  if (!POSTHOG_KEY) return <>{children}</>;

  return <PHProvider client={posthog}>{children}</PHProvider>;
}

/**
 * Identify the current user after login/signup.
 * Call from auth callback or after session verification.
 */
export function identifyUser(userId: string, email?: string) {
  if (!POSTHOG_KEY || typeof window === "undefined") return;
  posthog.identify(userId, {
    email: email ?? undefined,
  });
}

/**
 * Reset identity on logout.
 */
export function resetUser() {
  if (!POSTHOG_KEY || typeof window === "undefined") return;
  posthog.reset();
}

/**
 * Track a custom event with properties.
 *
 * Convention: snake_case event names, e.g.:
 *   trackEvent("signup_completed", { method: "google" })
 *   trackEvent("skill_executed", { slug: "get-ein", desk_id: "..." })
 *   trackEvent("checkout_started", { plan: "all_access" })
 */
export function trackEvent(
  event: string,
  properties?: Record<string, unknown>,
) {
  if (!POSTHOG_KEY || typeof window === "undefined") return;
  posthog.capture(event, properties);
}
