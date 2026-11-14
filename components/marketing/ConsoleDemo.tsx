"use client";

import { useEffect, useRef, useState } from "react";
import {
  Briefcase,
  CheckCircle,
  FilmSlate,
  FilmStrip,
  House,
  Newspaper,
  RocketLaunch,
  Sparkle,
  Ticket,
  type Icon,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

const STEP_MS = 5200;

const STEPS = [
  {
    n: "01",
    title: "Ask in plain words",
    body: "Tell a team what you need. Its agent asks for the facts it's missing — it never invents your numbers.",
  },
  {
    n: "02",
    title: "The team builds it",
    body: "Bio, press kit, rollout plan, a 12-second promo video — drafted, saved to your Library, laid out on your Canvas.",
  },
  {
    n: "03",
    title: "Ship it everywhere",
    body: "Approve it, then send it to Google Slides, Docs, Canva, or PowerPoint — video export ships when rendering is enabled.",
  },
];

const DESKS: { name: string; icon: Icon; color: string; active?: boolean }[] = [
  { name: "Manager", icon: House, color: "#0d0d12" },
  { name: "Business Manager", icon: Briefcase, color: "#0f766e" },
  { name: "Publicist", icon: Newspaper, color: "#c0272d", active: true },
  { name: "Release Manager", icon: RocketLaunch, color: "#6d28d9" },
  { name: "Booking Agent", icon: Ticket, color: "#d97706" },
  { name: "Content Director", icon: FilmSlate, color: "#2563eb" },
];

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

export default function ConsoleDemo() {
  const reduced = usePrefersReducedMotion();
  const [stage, setStage] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cycle, setCycle] = useState(0);
  const started = useRef(Date.now());

  useEffect(() => {
    if (reduced) {
      setStage(2);
      return;
    }
    if (paused) return;
    started.current = Date.now();
    const t = setTimeout(() => {
      setStage((s) => (s + 1) % STEPS.length);
      setCycle((c) => c + 1);
    }, STEP_MS);
    return () => clearTimeout(t);
  }, [stage, paused, reduced, cycle]);

  const go = (i: number) => {
    setStage(i);
    setCycle((c) => c + 1);
  };

  return (
    <div
      className="grid gap-8 lg:grid-cols-[minmax(0,340px)_1fr] lg:items-center"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Steps */}
      <ol className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1" aria-label="How the agent console works">
        {STEPS.map((s, i) => {
          const active = i === stage;
          return (
            <li key={s.n}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "relative w-full overflow-hidden rounded-ap border p-4 text-left transition sm:p-5",
                  active ? "border-ink/15 bg-card shadow-ap" : "border-transparent hover:bg-card/60",
                )}
              >
                <span className={cn("text-xs font-bold tracking-[0.2em]", active ? "text-brand" : "text-ink-faint")}>
                  {s.n}
                </span>
                <span className={cn("mt-1 block font-display text-lg font-bold", active ? "text-ink" : "text-ink-soft")}>
                  {s.title}
                </span>
                <span
                  className={cn(
                    "mt-1 block text-sm leading-relaxed text-ink-soft transition-all",
                    active ? "opacity-100" : "opacity-70 lg:hidden",
                  )}
                >
                  {s.body}
                </span>
                {active && !reduced && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-line" aria-hidden>
                    <span
                      key={`${cycle}-${paused}`}
                      className="block h-full bg-brand"
                      style={{
                        animation: paused ? "none" : `ap-step-progress ${STEP_MS}ms linear forwards`,
                        width: paused ? "100%" : undefined,
                      }}
                    />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>

      {/* Product window */}
      <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-[0_30px_80px_-30px_rgb(13_13_18/0.35)]">
        <div className="flex items-center gap-2 border-b border-line bg-muted/70 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-3 truncate rounded-md bg-card px-3 py-1 text-[11px] text-ink-faint">
            artispreneur.com/app/desks/press
          </span>
        </div>

        <div className="grid md:h-[440px] md:grid-cols-[132px_minmax(0,1fr)_260px]">
          {/* Agent team rail */}
          <aside className="hidden border-r border-line p-3 md:block" aria-hidden>
            <p className="px-1 text-[9px] font-bold uppercase tracking-[0.2em] text-ink-faint">Your AI team</p>
            <ul className="mt-2 space-y-1">
              {DESKS.map((d) => {
                const I = d.icon;
                return (
                  <li
                    key={d.name}
                    className={cn(
                      "flex items-center gap-2 rounded-md px-1.5 py-1.5 text-xs",
                      d.active ? "bg-brand/10 font-semibold text-brand" : "text-ink-soft",
                    )}
                  >
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded"
                      style={{ background: `${d.color}18`, color: d.color }}
                    >
                      <I className="h-3 w-3" weight="duotone" />
                    </span>
                    {d.name}
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Canvas */}
          <div
            className="relative min-h-[230px] overflow-hidden border-b border-line p-4 md:border-b-0 md:border-r"
            style={{
              backgroundColor: "var(--ap-bg-muted)",
              backgroundImage: "radial-gradient(circle, rgb(13 13 18 / 0.12) 1px, transparent 1.2px)",
              backgroundSize: "18px 18px",
            }}
            aria-hidden
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-faint">Publicist · Canvas</span>
              <span className="text-[10px] text-ink-faint">{stage === 0 ? "0 outputs" : "3 outputs"}</span>
            </div>
            {stage === 0 ? (
              <div className="flex h-[170px] items-center justify-center md:h-[330px]">
                <p className="rounded-full bg-card px-4 py-2 text-xs text-ink-faint shadow-sm">
                  Everything your agent makes lands here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2.5 md:grid-cols-2 md:gap-3 xl:grid-cols-3">
                <DemoCard delay={0} chip="Bio" title="Luna Ray — Bio (3 lengths)" final={stage === 2} lines={["Tagline · 150 words · 300 words"]} />
                <DemoVideoCard delay={150} final={stage === 2} />
                <DemoCard delay={300} chip="EPK" title="Booking EPK" final={stage === 2} lines={["One-sheet · tech rider · focus track"]} />
              </div>
            )}
            {stage === 2 && (
              <div className="absolute bottom-3 left-3 right-3 flex flex-wrap gap-2">
                <Toast delay={200} color="#f4b400" text="Sent to Google Slides" />
                <Toast delay={450} color="#c0272d" text="Video preview saved · Library" />
              </div>
            )}
          </div>

          {/* Chat */}
          <div className="flex min-h-[260px] flex-col" aria-hidden>
            <div className="border-b border-line px-3 py-2 text-[11px] font-semibold text-ink">Publicist agent</div>
            <div className="flex flex-1 flex-col justify-end gap-2.5 overflow-hidden p-3 text-[12px] leading-snug">
              <Bubble me delay={0}>I drop “Afterglow” June 12. I need a bio, a promo video, and a deck for a label meeting.</Bubble>
              <Bubble delay={900}>On it. Three facts first: artist name, your biggest credit, and any numbers you can back up?</Bubble>
              {stage >= 1 && (
                <>
                  <Bubble me delay={0}>Luna Ray · two sold-out Chicago shows · 18k monthly listeners</Bubble>
                  <div className="space-y-1.5">
                    <ToolChip delay={500} text="Bio — 3 lengths" />
                    <ToolChip delay={900} text="Promo video · 12s · HyperFrames" icon={FilmStrip} />
                    <ToolChip delay={1300} text="Booking EPK — validated" />
                  </div>
                </>
              )}
              {stage === 2 && (
                <Bubble delay={300}>All three are in your Library. The deck is in Google Slides; video export is on the roadmap.</Bubble>
              )}
            </div>
            <div className="m-3 mt-0 rounded-full border border-line px-3 py-2 text-[11px] text-ink-faint">Ask the Press agent…</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function appear(delay: number): React.CSSProperties {
  return { animationDelay: `${delay}ms` };
}

function Bubble({ me, delay, children }: { me?: boolean; delay: number; children: React.ReactNode }) {
  return (
    <div className={cn("animate-message-in flex", me && "justify-end")} style={appear(delay)}>
      <p className={cn("max-w-[88%] rounded-2xl px-3 py-2", me ? "rounded-br-md bg-muted text-ink" : "text-ink-soft")}>
        {children}
      </p>
    </div>
  );
}

function ToolChip({ delay, text, icon: I = CheckCircle }: { delay: number; text: string; icon?: Icon }) {
  return (
    <div
      className="animate-message-in flex w-fit items-center gap-1.5 rounded-full border border-line bg-muted px-2.5 py-1 text-[11px] text-ink-soft"
      style={appear(delay)}
    >
      <I className="h-3 w-3 text-green-700" weight="fill" />
      {text}
    </div>
  );
}

function Toast({ delay, color, text }: { delay: number; color: string; text: string }) {
  return (
    <span
      className="animate-message-in inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-[11px] font-semibold text-white shadow-ap"
      style={appear(delay)}
    >
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      {text}
      <CheckCircle className="h-3.5 w-3.5 text-green-400" weight="fill" />
    </span>
  );
}

function Status({ final }: { final: boolean }) {
  return (
    <span
      className={cn(
        "rounded-full px-1.5 py-0.5 text-[9px] font-bold transition-colors duration-500",
        final ? "bg-emerald-50 text-emerald-700" : "bg-muted text-ink-faint",
      )}
    >
      {final ? "Final" : "Draft"}
    </span>
  );
}

function DemoCard({ delay, chip, title, lines, final }: { delay: number; chip: string; title: string; lines: string[]; final: boolean }) {
  return (
    <div className="animate-message-in rounded-lg border border-line bg-card p-2.5 shadow-sm md:p-3" style={appear(delay)}>
      <div className="flex items-center justify-between gap-1">
        <span className="rounded bg-brand/10 px-1 py-0.5 text-[9px] font-bold uppercase tracking-wider text-brand">{chip}</span>
        <Status final={final} />
      </div>
      <p className="mt-1.5 line-clamp-2 text-[11px] font-bold leading-snug text-ink md:text-xs">{title}</p>
      <p className="mt-1 hidden text-[10px] leading-snug text-ink-faint md:block">{lines[0]}</p>
      <p className="mt-2 flex items-center gap-1 text-[9px] text-ink-faint">
        <Sparkle className="h-2.5 w-2.5 text-brand" weight="fill" /> Agent · just now
      </p>
    </div>
  );
}

function DemoVideoCard({ delay, final }: { delay: number; final: boolean }) {
  return (
    <div className="animate-message-in rounded-lg border border-line bg-card p-2.5 shadow-sm md:p-3" style={appear(delay)}>
      <div className="flex items-center justify-between gap-1">
        <span className="rounded bg-brand/10 px-1 py-0.5 text-[9px] font-bold uppercase tracking-wider text-brand">Video</span>
        <Status final={final} />
      </div>
      <div
        className="relative mx-auto mt-1.5 aspect-[9/16] w-[46%] overflow-hidden rounded-md md:w-[40%]"
        style={{ background: "radial-gradient(80% 60% at 70% 20%, rgba(192,39,45,.7), #0b0b12 70%)" }}
      >
        <span className="ap-kinetic absolute inset-x-1 top-1/2 -translate-y-1/2 text-center text-[9px] font-extrabold leading-tight text-white md:text-[10px]">
          <span>Afterglow</span>
          <span>June 12</span>
        </span>
        <span className="ap-kinetic-bar absolute bottom-1.5 left-1.5 right-1.5 h-0.5 origin-left rounded bg-brand" />
      </div>
    </div>
  );
}
