/**
 * Microsoft Clarity consent gate for the public marketing site.
 *
 * Clarity (project zrodac61fq) may only run on public marketing pages after
 * the visitor accepts analytics cookies. Logged-in, billing, authentication,
 * claims and private data-entry pages must never fire Clarity requests.
 *
 * This module is pure logic so tests can drive it without a browser:
 * the React pieces (ClarityTag, AnalyticsConsentBanner) wire it to window,
 * document and localStorage.
 */

export const CLARITY_PROJECT_ID = "zrodac61fq";
export const CONSENT_KEY = "ap_analytics_consent";
export const CONSENT_EVENT = "ap:analytics-consent";
export const COOKIE_SETTINGS_EVENT = "ap:cookie-settings";

export type AnalyticsConsent = "granted" | "denied" | null;

export interface ConsentStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function getAnalyticsConsent(storage: ConsentStorage): AnalyticsConsent {
  const v = storage.getItem(CONSENT_KEY);
  return v === "granted" || v === "denied" ? v : null;
}

export function setAnalyticsConsent(storage: ConsentStorage, value: "granted" | "denied"): void {
  storage.setItem(CONSENT_KEY, value);
}

/**
 * Paths where Clarity must never run, even with consent: authentication,
 * billing, claims, onboarding/data entry. Anything not public content.
 * The tag only mounts in the (marketing) layout; this list is the second
 * wall so an SPA navigation into a private route stops it immediately.
 */
const CLARITY_DENIED_PREFIXES = [
  "/login",
  "/signup",
  "/recover",
  "/oauth",
  "/auth",
  "/billing",
  "/intake",
  "/first-session",
  "/official",
  "/claims",
  "/claim",
  "/app",
  "/api",
  "/academy/dashboard",
  "/admin",
  "/settings",
];

export function isClarityAllowedPath(pathname: string): boolean {
  const path = (pathname.split(/[?#]/)[0] || "/").replace(/\/+$/, "") || "/";
  return !CLARITY_DENIED_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
}

/** The single decision every Clarity effect must go through.
 * A null pathname (Next.js has not resolved the route during hydration)
 * fails closed: unknown route means no Clarity. */
export function clarityAllowed(pathname: string | null, consent: AnalyticsConsent): boolean {
  return consent === "granted" && pathname !== null && isClarityAllowedPath(pathname);
}

// ------------------------------------------------------ runtime (injectable)

/** Minimal DOM surface the Clarity runtime needs, so tests can fake it. */
export interface ClarityDoc {
  getElementById(id: string): unknown | null;
  createElement(tag: string): { id: string; async: boolean; src: string };
  head: { appendChild(node: unknown): void };
  cookie: string;
}
export interface ClarityWin {
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
}

export const CLARITY_SCRIPT_ID = "ms-clarity";
export const CLARITY_COOKIES = ["_clck", "_clsk"];

export function injectClarity(win: ClarityWin, doc: ClarityDoc): boolean {
  if (doc.getElementById(CLARITY_SCRIPT_ID)) return false;
  win.clarity = win.clarity ?? ((...args: unknown[]) => {
    (win.clarity!.q = win.clarity!.q ?? []).push(args);
  });
  const s = doc.createElement("script");
  s.id = CLARITY_SCRIPT_ID;
  s.async = true;
  s.src = `https://www.clarity.ms/tag/${CLARITY_PROJECT_ID}`;
  doc.head.appendChild(s);
  return true;
}

export function stopClarity(win: ClarityWin, doc: ClarityDoc): void {
  try {
    win.clarity?.("stop");
  } catch {
    /* analytics must never break the product */
  }
  for (const name of CLARITY_COOKIES) {
    doc.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  }
}

/**
 * The one state transition ClarityTag performs on consent change or
 * navigation. Returns what happened so callers (and tests) can see it:
 * "started" | "resumed" | "stopped" | "idle" (no choice yet: nothing loads).
 */
export function applyClarityState(
  win: ClarityWin,
  doc: ClarityDoc,
  pathname: string | null,
  consent: AnalyticsConsent,
): "started" | "resumed" | "stopped" | "idle" {
  if (clarityAllowed(pathname, consent)) {
    const fresh = injectClarity(win, doc);
    try {
      win.clarity?.("start");
    } catch {
      /* ignore */
    }
    return fresh ? "started" : "resumed";
  }
  if (consent === null) return "idle";
  stopClarity(win, doc);
  return "stopped";
}
