/**
 * Proactive-agent nudge rules (pure — shared by the client component and
 * tests). Zero LLM cost: every nudge is a canned, contextual message with
 * quick-action links, fired by behaviour signals (time on page, pageviews,
 * scroll depth, chat usage), never by a model call.
 *
 * One nudge per rule per day (the component persists dismissals/shows in
 * localStorage). Copy is plain, no em dashes, and never invents numbers:
 * usage-based rules only fire with the artist's real /api/chat/usage data.
 */

export interface NudgeSignals {
  secondsOnPage: number;
  sessionPageviews: number;
  scrollDepthPct: number;
  path: string;
  /** Repeat views of the same pricing/services page this session. */
  repeatViews: number;
  signedIn: boolean;
  /** From /api/chat/usage; null when unknown (paid, BYOK, or not loaded). */
  freeUsed: number | null;
  freeLimit: number | null;
}

export interface Nudge {
  id: string;
  title: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}

const PLAN_CTA = { ctaLabel: "Start free", ctaHref: "/quiz" };

export const NUDGE_RULES: Array<{
  id: string;
  when: (s: NudgeSignals) => boolean;
  nudge: Nudge;
}> = [
  {
    id: "cap-reached",
    when: (s) => s.freeUsed !== null && s.freeLimit !== null && s.freeUsed >= s.freeLimit,
    nudge: {
      id: "cap-reached",
      title: "That was your last free message today",
      body: "Your 20 free messages reset tomorrow. Add your own free AI key and keep going with no daily cap, it takes about two minutes.",
      ctaLabel: "Get a free key",
      ctaHref: "/free-ai-key",
      secondaryLabel: "See plans",
      secondaryHref: "/pricing",
    },
  },
  {
    id: "cap-warning",
    when: (s) =>
      s.freeUsed !== null && s.freeLimit !== null && s.freeLimit - s.freeUsed <= 2 && s.freeUsed < s.freeLimit,
    nudge: {
      id: "cap-warning",
      title: "Almost out of free messages",
      body: "You have 2 or fewer free messages left today. A free key of your own removes the cap completely.",
      ctaLabel: "How BYOK works",
      ctaHref: "/free-ai-key",
      secondaryLabel: "Add a key",
      secondaryHref: "/app/settings/keys",
    },
  },
  {
    id: "byok-explainer-15",
    when: (s) => s.freeUsed !== null && s.freeUsed >= 15,
    nudge: {
      id: "byok-explainer-15",
      title: "You are getting real use out of Artie",
      body: "At 15 messages you are a power user. Bring your own free Gemini or OpenRouter key and the daily cap disappears.",
      ctaLabel: "Read the 2-minute guide",
      ctaHref: "/free-ai-key",
      secondaryLabel: "Add a key now",
      secondaryHref: "/app/settings/keys",
    },
  },
  {
    id: "usage-tip-10",
    when: (s) => s.freeUsed !== null && s.freeUsed >= 10,
    nudge: {
      id: "usage-tip-10",
      title: "Halfway through today's free messages",
      body: "Tip: ask Artie to turn your last answer into a finished document, like a bio or a pitch email, so the work is saved, not just chatted.",
      ctaLabel: "Open my workspace",
      ctaHref: "/app/home",
    },
  },
  {
    id: "pricing-repeat",
    when: (s) => s.repeatViews >= 2 && (s.path.startsWith("/pricing") || s.path.startsWith("/services")),
    nudge: {
      id: "pricing-repeat",
      title: "Comparing plans?",
      body: "The free plan already includes 20 assistant messages a day. Start there, upgrade only when you hit the cap twice in a week.",
      ...PLAN_CTA,
      ctaLabel: "Start free",
      secondaryLabel: "Compare plans",
      secondaryHref: "/pricing",
    },
  },
  {
    id: "quiz-invite-3pv",
    when: (s) => !s.signedIn && s.sessionPageviews >= 3,
    nudge: {
      id: "quiz-invite-3pv",
      title: "Want a plan built for your music?",
      body: "Answer 3 quick questions and see your first steps in order. Saving the plan is free.",
      ctaLabel: "Take the 3-question quiz",
      ctaHref: "/quiz",
    },
  },
  {
    id: "epk-nudge",
    when: (s) => s.secondsOnPage >= 45 && (s.path.startsWith("/directory") || s.path.includes("epk")),
    nudge: {
      id: "epk-nudge",
      title: "Pitching soon?",
      body: "Artie can draft your press kit from your own facts, free. Start with your bio and one focus track.",
      ctaLabel: "Start free",
      ctaHref: "/quiz",
      secondaryLabel: "See the EPK service",
      secondaryHref: "/services/create-an-epk",
    },
  },
  {
    id: "scroll-70",
    when: (s) => !s.signedIn && s.path === "/" && s.scrollDepthPct >= 70,
    nudge: {
      id: "scroll-70",
      title: "You have read the whole pitch",
      body: "The fastest way to judge it is to use it: 3 questions, a plan, and 20 free assistant messages a day.",
      ctaLabel: "Start free",
      ctaHref: "/quiz",
    },
  },
  {
    id: "time-2min",
    when: (s) => !s.signedIn && s.secondsOnPage >= 120,
    nudge: {
      id: "time-2min",
      title: "Still deciding?",
      body: "Try the assistant with no signup: 3 free messages, right on the homepage. If it helps, an account saves everything.",
      ctaLabel: "Try it on the homepage",
      ctaHref: "/#try",
    },
  },
  {
    id: "idle-chat-60",
    when: (s) => s.signedIn && s.path.startsWith("/app") && s.secondsOnPage >= 300,
    nudge: {
      id: "idle-chat-60",
      title: "Want me to draft your bio first?",
      body: "It is free, it takes one short chat, and it feeds your press kit, your profiles and your pitches afterwards.",
      ctaLabel: "Open the assistant",
      ctaHref: "/app/home",
    },
  },
];

/** First matching rule wins; priority is the array order above. */
export function pickNudge(signals: NudgeSignals, suppressed: Set<string>): Nudge | null {
  for (const rule of NUDGE_RULES) {
    if (suppressed.has(rule.id)) continue;
    if (rule.when(signals)) return rule.nudge;
  }
  return null;
}
