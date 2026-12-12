"use client";

/**
 * Loads Microsoft Clarity (project zrodac61fq) on public marketing pages,
 * only after the visitor accepts analytics cookies. All decisions live in
 * lib/analytics/clarity-consent (unit-tested): no injection before consent,
 * decline never loads, revoke stops and clears, excluded routes never fire.
 */
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  CONSENT_EVENT,
  type ClarityDoc,
  type ClarityWin,
  applyClarityState,
  getAnalyticsConsent,
  type AnalyticsConsent,
} from "@/lib/analytics/clarity-consent";

export default function ClarityTag() {
  const pathname = usePathname() ?? "/";

  useEffect(() => {
    const apply = (consent: AnalyticsConsent) =>
      applyClarityState(
        window as unknown as ClarityWin,
        document as unknown as ClarityDoc,
        pathname,
        consent,
      );

    apply(getAnalyticsConsent(window.localStorage));
    const onChange = (e: Event) => apply((e as CustomEvent<AnalyticsConsent>).detail ?? null);
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_EVENT, onChange);
  }, [pathname]);

  return null;
}
