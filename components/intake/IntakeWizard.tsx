"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { QuickConnect } from "@/components/integrations/QuickConnect";
import {
  ArrowCounterClockwise,
  ArrowRight,
  CaretLeft,
  ChartLineUp,
  CurrencyDollar,
  EnvelopeSimple,
  Newspaper,
  PaperPlaneTilt,
  Play,
  Sparkle,
  Ticket,
} from "@phosphor-icons/react";
import { GetOfficialCta } from "@/components/official/GetOfficialCta";
import { trackFunnel } from "@/lib/analytics/funnel";
import { INTAKE_ASKED, INTAKE_SHORT, INTAKE_WIZARD_STORAGE_KEY, allIntakeAskedAnswered } from "@/lib/intake";

const STORAGE_KEY = INTAKE_WIZARD_STORAGE_KEY;
const PENDING_KEY = "artispreneur.intake.pendingSave.v1";
const VIDEO_ID = "WoRdoyFeY1o";
const VIDEO_TITLE = "Artispreneur Onboarding & Artist Business Operating System Tour";
const TYPING_MS = 600;

type Stage = "welcome" | "chat" | "roadmap";

interface IntakeQuestion {
  prompt: string;
  chips?: string[];
  /** Icon cards instead of chips — used for the high-stakes goal question. */
  cards?: { label: string; blurb: string; icon: typeof Ticket }[];
  placeholder?: string;
  inputAriaLabel: string;
}

const QUESTIONS: IntakeQuestion[] = [
  {
    prompt: "What should I call you — your artist or stage name?",
    placeholder: "Your artist or stage name",
    inputAriaLabel: "Your artist or stage name",
  },
  {
    prompt: "What kind of music do you make?",
    chips: ["Hip-hop", "R&B", "Pop", "Afrobeat", "Electronic", "Rock", "Country", "Something else"],
    placeholder: "Describe your sound",
    inputAriaLabel: "Your genre",
  },
  {
    prompt: "Where are you based? (City — I use this to find booking opportunities near you.)",
    placeholder: "City",
    inputAriaLabel: "Your city",
  },
  {
    prompt: "Where are you in your career right now?",
    chips: ["Just getting started", "Releasing independently", "Playing shows regionally", "Signed or established"],
    placeholder: "Describe where you are",
    inputAriaLabel: "Your career stage",
  },
  {
    prompt: "Are you registered with a PRO (ASCAP, BMI, or SESAC)?",
    chips: ["Yes", "No", "Not sure"],
    placeholder: "Your PRO status",
    inputAriaLabel: "PRO registration status",
  },
  {
    prompt: "Do you have a current EPK?",
    chips: ["Yes", "No", "What's an EPK?"],
    placeholder: "Your EPK status",
    inputAriaLabel: "Whether you have a current EPK",
  },
  {
    prompt: "What's your #1 goal right now?",
    cards: [
      {
        label: "Get booked",
        blurb: "Play more shows — venues and promoters near you.",
        icon: Ticket,
      },
      {
        label: "Press & playlist coverage",
        blurb: "Get written about and playlisted.",
        icon: Newspaper,
      },
      {
        label: "Collect my royalties",
        blurb: "Register right and claim what's owed.",
        icon: CurrencyDollar,
      },
      {
        label: "Grow my audience",
        blurb: "Release strategy and fan growth.",
        icon: ChartLineUp,
      },
    ],
    placeholder: "Your #1 goal",
    inputAriaLabel: "Your number one goal",
  },
  {
    prompt: "What's your biggest bottleneck — time, money, knowledge, or connections?",
    chips: ["Time", "Money", "Knowledge", "Connections"],
    placeholder: "Your biggest bottleneck",
    inputAriaLabel: "Your biggest bottleneck",
  },
];

const UNLOCKS = [
  {
    icon: CurrencyDollar,
    title: "Royalty Collection",
    blurb: "PRO setup & royalty tracking",
  },
  {
    icon: Newspaper,
    title: "Press Kits (EPK)",
    blurb: "Bio, media, and contact, ready to send",
  },
  {
    icon: EnvelopeSimple,
    title: "Pitch Emails",
    blurb: "Playlists, blogs, licensing outreach",
  },
];

interface ChatMsg {
  id: number;
  role: "agent" | "user";
  text: string;
}

function isOtherChip(chip: string): boolean {
  return chip === "Something else" || chip === "Other…";
}

function chipsFor(q: IntakeQuestion): string[] {
  if (!q.chips) return [];
  return q.chips.includes("Something else") ? q.chips : [...q.chips, "Other…"];
}

// Short-intake pilot: SHORT/ASKED/completion live in lib/intake so the
// wizard and the nudge layer cannot drift apart.
const SHORT = INTAKE_SHORT;
const ASKED = INTAKE_ASKED;
const TOTAL = ASKED.length;
const allAskedAnswered = allIntakeAskedAnswered;

function emptyAnswers(): string[] {
  return new Array<string>(QUESTIONS.length).fill("");
}


async function syncIntakeToProfile(ordered: string[]): Promise<boolean> {
  try {
    const res = await fetch("/api/intake", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ answers: ordered }),
    });
    const body = await res.json();
    return res.ok && body.stored === true;
  } catch {
    return false;
  }
}

function profileMatches(profile: Record<string, unknown> | null | undefined, answers: string[]): boolean {
  if (!profile) return false;
  return ["artistName", "genre", "city", "careerStage", "proStatus", "epkStatus", "primaryGoal", "bottleneck"]
    .every((key, index) => profile[key] === answers[index]);
}

function persist(answers: string[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
  } catch {
    /* storage unavailable — intake still works in-session */
  }
}

interface RoadmapMove {
  title: string;
  why: string;
  /** The concrete artifact the artist walks away holding. */
  deliverable: string;
  /** What to have ready before running this move ("we'll help with the rest"). */
  gather?: string;
  brief: string;
  /** Flagship skill deep-link when one maps cleanly. */
  skillSlug?: string;
}

/**
 * Rule-based roadmap. Foundations (royalties, EPK) come before the artist's
 * #1 goal — you can't pitch what isn't press-ready, and you can't collect
 * what isn't registered. Everything is grounded in their typed answers.
 */
function buildMoves(a: string[]): RoadmapMove[] {
  const [name, genre, city, stage, pro, epk, goal] = a;
  const moves: RoadmapMove[] = [];

  const royaltyBrief =
    `PRO + royalty setup for ${name}: register with a PRO (ASCAP, BMI, or SESAC), ` +
    `set up royalty tracking, and claim unclaimed royalties. Artist details: ${genre} artist ` +
    `based in ${city}, stage: ${stage}. Ask for any missing facts before calling tools — ` +
    `never invent names, links, or numbers.`;

  if (pro === "No" || pro === "Not sure") {
    moves.push({
      title: "Collect every dollar: PRO + royalty setup",
      why:
        pro === "No"
          ? "You're not registered with a PRO, so performance royalties may be sitting unclaimed right now."
          : "You're not sure about your PRO status — let's verify it so no royalties go unclaimed.",
      deliverable:
        "PRO registration in motion, your works registered with correct metadata, and royalty tracking set up.",
      brief: royaltyBrief,
      skillSlug: "register-with-pro",
    });
  }

  if (epk === "No" || epk === "What's an EPK?") {
    moves.push({
      title: "Get press-ready: build your EPK",
      why:
        epk === "What's an EPK?"
          ? "An EPK is your electronic press kit — bio, photos, music, and contact in one link. Every booker and blog asks for one."
          : "You don't have a current EPK, and bookers, blogs, and playlists all ask for one before they say yes.",
      deliverable:
        "A complete EPK document — artist bio, one-sheet, media links, and contact sheet, ready to send.",
      gather:
        "Have ready: artist name & genre, a music link, and press photos. We'll help write the bio and pull the rest together.",
      brief:
        `Build a complete EPK for ${name}, a ${genre} artist from ${city}: artist bio, ` +
        `one-sheet, media links, and contact sheet. Ask for any missing facts before calling tools — ` +
        `never invent names, links, or numbers.`,
      skillSlug: "create-an-epk",
    });
  }

  const goalMoves: Record<string, RoadmapMove> = {
    "Get booked": {
      title: `Pitch venues near ${city}`,
      why: `Your #1 goal is getting booked — let's find venues near ${city} that book ${genre} and draft your pitch.`,
      deliverable:
        "A target list of real venues that book your sound, plus a pitch message written and ready to send.",
      brief:
        `Booking outreach for ${name}: search the directory for venues near ${city} that book ` +
        `${genre} artists, then draft a short pitch message. Artist stage: ${stage}. Ask for any ` +
        `missing facts before calling tools — never invent names, links, or numbers.`,
      skillSlug: "add-music-to-collaborative-playlist",
    },
    "Press & playlist coverage": {
      title: "Pitch playlists, blogs & licensing",
      why: `You want press and playlist coverage — let's find ${genre}-friendly curators and blogs and draft your pitch.`,
      deliverable:
        "A curator and blog pitch list with a pitch email sequence drafted for your sound.",
      brief:
        `Press and playlist pitching for ${name} (${genre}, based in ${city}): find relevant ` +
        `playlists, blogs, and licensing opportunities, then draft a pitch email sequence. Ask for ` +
        `any missing facts before calling tools — never invent names, links, or numbers.`,
      skillSlug: "add-music-to-collaborative-playlist",
    },
    "Collect my royalties": {
      title: "Collect every dollar: PRO + royalty setup",
      why: "Your #1 goal is collecting royalties — let's make sure every stream and spin pays you.",
      deliverable:
        "PRO registration in motion, your works registered with correct metadata, and royalty tracking set up.",
      brief: royaltyBrief,
      skillSlug: "register-with-pro",
    },
    "Grow my audience": {
      title: "Release strategy + content engine",
      why: `You want to grow your audience — let's build a release plan and content cadence around your ${genre} sound.`,
      deliverable:
        "A release plan with a content cadence and drop-week checklist built around your next release.",
      brief:
        `Audience growth plan for ${name} (${genre} artist, ${city}, stage: ${stage}): release ` +
        `strategy, content cadence, and rollout checklist. Ask for any missing facts before calling ` +
        `tools — never invent names, links, or numbers.`,
      skillSlug: "release-music-with-dsp",
    },
  };

  const goalMove = goalMoves[goal];
  if (goalMove && !moves.some((m) => m.title === goalMove.title)) {
    moves.push(goalMove);
  }

  return moves;
}

function buildWorkspaceBrief(a: string[], moves: RoadmapMove[]): string {
  const [name, genre, city, stage, pro, epk, goal, bottleneck] = a;
  const lines = [
    `# New artist intake — ${name}`,
    "",
    `**Genre:** ${genre}`,
    `**Based in:** ${city}`,
    `**Stage:** ${stage}`,
    `**PRO registered:** ${pro || "not asked yet (short intake) - ask in chat"}`,
    `**Has EPK:** ${epk || "not asked yet (short intake) - ask in chat"}`,
    `**#1 goal:** ${goal}`,
    `**Biggest bottleneck:** ${bottleneck || "not asked yet (short intake) - ask in chat"}`,
    "",
    "## Recommended roadmap",
    ...moves.map((m, i) => `${i + 1}. ${m.title}`),
    "",
    `Greet ${name} by name, confirm this roadmap with them, then start executing priority #1. Ask for any missing facts before calling tools — never invent names, links, or numbers.`,
  ];
  return lines.join("\n");
}

const firedOnce = new Set<string>();
function trackFunnelOnce(event: string, properties?: Record<string, unknown>): void {
  if (firedOnce.has(event)) return;
  firedOnce.add(event);
  trackFunnel(event, properties);
}

function AgentAvatar() {
  return (
    <span
      className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand"
      aria-hidden="true"
    >
      <Sparkle className="h-4 w-4" weight="fill" />
    </span>
  );
}

export default function IntakeWizard() {
  const [stage, setStage] = useState<Stage>("welcome");
  const [step, setStep] = useState(0);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [answers, setAnswers] = useState<string[]>(emptyAnswers);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState("");
  const [otherMode, setOtherMode] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [saveState, setSaveState] = useState<"local" | "saving" | "saved" | "error">("local");

  const nextId = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedRef = useRef(false);
  const savedRef = useRef<string[] | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Restore this browser's pending answers; otherwise hydrate the account profile.
  // The account is the source of truth on a second device.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const restored = emptyAnswers().map((_, i) =>
            typeof parsed[i] === "string" ? (parsed[i] as string) : ""
          );
          setAnswers(restored);
          savedRef.current = restored;
          // A completed anonymous roadmap should survive the account handoff.
          // Returning artists see the result immediately, not another intake gate.
          if (allAskedAnswered(restored)) {
            setStage("roadmap");
          }
        }
      }
    } catch {
      /* ignore malformed saves */
    }
    let cancelled = false;
    async function hydrateAccount() {
      try {
        const res = await fetch("/api/intake", { cache: "no-store" });
        if (!res.ok) return;
        if (!cancelled) setSignedIn(true);
        if (window.localStorage.getItem(STORAGE_KEY)) return;
        const body = await res.json();
        const profile = body.intake;
        if (!profile || cancelled) return;
        const restored = [profile.artistName, profile.genre, profile.city,
          profile.careerStage, profile.proStatus, profile.epkStatus,
          profile.primaryGoal, profile.bottleneck].map((v) => typeof v === "string" ? v : "");
        if (allAskedAnswered(restored)) {
          savedRef.current = restored;
          setAnswers(restored);
          setSaveState("saved");
          setStage("roadmap");
        }
      } catch { /* signed-out or unavailable */ }
    }
    void hydrateAccount();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  // On return from auth, import only when the artist explicitly clicked Save.
  // Never overwrite an existing account profile with anonymous browser data.
  useEffect(() => {
    if (stage !== "roadmap" || !allAskedAnswered(answers)) return;
    let cancelled = false;
    async function reconcile() {
      try {
        const res = await fetch("/api/intake", { cache: "no-store" });
        if (res.status === 401 || !res.ok) return;
        const current = await res.json();
        if (cancelled) return;
        if (current.intake) {
          // A server profile is authoritative. Do not silently replace it.
          if (profileMatches(current.intake, answers)) {
            setSaveState("saved");
            window.localStorage.removeItem(PENDING_KEY);
          } else if (window.localStorage.getItem(PENDING_KEY) === "1") {
            setSaveState("error");
          }
          return;
        }
        if (window.localStorage.getItem(PENDING_KEY) !== "1") return;
        setSaveState("saving");
        const stored = await syncIntakeToProfile(answers);
        if (cancelled) return;
        if (!stored) {
          setSaveState("error");
          return;
        }
        const verified = await fetch("/api/intake", { cache: "no-store" });
        const result = verified.ok ? await verified.json() : null;
        if (!cancelled && profileMatches(result?.intake, answers)) {
          setSaveState("saved");
          window.localStorage.removeItem(PENDING_KEY);
        } else if (!cancelled) {
          setSaveState("error");
        }
      } catch {
        if (!cancelled) setSaveState("error");
      }
    }
    void reconcile();
    return () => { cancelled = true; };
  }, [stage, answers]);

  const markPendingSave = () => {
    try { window.localStorage.setItem(PENDING_KEY, "1"); } catch { /* private mode */ }
  };

  const retrySave = async () => {
    setSaveState("saving");
    try {
      const currentRes = await fetch("/api/intake", { cache: "no-store" });
      if (!currentRes.ok) { setSaveState("error"); return; }
      const current = await currentRes.json();
      if (current.intake && !profileMatches(current.intake, answers)) {
        setSaveState("error"); return; // do not overwrite an existing profile
      }
      if (!current.intake && !(await syncIntakeToProfile(answers))) {
        setSaveState("error"); return;
      }
      const verified = await fetch("/api/intake", { cache: "no-store" });
      const body = verified.ok ? await verified.json() : null;
      if (profileMatches(body?.intake, answers)) {
        setSaveState("saved");
        window.localStorage.removeItem(PENDING_KEY);
        return;
      }
    } catch { /* show retryable error */ }
    setSaveState("error");
  };


  const ask = useCallback((index: number) => {
    setTyping(true);
    setOtherMode(false);
    setInput("");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setMessages((m) => [
        ...m,
        { id: nextId.current++, role: "agent", text: QUESTIONS[ASKED[index]].prompt },
      ]);
      setTyping(false);
    }, TYPING_MS);
  }, []);

  // Kick off the chat: rebuild history from saved answers, resume at the
  // first unanswered question (or jump to the roadmap if complete).
  useEffect(() => {
    if (stage !== "chat" || startedRef.current) return;
    startedRef.current = true;
    const saved = savedRef.current ?? emptyAnswers();
    const rebuilt: ChatMsg[] = [];
    let firstOpen = TOTAL;
    for (let i = 0; i < TOTAL; i++) {
      if (!saved[ASKED[i]]) {
        firstOpen = i;
        break;
      }
      rebuilt.push({ id: nextId.current++, role: "agent", text: QUESTIONS[ASKED[i]].prompt });
      rebuilt.push({ id: nextId.current++, role: "user", text: saved[ASKED[i]] });
    }
    setAnswers(saved);
    setMessages(rebuilt);
    if (firstOpen >= TOTAL) {
      setStage("roadmap");
    } else {
      setStep(firstOpen);
      ask(firstOpen);
    }
  }, [stage, ask]);

  // Keep the chat scrolled to the latest message.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing]);

  useEffect(() => {
    if (otherMode && inputRef.current) inputRef.current.focus();
  }, [otherMode]);

  const submitAnswer = useCallback(
    (rawText: string) => {
      const value = rawText.trim();
      if (!value || typing) return;
      if (timer.current) clearTimeout(timer.current);
      const next = [...answers];
      next[ASKED[step]] = value;
      setAnswers(next);
      persist(next);
      setMessages((m) => [...m, { id: nextId.current++, role: "user", text: value }]);
      setInput("");
      setOtherMode(false);
      trackFunnel("intake_question_answered", { position: step + 1, total: TOTAL, short: SHORT });
      if (step >= TOTAL - 1) {
        trackFunnel("intake_complete", { total: TOTAL, short: SHORT });
        setTyping(true);
        timer.current = setTimeout(() => {
          setTyping(false);
          setStage("roadmap");
        }, TYPING_MS);
      } else {
        const s = step + 1;
        setStep(s);
        ask(s);
      }
    },
    [answers, step, typing, ask]
  );

  const handleChip = (chip: string) => {
    if (isOtherChip(chip)) {
      setOtherMode(true);
    } else {
      submitAnswer(chip);
    }
  };

  const goBack = () => {
    if (typing) return;
    if (timer.current) clearTimeout(timer.current);
    if (step === 0) {
      setMessages([]);
      setStage("welcome");
      return;
    }
    const prev = step - 1;
    const next = [...answers];
    next[prev] = "";
    setAnswers(next);
    persist(next);
    setMessages((m) => m.slice(0, -1));
    setStep(prev);
    ask(prev);
  };

  const startOver = () => {
    if (timer.current) clearTimeout(timer.current);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(PENDING_KEY);
    } catch {
      /* ignore */
    }
    startedRef.current = false;
    savedRef.current = null;
    nextId.current = 0;
    setAnswers(emptyAnswers());
    setMessages([]);
    setStep(0);
    setTyping(false);
    setInput("");
    setOtherMode(false);
    setSaveState("local");
    setStage("welcome");
  };

  /* ------------------------------ WELCOME ------------------------------ */
  if (stage === "welcome") {
    return (
      <section className="animate-fade-in">
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
            Free roadmap · 3 to 5 minutes
          </p>
          <h1 className="mt-4 font-display text-4xl font-bold leading-[1.08] text-ink sm:text-5xl">
            Get a music-career roadmap built around your next move.
          </h1>
          <p className="mt-6 text-xl leading-relaxed text-ink-soft">
            Tell us the essentials: your sound, career stage, and what you need
            most. We&apos;ll turn it into a practical first plan before asking you
            to create an account.
          </p>
          <p className="mt-4 text-lg leading-relaxed text-ink-soft">
            Your answers stay on this device until you choose to save them.
            You can refine the plan later; nothing here is set in stone.
          </p>

          {/* Intro video — click-to-play facade */}
          <div className="mt-10 overflow-hidden rounded-ap border border-line bg-ink shadow-ap">
            {videoOpen ? (
              <div className="relative aspect-video w-full">
                <iframe
                  className="absolute inset-0 h-full w-full"
                  src={`https://www.youtube.com/embed/${VIDEO_ID}?autoplay=1&rel=0`}
                  title={VIDEO_TITLE}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setVideoOpen(true)}
                className="group relative block w-full"
                aria-label={`Play video: ${VIDEO_TITLE}`}
              >
                <img
                  src={`https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`}
                  alt=""
                  loading="lazy"
                  className="aspect-video w-full object-cover opacity-90 transition-opacity group-hover:opacity-100"
                />
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand text-white shadow-ap transition-transform group-hover:scale-105">
                    <Play className="h-7 w-7" weight="fill" aria-hidden="true" />
                  </span>
                </span>
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 text-left text-sm font-semibold text-white">
                  {VIDEO_TITLE}
                </span>
              </button>
            )}
          </div>

          {/* Unlock cards */}
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {UNLOCKS.map((u) => (
              <div
                key={u.title}
                className="rounded-ap border border-line bg-card p-5 shadow-ap"
              >
                <u.icon className="h-6 w-6 text-brand" aria-hidden="true" />
                <h2 className="mt-3 font-display text-lg font-bold text-ink">
                  {u.title}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{u.blurb}</p>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => { trackFunnel("intake_start", { short: SHORT }); setStage("chat"); }}
            className="mt-10 rounded-ap bg-brand px-8 py-4 text-lg font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
          >
            Build my free roadmap
          </button>
        </div>
      </section>
    );
  }

  /* ------------------------------- ROADMAP ------------------------------ */
  if (stage === "roadmap") {
    const moves = buildMoves(answers);
    const saveHref = saveState === "saved" ? "/app/home" : signedIn ? "/intake" : "/signup?next=/intake";
    const name = answers[0];

    return (
      <section className="animate-fade-in">
        <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
            Intake complete
          </p>
          <h1 className="mt-4 font-display text-4xl font-bold leading-[1.08] text-ink sm:text-5xl">
            Your personalized roadmap, {name}.
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-soft">
            Based on what you told me, here are your moves in order. Foundations
            first, then your #1 goal. Save this roadmap when you&apos;re ready to
            keep it in your workspace and turn a priority into a deliverable.
          </p>

          <div className="mt-8 space-y-4">
            {moves.map((m, i) => (
              <article
                key={`${i}-${m.title}`}
                className="rounded-ap border border-line bg-card p-6 shadow-ap"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
                  Priority {i + 1}
                </p>
                <h2 className="mt-2 font-display text-xl font-bold text-ink">
                  {m.title}
                </h2>
                <p className="mt-2 leading-relaxed text-ink-soft">{m.why}</p>
                <p className="mt-3 rounded border border-line bg-muted/60 px-3 py-2 text-sm leading-relaxed text-ink-soft">
                  <span className="font-semibold text-ink">You&rsquo;ll walk away with:</span>{" "}
                  {m.deliverable}
                </p>
                {m.gather && (
                  <p className="mt-2 text-sm leading-relaxed text-ink-faint">
                    {m.gather}
                  </p>
                )}
                <Link
                  href={saveHref}
                  onClick={saveState === "saved" ? undefined : signedIn ? (e) => { e.preventDefault(); markPendingSave(); void retrySave(); } : markPendingSave}
                  className="mt-4 inline-flex items-center gap-2 rounded-ap border border-brand px-5 py-2.5 font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
                >
                  {saveState === "saved" ? "Open my workspace" : "Save this priority to my workspace"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>

          <GetOfficialCta from="intake" variant="card" className="mt-8" />

          <div className="mt-8 rounded-ap border border-line bg-card p-6 shadow-ap" role="status">
            <h2 className="font-display text-xl font-bold text-ink">
              {saveState === "saved" ? "Your roadmap is saved to your account" :
               saveState === "saving" ? "Saving your roadmap…" :
               saveState === "error" ? "Your roadmap is not saved yet" :
               "Your roadmap is ready on this device"}
            </h2>
            <p className="mt-2 text-sm text-ink-soft">
              {saveState === "saved" ? "You can return to it after signing in." :
               saveState === "error" ? "We could not confirm it in your account. Your answers are still on this device. Retry, or check your existing profile before making changes." :
               signedIn ? "Save these answers to your signed-in account. Existing account answers will not be overwritten." : "Create an account or sign in to save these answers to your profile. Agent setup has not been confirmed."}
            </p>
            {saveState === "error" && (
              <button type="button" onClick={() => void retrySave()} className="mt-4 rounded-ap border border-brand px-4 py-2 font-semibold text-brand">
                Retry saving
              </button>
            )}
          </div>

          {saveState === "saved" && (
            <div className="mt-8">
              <a href="/app/onboarding" className="mb-6 block rounded-ap border border-brand bg-brand/5 p-5">
                <strong>Build your catalog &amp; workspace →</strong>
                <span className="mt-1 block text-sm text-ink-soft">Review five starter drafts from your saved facts: artist summary, catalog snapshot, Rights self-check, EPK one-sheeter and Co-Sign preparation pack.</span>
              </a>
              <QuickConnect
                returnTo="/app/home"
                title="Connect your apps (optional, 1 minute)"
                subtitle="Your team can then check your inbox for replies, put shows on your calendar and keep your files in one place. You approve anything that gets sent or posted."
              />
            </div>
          )}

          <div className="mt-10 rounded-ap border border-brand/30 bg-brand/5 p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
              First Session
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink">
              Pick one starter job next
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {saveState === "saved"
                ? "Your roadmap is saved. Open your workspace and choose an EIN guide, EPK, or release plan as your first job."
                : signedIn ? "Save your roadmap to your account, then choose an EIN guide, EPK, or release plan as your first job." : "Create an account to save your roadmap, return to this exact plan, and choose an EIN guide, EPK, or release plan as your first job."}
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href={saveHref}
                onClick={saveState === "saved" ? undefined : signedIn ? (e) => { e.preventDefault(); markPendingSave(); void retrySave(); } : markPendingSave}
                className="rounded-ap bg-brand px-8 py-4 text-center text-lg font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
              >
                {saveState === "saved" ? "Open my workspace →" : "Save my roadmap →"}
              </Link>
              {!signedIn && <Link
                href="/login?next=/intake"
                onClick={markPendingSave}
                className="font-semibold text-brand hover:underline"
              >
                I already have an account
              </Link>}
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Link
              href="/services"
              className="font-semibold text-brand hover:underline"
            >
              Browse the Artist Shop →
            </Link>
          </div>

          <button
            type="button"
            onClick={startOver}
            className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-ink-faint transition-colors hover:text-ink"
          >
            <ArrowCounterClockwise className="h-4 w-4" aria-hidden="true" />
            Start over
          </button>
        </div>
      </section>
    );
  }

  /* --------------------------------- CHAT -------------------------------- */
  const q = QUESTIONS[ASKED[step]];
  const chips = chipsFor(q);
  const answeredCount = ASKED.filter((i) => Boolean(answers[i])).length;

  return (
    <section className="animate-fade-in">
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={goBack}
            disabled={typing}
            className="inline-flex items-center gap-1 text-sm font-semibold text-ink-soft transition-colors hover:text-ink disabled:opacity-40"
          >
            <CaretLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </button>
          <p className="text-sm font-medium text-ink-faint" aria-live="polite">
            Question {Math.min(step + 1, TOTAL)} of {TOTAL}
          </p>
        </div>
        <div
          className="mt-3 h-1 overflow-hidden rounded-full bg-line"
          role="progressbar"
          aria-valuenow={answeredCount}
          aria-valuemin={0}
          aria-valuemax={TOTAL}
          aria-label="Intake progress"
        >
          <div
            className="h-full rounded-full bg-brand transition-all"
            style={{ width: `${(answeredCount / TOTAL) * 100}%` }}
          />
        </div>

        <div
          ref={scrollRef}
          role="log"
          aria-live="polite"
          aria-label="Intake conversation"
          className="mt-6 h-[52dvh] min-h-[300px] space-y-4 overflow-y-auto rounded-ap border border-line bg-muted/60 p-4 sm:p-5"
        >
          {messages.map((m) =>
            m.role === "agent" ? (
              <div key={m.id} className="animate-message-in flex items-start gap-3">
                <AgentAvatar />
                <div className="max-w-[85%] rounded-ap border border-line bg-card px-4 py-3 leading-relaxed text-ink shadow-ap">
                  {m.text}
                </div>
              </div>
            ) : (
              <div key={m.id} className="animate-message-in flex justify-end">
                <div className="max-w-[85%] rounded-ap bg-brand px-4 py-3 leading-relaxed text-white shadow-ap">
                  {m.text}
                </div>
              </div>
            )
          )}
          {typing && (
            <div className="animate-message-in flex items-start gap-3" aria-label="Agent is typing">
              <AgentAvatar />
              <div className="rounded-ap border border-line bg-card px-4 py-3.5 shadow-ap">
                <span className="flex gap-1.5">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="h-2 w-2 rounded-full bg-ink-faint motion-safe:animate-bounce"
                      style={{ animationDelay: `${i * 150}ms` }}
                    />
                  ))}
                </span>
              </div>
            </div>
          )}
        </div>

        {!typing && (
          <div className="mt-4">
            {q.cards && !otherMode ? (
              <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label={q.inputAriaLabel}>
                {q.cards.map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => submitAnswer(c.label)}
                    className="group rounded-ap border border-line bg-card p-4 text-left shadow-ap transition-colors hover:border-brand"
                  >
                    <c.icon className="h-6 w-6 text-brand" aria-hidden="true" />
                    <span className="mt-2 block font-display text-base font-bold text-ink group-hover:text-brand">
                      {c.label}
                    </span>
                    <span className="mt-1 block text-sm leading-relaxed text-ink-soft">
                      {c.blurb}
                    </span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setOtherMode(true)}
                  className="rounded-ap border border-dashed border-line px-4 py-3 text-sm font-semibold text-ink-soft transition-colors hover:border-brand hover:text-brand sm:col-span-2"
                >
                  Something else — let me type it
                </button>
              </div>
            ) : chips.length > 0 && !otherMode ? (
              <div className="flex flex-wrap gap-2" role="group" aria-label={q.inputAriaLabel}>
                {chips.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => handleChip(c)}
                    className="rounded-full border border-line bg-card px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
                  >
                    {c}
                  </button>
                ))}
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitAnswer(input);
                }}
                className="flex gap-2"
              >
                <label htmlFor="intake-input" className="sr-only">
                  {q.inputAriaLabel}
                </label>
                <input
                  ref={inputRef}
                  id="intake-input"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={q.placeholder}
                  autoComplete="off"
                  className="min-w-0 flex-1 rounded-ap border border-line bg-card px-4 py-3 text-ink placeholder:text-ink-faint"
                />
                <button
                  type="submit"
                  disabled={!input.trim()}
                  aria-label="Send answer"
                  className="flex items-center justify-center rounded-ap bg-brand px-5 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep disabled:opacity-40"
                >
                  <PaperPlaneTilt className="h-5 w-5" aria-hidden="true" />
                </button>
              </form>
            )}
            {otherMode && (
              <button
                type="button"
                onClick={() => setOtherMode(false)}
                className="mt-2 text-sm font-semibold text-brand hover:underline"
              >
                ← Back to options
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
