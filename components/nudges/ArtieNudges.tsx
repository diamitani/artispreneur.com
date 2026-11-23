"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { INTAKE_WIZARD_STORAGE_KEY, allIntakeAskedAnswered } from "@/lib/intake";

/**
 * Artie tips: lightweight proactive help based on what the visitor is
 * actually doing - time on page and page views this session. The point is
 * to explain the product at the moment it confuses people, not to fake a
 * conversation: every card is labeled "Artie tip" and is dismissible.
 *
 * Rules (all client-side, no tracking leaves the browser):
 *  - At most 2 tips per session, at most 1 per page, dismissed stays dismissed.
 *  - A tip shows after DWELL_MS on its page, or immediately on the Nth page
 *    view of a session when the visitor looks lost (browsing without acting).
 * Analytics hook: cards carry data-artie-tip="<id>" so product analytics
 * (PostHog/GA4) can count shows/dismissals/CTA clicks without new endpoints.
 */

interface Tip {
  id: string;
  /** Path prefix this tip applies to. */
  match: string;
  title: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  /** Session page-view count that also triggers it (0 = dwell only). */
  pageViewTrigger: number;
}

// Tunable without a deploy; the 2000ms floor only exists for dev previews.
const DWELL_MS = Math.max(2_000, Number(process.env.NEXT_PUBLIC_ARTIE_TIP_DWELL_MS ?? 35_000) || 35_000);
const SESSION_KEY = "artie_tips_v1";

const TIPS: Tip[] = [
  {
    id: "intake-dwell",
    match: "/intake",
    title: "No wrong answers here",
    body: "A few quick questions build your first career plan. Short answers work - you can refine everything later.",
    ctaLabel: "Start the questions",
    ctaHref: "/intake",
    pageViewTrigger: 0,
  },
  {
    id: "lost-browsing",
    match: "/",
    title: "Want the 3-minute version?",
    body: "Answer a few quick questions and get a free step-by-step plan for your music career. No card needed.",
    ctaLabel: "Get my free plan",
    ctaHref: "/intake",
    pageViewTrigger: 4,
  },
  {
    id: "pricing-dwell",
    match: "/pricing",
    title: "Free really means free",
    body: "The free plan includes daily Ask Artie messages, the directory, and your career plan. You can also run the agent on your own free AI key from Settings.",
    ctaLabel: "Create free profile",
    ctaHref: "/signup",
    pageViewTrigger: 0,
  },
  {
    id: "home-first-visit",
    match: "/app/home",
    title: "Start with one small win",
    body: "Your roadmap's top item is the fastest first win. Ask Artie to do it with you - that's what the agent is for.",
    ctaLabel: "Open Ask Artie",
    ctaHref: "/app",
    pageViewTrigger: 0,
  },
  {
    id: "chat-idle",
    match: "/app",
    title: "Not sure what to ask?",
    body: "Try: \"Make my press kit\" or \"What should I do this week?\" Free plans include a daily message allowance, and your own AI key removes the pool wait.",
    ctaLabel: "See message allowance",
    ctaHref: "/app/settings",
    pageViewTrigger: 0,
  },
];

interface SessionState {
  pageViews: number;
  shown: string[];
  dismissed: string[];
}

function loadState(): SessionState {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw) as SessionState;
  } catch { /* private mode etc. */ }
  return { pageViews: 0, shown: [], dismissed: [] };
}

function saveState(state: SessionState) {
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(state)); } catch { /* ignore */ }
}

function tipFor(pathname: string, state: SessionState): Tip | null {
  if (state.shown.length >= 2) return null;
  // Most specific match wins; /app/home before /app, and skip /app for home.
  const candidates = TIPS
    .filter((t) => pathname === t.match || (t.match !== "/" && pathname.startsWith(t.match + "/")) || (t.match === "/" && !pathname.startsWith("/app") && !pathname.startsWith("/intake") && !pathname.startsWith("/pricing")))
    // The chat hint belongs to Ask Artie, never a catalog editor or team workspace.
    .filter((t) => t.id !== "chat-idle" || pathname === "/app")
    .filter((t) => !state.shown.includes(t.id) && !state.dismissed.includes(t.id));
  if (candidates.length === 0) return null;
  const exact = candidates.find((t) => t.match !== "/");
  const lost = state.pageViews >= 4 ? candidates.find((t) => t.id === "lost-browsing") : null;
  return lost ?? exact ?? null;
}

// Auth pages (/signup, /login) are conversion surfaces, not browsing: never
// show unsolicited acquisition tips there. Any overlay covers either the form
// CTA or the heading on mobile, so suppression is the honest fix.
const AUTH_PATH_PREFIXES = ["/signup", "/login"];

/**
 * True when this browser has a completed intake saved. Tips whose CTA sends
 * the visitor back into the intake ("Start the questions", "Get my free
 * plan") are backwards once the roadmap exists, so they are suppressed from
 * that point on. Checked again when a dwell timer fires: a visitor who
 * finishes the questions while a tip is pending must never see it.
 * Anonymous-flow check only; a signed-in artist on a second device restores
 * from the account and is out of scope for this session-only layer.
 */
function intakeComplete(): boolean {
  try {
    const raw = window.localStorage.getItem(INTAKE_WIZARD_STORAGE_KEY);
    if (!raw) return false;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && allIntakeAskedAnswered(parsed as string[]);
  } catch {
    return false;
  }
}

/** Tips that route into the intake; pointless or backwards once it is done. */
function isIntakeStartTip(tip: Tip): boolean {
  return tip.ctaHref === "/intake";
}

export function ArtieNudges() {
  const pathname = usePathname() ?? "/";
  const [tip, setTip] = useState<Tip | null>(null);
  const isAuthPage = AUTH_PATH_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));

  useEffect(() => {
    if (isAuthPage) { setTip(null); return; }
    const state = loadState();
    state.pageViews += 1;
    saveState(state);

    const candidate = tipFor(pathname, state);
    if (!candidate) { setTip(null); return; }
    if (isIntakeStartTip(candidate) && intakeComplete()) { setTip(null); return; }

    const show = () => {
      if (document.querySelector('[role="dialog"]') || document.activeElement?.matches("input, textarea, select, [contenteditable=true]")) return;
      const fresh = loadState();
      if (fresh.shown.length >= 2 || fresh.shown.includes(candidate.id) || fresh.dismissed.includes(candidate.id)) return;
      if (isIntakeStartTip(candidate) && intakeComplete()) return;
      fresh.shown.push(candidate.id);
      saveState(fresh);
      setTip(candidate);
    };

    if (candidate.pageViewTrigger > 0 && state.pageViews >= candidate.pageViewTrigger) {
      show();
      return;
    }
    const timer = setTimeout(show, DWELL_MS);
    return () => clearTimeout(timer);
  }, [pathname, isAuthPage]);

  if (!tip || isAuthPage) return null;
  return (
    <aside
      data-artie-tip={tip.id}
      className="fixed bottom-4 right-4 z-40 w-80 max-w-[calc(100vw-2rem)] rounded-ap border border-line bg-elevated p-4 shadow-ap max-sm:bottom-auto max-sm:left-4 max-sm:right-4 max-sm:top-16 max-sm:w-auto"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Artie tip</p>
        <button
          type="button"
          aria-label="Dismiss tip"
          className="text-ink-soft"
          onClick={() => {
            const state = loadState();
            state.dismissed.push(tip.id);
            saveState(state);
            setTip(null);
          }}
        >
          ×
        </button>
      </div>
      <p className="mt-1 font-display text-base">{tip.title}</p>
      <p className="mt-1 text-sm text-ink-soft">{tip.body}</p>
      <a className="mt-3 inline-block rounded border border-brand px-3 py-1.5 text-sm font-semibold text-brand" href={tip.ctaHref}>
        {tip.ctaLabel}
      </a>
    </aside>
  );
}
