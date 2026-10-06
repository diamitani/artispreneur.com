"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * TrackBeacon — first-party, cookieless pageview beacon for Artispreneur.
 * Fires on mount + every client-side navigation. Never throws, never blocks.
 * Data lands in Supabase `visitors.meta.daily` via /api/track and powers the
 * twice-daily CEO analytics digest + Google Sheet.
 */

function getIds(): { vid: string | null; sid: string | null } {
  try {
    let vid = window.localStorage.getItem("ap_vid");
    if (!vid) {
      vid = crypto.randomUUID();
      window.localStorage.setItem("ap_vid", vid);
    }
    let sid = window.sessionStorage.getItem("ap_sid");
    if (!sid) {
      sid = crypto.randomUUID();
      window.sessionStorage.setItem("ap_sid", sid);
    }
    return { vid, sid };
  } catch {
    return { vid: null, sid: null };
  }
}

function isBot(): boolean {
  if (typeof navigator === "undefined") return true;
  const w = window as unknown as { webdriver?: boolean };
  if (w.webdriver) return true;
  const ua = navigator.userAgent || "";
  return /bot|crawl|spider|slurp|mediapartners|baidu|yandex|sogou|exabot|facebot|ia_archiver|headless|lighthouse|vercel/i.test(ua);
}

export default function TrackBeacon() {
  const pathname = usePathname();

  useEffect(() => {
    if (isBot()) return;
    const { vid, sid } = getIds();
    if (!vid || !sid) return;
    const payload = JSON.stringify({
      vid,
      sid,
      path: pathname || "/",
      ref: typeof document !== "undefined" ? document.referrer || null : null,
    });
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/track", new Blob([payload], { type: "application/json" }));
      } else {
        fetch("/api/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      /* analytics must never break the page */
    }
  }, [pathname]);

  return null;
}
