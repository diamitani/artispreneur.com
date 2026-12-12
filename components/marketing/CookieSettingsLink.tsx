"use client";

/** Footer "Cookie settings" action: re-opens the analytics consent banner. */
import { COOKIE_SETTINGS_EVENT } from "@/lib/analytics/clarity-consent";

export default function CookieSettingsLink() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT))}
      className="text-sm text-ink-soft transition-colors hover:text-brand"
    >
      Cookie settings
    </button>
  );
}
