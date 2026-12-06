import Link from "next/link";
import {
  ArrowRight,
  CheckCircle,
  CursorClick,
  FileMagnifyingGlass,
  IdentificationBadge,
  MagnifyingGlass,
  MapPin,
  MusicNotes,
  UserPlus,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { SectionIntro } from "./visuals";

/**
 * The "Find missing royalties" artist journey:
 * Discover -> Get started -> Take action -> Output.
 * Every link goes to a real page. No numbers or results are shown, because
 * the audit is built from each artist's own songs.
 */

type Node = {
  title: string;
  body: string;
  icon: Icon;
  href?: string;
  badge?: string;
};

type Phase = {
  label: string;
  /** Tailwind classes for the phase bar. */
  bar: string;
  nodes: Node[];
};

const PHASES: Phase[] = [
  {
    label: "Discover",
    bar: "bg-[#1a1a1a] text-white",
    nodes: [
      { title: "Know your rights", body: "A quick look at what your songs may be missing.", icon: CursorClick },
      { title: "Explore your options", body: "Start on this page, no account needed to look around.", icon: MapPin, badge: "You are here" },
    ],
  },
  {
    label: "Get started",
    bar: "bg-[#2a2a2a] text-white",
    nodes: [
      {
        title: "Sign up",
        body: "Create a free account. It saves your artist record.",
        icon: UserPlus,
        href: "/signup?next=/intake",
      },
      {
        title: "Register with a PRO",
        body: "Join ASCAP or BMI as a writer. Artie plans it; you confirm.",
        icon: IdentificationBadge,
        href: "/services/register-with-pro",
        badge: "Artie guides you",
      },
      {
        title: "Register your tracks",
        body: "Every song, with splits that total 100%.",
        icon: MusicNotes,
        href: "/services/register-tracks-with-pro",
        badge: "Artie guides you",
      },
    ],
  },
  {
    label: "Take action",
    bar: "bg-brand text-white",
    nodes: [
      {
        title: "Find missing royalties",
        body: "Review your registration checklist for your PRO, The MLC and SoundExchange.",
        icon: MagnifyingGlass,
        href: "/services/claim-tracks-with-pro",
      },
    ],
  },
  {
    label: "Output",
    bar: "bg-gold text-[#0b3d36]",
    nodes: [
      {
        title: "Royalty readiness checklist",
        body: "A checklist based on your answers, with official links and suggested next steps.",
        icon: FileMagnifyingGlass,
        href: "/royalty-check",
      },
    ],
  },
];

const COL_SPAN: Record<number, string> = { 1: "lg:col-span-1", 2: "lg:col-span-2", 3: "lg:col-span-3" };

function NodeCard({ node, index, phase }: { node: Node; index: number; phase: Phase }) {
  const inner = (
    <>
      <div className="flex items-center justify-between">
        <span
          className={cn(
            "grid h-9 w-9 place-items-center rounded-xl",
            phase.label === "Output" ? "bg-gold text-[#0b3d36]" : "bg-[color:var(--hv-cream-2)] text-brand",
          )}
        >
          <node.icon className="h-5 w-5" weight="duotone" />
        </span>
        <span className="font-mono text-[11px] tracking-[0.18em] text-[color:var(--hv-ink-soft)]">
          {String(index).padStart(2, "0")}
        </span>
      </div>
      <h3 className="mt-4 font-display text-xl leading-tight text-[color:var(--hv-ink)]">{node.title}</h3>
      <p className="mt-1.5 text-[13px] leading-snug text-[color:var(--hv-ink-soft)]">{node.body}</p>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
        {node.badge ? (
          <span className="rounded-full bg-[color:var(--hv-cream-2)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[color:var(--hv-ink)]">
            {node.badge}
          </span>
        ) : null}
        {node.href ? (
          <span className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-brand">
            Open <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        ) : null}
      </div>
    </>
  );
  const cls =
    "group flex h-full flex-col rounded-[20px] border border-[color:var(--hv-line)] bg-[color:var(--hv-card)] p-4";
  return node.href ? (
    <Link href={node.href} className={cn(cls, "transition-transform hover:-translate-y-1 hover:border-brand/40")}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export function RoyaltyJourney() {
  // Running step numbers across phases.
  let n = 0;
  const numbered = PHASES.map((phase) => ({
    phase,
    nodes: phase.nodes.map((node) => ({ node, index: ++n })),
  }));

  return (
    <section id="missing-royalties" className="scroll-mt-24 py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionIntro
          chip="Find missing royalties"
          title="From first click to"
          accent="your claim plan."
          body="Understand the main royalty streams, review what you have registered, and prepare your next steps. This checklist uses your answers plus a live ISRC lookup in the public MusicBrainz database. PRO, MLC and SoundExchange records are checked by hand, and it never confirms money owed."
        />

        {/* Desktop: the journey as one timeline. */}
        <div className="mt-14 hidden grid-cols-7 gap-3 lg:grid">
          {numbered.map(({ phase, nodes }) => (
            <div
              key={phase.label}
              className={cn(
                "grid h-12 place-items-center rounded-2xl text-sm font-semibold",
                COL_SPAN[nodes.length],
                phase.bar,
              )}
            >
              {phase.label}
            </div>
          ))}
          {numbered.flatMap(({ phase, nodes }) =>
            nodes.map(({ node, index }) => (
              <div key={node.title} className="min-h-[210px]">
                <NodeCard node={node} index={index} phase={phase} />
              </div>
            )),
          )}
          <div className="col-span-7 mt-1 flex items-center" aria-hidden="true">
            <div className="h-0.5 flex-1 rounded-full bg-[color:var(--hv-line)]" />
            <ArrowRight className="-ml-1 h-4 w-4 text-[color:var(--hv-ink-soft)]" weight="bold" />
          </div>
        </div>

        {/* Mobile and tablet: the same journey as a vertical list. */}
        <div className="mt-12 space-y-8 lg:hidden">
          {numbered.map(({ phase, nodes }) => (
            <div key={phase.label}>
              <p className={cn("inline-flex rounded-full px-4 py-1.5 text-sm font-semibold", phase.bar)}>{phase.label}</p>
              <ol className="mt-3 grid gap-3 sm:grid-cols-2">
                {nodes.map(({ node, index }) => (
                  <li key={node.title}>
                    <NodeCard node={node} index={index} phase={phase} />
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>

        {/* What you get + next step. */}
        <div className="mt-10 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="hv-glow relative overflow-hidden rounded-[28px] p-5 sm:p-7">
            <div className="hv-glass rounded-2xl p-5 sm:p-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">What you get</p>
              <h3 className="mt-2 font-display text-3xl leading-tight text-[color:var(--hv-ink)]">Your Royalty readiness checklist</h3>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[color:var(--hv-ink-soft)] sm:text-base">
                A song-by-song report on what&apos;s found, missing, wrong, or not yet checked, with a step-by-step action plan to claim what&apos;s yours.
              </p>
              <ul className="mt-4 grid gap-2 text-sm text-[color:var(--hv-ink)] sm:grid-cols-2">
                {[
                  "Built from the songs you tell us about",
                  "ISRCs verified live on MusicBrainz",
                  "Estimates are always labeled",
                  "Nothing is filed without your OK",
                ].map((p) => (
                  <li key={p} className="flex items-start gap-2">
                    <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" weight="fill" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-[28px] bg-[color:var(--hv-espresso)] p-6 text-white sm:p-7">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">Your next step</p>
              <p className="mt-3 font-display text-2xl leading-snug">
                Sign up, register with a PRO, register your tracks, then run the audit.
              </p>
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
              <Link
                href="/royalty-check"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-deep"
              >
                Start my royalty check <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/signup?next=/intake"
                className="inline-flex h-12 items-center justify-center rounded-full border border-white/25 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Create free account
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
