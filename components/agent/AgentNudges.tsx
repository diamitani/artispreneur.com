"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "@phosphor-icons/react";
import { pickNudge, type Nudge, type NudgeSignals } from "@/lib/nudges";

/**
 * Proactive agent surface: one dismissible card, bottom-left, driven by the
 * zero-cost rules in lib/nudges.ts. Emits pageview + nudge events to
 * /api/events (migration 032) so the Resend campaigns can learn from them.
 * Shows at most one nudge at a time, each rule at most once per day.
 */

const SEEN_KEY = "ap-nudges-seen";
const ANON_KEY = "ap-anon-id";
const PV_KEY = "ap-session-pageviews";
const REPEAT_KEY = "ap-session-repeat";

function anonId(): string {
  try {
    let id = localStorage.getItem(ANON_KEY);
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(ANON_KEY, id);
    }
    return id;
  } catch {
    return "unknown";
  }
}

function seenToday(): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as { day: string; ids: string[] };
    if (parsed.day !== new Date().toISOString().slice(0, 10)) return new Set();
    return new Set(parsed.ids);
  } catch {
    return new Set();
  }
}

function markSeen(id: string) {
  try {
    const ids = seenToday();
    ids.add(id);
    localStorage.setItem(SEEN_KEY, JSON.stringify({ day: new Date().toISOString().slice(0, 10), ids: Array.from(ids) }));
  } catch {
    /* private mode: nudges just re-evaluate next visit */
  }
}

function emit(type: string, meta: Record<string, string | number | boolean> = {}) {
  try {
    void fetch("/api/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type, page: window.location.pathname, anonId: anonId(), meta }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* analytics never breaks the page */
  }
}

// Auth and account-creation pages (/signup, /login, /intake) are conversion
// surfaces, not browsing: never show unsolicited acquisition nudges there. The
// card would sit on top of the form on small screens, so suppression is the
// honest fix. /intake hosts the wizard whose final step is account creation.
const AUTH_PATH_PREFIXES = ["/signup", "/login", "/intake"];

/** True once this browser has seen the personalized quiz plan. */
function quizPlanSeen(): boolean {
  try { return window.localStorage.getItem("ap-quiz-plan-seen") === "1"; } catch { return false; }
}

export function AgentNudges() {
  const pathname = usePathname() ?? "/";
  const isAuthPage = AUTH_PATH_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));
  const [nudge, setNudge] = useState<Nudge | null>(null);
  const shownRef = useRef<string | null>(null);
  const startedAt = useRef(Date.now());
  const signalsRef = useRef<NudgeSignals>({
    secondsOnPage: 0,
    sessionPageviews: 0,
    scrollDepthPct: 0,
    path: pathname,
    repeatViews: 0,
    signedIn: false,
    freeUsed: null,
    freeLimit: null,
  });

  // Pageview + session counters, once per path change.
  useEffect(() => {
    startedAt.current = Date.now();
    signalsRef.current.path = pathname;
    signalsRef.current.secondsOnPage = 0;
    signalsRef.current.scrollDepthPct = 0;
    try {
      const pv = Number(sessionStorage.getItem(PV_KEY) ?? 0) + 1;
      sessionStorage.setItem(PV_KEY, String(pv));
      signalsRef.current.sessionPageviews = pv;
      const rep = JSON.parse(sessionStorage.getItem(REPEAT_KEY) ?? "{}") as Record<string, number>;
      rep[pathname] = (rep[pathname] ?? 0) + 1;
      sessionStorage.setItem(REPEAT_KEY, JSON.stringify(rep));
      signalsRef.current.repeatViews = rep[pathname];
    } catch {
      signalsRef.current.sessionPageviews = 1;
    }
    emit("pageview", { path: pathname });
    // Usage powers the message-count rules; probe=1 answers signedIn:false
    // (not a 401) for signed-out visitors.
    void fetch("/api/chat/usage?probe=1", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) return;
        const u = (await r.json()) as { signedIn?: boolean; limited?: boolean; used?: number; limit?: number };
        if (u.signedIn === false) return;
        signalsRef.current.signedIn = true;
        if (u.limited) {
          signalsRef.current.freeUsed = u.used ?? 0;
          signalsRef.current.freeLimit = u.limit ?? null;
        }
      })
      .catch(() => {});
  }, [pathname]);

  // Timers + scroll depth feed the rules every 5 seconds.
  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      if (max > 0) signalsRef.current.scrollDepthPct = Math.round((el.scrollTop / max) * 100);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    const t = setInterval(() => {
      signalsRef.current.secondsOnPage = Math.round((Date.now() - startedAt.current) / 1000);
      if (shownRef.current) return;
      if (isAuthPage) return;
      const next = pickNudge(signalsRef.current, seenToday());
      // Quiz-start CTAs are backwards once the visitor has their plan.
      if (next && next.ctaHref === "/quiz" && quizPlanSeen()) return;
      if (next) {
        shownRef.current = next.id;
        markSeen(next.id);
        setNudge(next);
        emit("nudge_shown", { rule: next.id, path: pathname });
      }
    }, 5000);
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearInterval(t);
    };
  }, [pathname]);

  if (!nudge || isAuthPage) return null;

  const close = (kind: "clicked" | "dismissed", href?: string) => {
    emit(kind === "clicked" ? "nudge_clicked" : "nudge_dismissed", { rule: nudge.id, path: pathname });
    setNudge(null);
    if (href) window.location.href = href;
  };

  return (
    <div className="fixed bottom-4 left-4 z-40 w-[calc(100vw-2rem)] max-w-sm rounded-ap border border-line bg-card p-4 shadow-ap-xl" role="complementary" aria-label="Artie suggestion">
      <button type="button" onClick={() => close("dismissed")} className="absolute right-2 top-2 rounded p-1 text-ink-faint hover:text-ink" aria-label="Dismiss">
        <X className="h-4 w-4" />
      </button>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">Artie, your assistant</p>
      <p className="mt-1 font-display text-lg font-bold leading-snug text-ink">{nudge.title}</p>
      <p className="mt-1 text-sm leading-relaxed text-ink-soft">{nudge.body}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Link href={nudge.ctaHref} onClick={() => close("clicked")} className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">
          {nudge.ctaLabel}
        </Link>
        {nudge.secondaryHref && (
          <Link href={nudge.secondaryHref} onClick={() => close("clicked")} className="text-sm font-semibold text-brand hover:underline">
            {nudge.secondaryLabel}
          </Link>
        )}
      </div>
    </div>
  );
}
