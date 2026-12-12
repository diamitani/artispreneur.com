"use client";

/**
 * Analytics consent for the public marketing site. Shows once until the
 * visitor chooses Accept or Decline; the choice persists and can be changed
 * from the footer's "Cookie settings" link. Clarity (and any future
 * consent-gated analytics) keys off this choice.
 */
import { useEffect, useState } from "react";
import {
  CONSENT_EVENT,
  COOKIE_SETTINGS_EVENT,
  getAnalyticsConsent,
  setAnalyticsConsent,
  type AnalyticsConsent,
} from "@/lib/analytics/clarity-consent";

export default function AnalyticsConsentBanner() {
  const [consent, setConsent] = useState<AnalyticsConsent>("denied");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setConsent(getAnalyticsConsent(window.localStorage));
    setLoaded(true);
    const reopen = () => setConsent(null);
    window.addEventListener(COOKIE_SETTINGS_EVENT, reopen);
    return () => window.removeEventListener(COOKIE_SETTINGS_EVENT, reopen);
  }, []);

  const choose = (value: "granted" | "denied") => {
    setAnalyticsConsent(window.localStorage, value);
    setConsent(value);
    window.dispatchEvent(new CustomEvent<AnalyticsConsent>(CONSENT_EVENT, { detail: value }));
  };

  if (!loaded || consent !== null) return null;

  return (
    <div
      role="region"
      aria-label="Analytics cookies"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-bg/95 backdrop-blur"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="text-sm text-ink-soft">
          We use privacy-respecting analytics to see which pages help artists most. Accept to turn them on;
          declining keeps them off. You can change this any time from Cookie settings in the footer.
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => choose("denied")}
            className="rounded-full border border-line px-4 py-2 text-sm font-medium text-ink hover:bg-muted"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => choose("granted")}
            className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-deep"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
