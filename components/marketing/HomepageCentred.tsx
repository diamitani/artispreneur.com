"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowLeft,
  Buildings,
  ChartLineUp,
  CheckCircle,
  Disc,
  FileText,
  GraduationCap,
  IdentificationCard,
  Lightning,
  Robot,
  RocketLaunch,
  Scales,
  ShieldCheck,
  SquaresFour,
  GitBranch,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Shared types (serializable props from the server homepage)          */
/* ------------------------------------------------------------------ */

export interface CoreProduct {
  slug: string;
  name: string;
  tagline: string;
  category: string;
}

export interface AcademyCourseItem {
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  module_count: number;
}

/* ------------------------------------------------------------------ */
/* 1. "Tools you can use today" strip                                 */
/* ------------------------------------------------------------------ */

const TOOLS_TODAY = [
  {
    label: "EPK Builder",
    href: "/services/create-an-epk",
    icon: FileText,
    blurb: "A press kit tuned to the reader",
  },
  {
    label: "Split sheets",
    href: "/split-sheets",
    icon: Scales,
    blurb: "Dual-pool splits, locked at 100%",
  },
  {
    label: "Royalty check",
    href: "/royalty-check",
    icon: ChartLineUp,
    blurb: "See what may be waiting for you",
  },
  {
    label: "Get official",
    href: "/official",
    icon: ShieldCheck,
    blurb: "EIN, LLC, bank, and PRO setup",
  },
  {
    label: "Catalogue",
    href: "/catalog",
    icon: Disc,
    blurb: "Masters, metadata, and rights",
  },
  {
    label: "Academy",
    href: "/academy",
    icon: GraduationCap,
    blurb: "Courses on the business side",
  },
];

export function ToolsTodayStrip() {
  return (
    <section aria-label="Tools you can use today" className="py-10">
      <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
        <p className="text-center text-xs font-bold uppercase tracking-[0.16em] text-ink-faint">
          Tools you can use today
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {TOOLS_TODAY.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="group flex flex-col items-center rounded-2xl border border-line bg-white px-3 py-5 text-center shadow-ap-sm transition-colors hover:border-brand/50"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-muted text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                <tool.icon className="h-5 w-5" weight="duotone" aria-hidden="true" />
              </span>
              <span className="mt-3 text-sm font-bold text-ink">{tool.label}</span>
              <span className="mt-1 text-[11px] leading-snug text-ink-soft">
                {tool.blurb}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Four-column band — Workflows | Skills | Agents | OS              */
/* ------------------------------------------------------------------ */

export function CapabilityBand({ skillCount }: { skillCount: number }) {
  const cells = [
    {
      icon: GitBranch,
      title: "Workflows",
      body: "Intake, draft, human approval, vault. Every job runs the same checked path — and nothing sends, posts, or signs without your Approve click.",
    },
    {
      icon: Lightning,
      title: "Skills",
      body: `${skillCount} ROSTR skills on demand — bios, contracts, booking, release plans — plus your own custom skills registered into the runtime.`,
    },
    {
      icon: Robot,
      title: "Agents",
      body: "Artie and 7 specialist teams read your artist record and act on it, with a human approval gate on anything that leaves your workspace.",
    },
    {
      icon: SquaresFour,
      title: "OS",
      body: "Your label workspace: catalogue, contracts, royalties, and roster in one private workspace that scales from one artist to a full roster.",
    },
  ];
  return (
    <section aria-label="What Artispreneur is" className="py-10">
      <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cells.map((cell) => (
            <article
              key={cell.title}
              className="rounded-[20px] border border-line bg-white p-6 shadow-ap-sm"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-white">
                <cell.icon className="h-5 w-5" weight="fill" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-display text-xl font-bold text-ink">
                {cell.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{cell.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Core products — auto-advancing slideshow + grid + detail sections */
/* ------------------------------------------------------------------ */

const PRODUCT_ICONS: Record<string, typeof FileText> = {
  "create-an-epk": FileText,
  "create-split-sheet-agreement": Scales,
  "upload-track-to-catalogue": Disc,
  "register-with-pro": ShieldCheck,
  "get-ein": IdentificationCard,
  "create-llc": Buildings,
  "track-royalties-on-dsps": ChartLineUp,
  "release-music-with-dsp": RocketLaunch,
};

/**
 * "Inside this page" details, written from the repo's own copy: the
 * ProductTabsShowcase tabs, the EPK variant switcher, the bento cells,
 * and the marketplace blurbs in lib/products.ts. No invented numbers.
 */
const PRODUCT_DETAILS: Record<string, string[]> = {
  "create-an-epk": [
    "Booking, press, and brand variants from one artist record",
    "Web EPK plus a downloadable 3-page PDF",
    "Focus track, links, photos, and tech rider stub",
    "Built only from facts you supplied — nothing invented",
  ],
  "create-split-sheet-agreement": [
    "Separate Composition (100%) and Sound Recording (100%) pools",
    "Pre-filled agreement generated from your live metadata",
    "Producer agreements from the same split data",
    "Saved to your private Vault as a signed PDF",
  ],
  "upload-track-to-catalogue": [
    "BPM, key, ISRC, and SHA-256 hash parsed on ingest",
    "Every track logged once, reused by every other tool",
    "Metadata cleaned and tagged for DSPs and sync",
    "Feeds the split-sheet and royalty tools automatically",
  ],
  "register-with-pro": [
    "ASCAP, BMI, or SESAC — writer and publisher",
    "Track registration so royalties can find you",
    "Unclaimed royalties checked across The MLC and SoundExchange",
    "Step by step, with no middleman markup",
  ],
  "get-ein": [
    "Federal EIN — the IRS charges nothing for it",
    "Step-by-step walkthrough with your record pre-filled",
    "Pairs with the LLC checklist and bank setup",
    "The first step to getting paid as a business",
  ],
  "create-llc": [
    "State filing steps in order, state fees only",
    "Separates your music money from your personal money",
    "Unlocks the business bank account checklist",
    "EIN and PRO setup follow from the same record",
  ],
  "track-royalties-on-dsps": [
    "Royalties tracked across every streaming platform",
    "MLC and SoundExchange claims checked",
    "Readiness score shows what is still exposed",
    "Every stream matched back to your catalogue",
  ],
  "release-music-with-dsp": [
    "Rollout plan that works backward from drop day",
    "Distribution readiness checked before you upload",
    "Drop-week checklist that actually ships",
    "DSP profiles live everywhere your fans listen",
  ],
};

const SLIDE_MS = 6000;

export function ProductShowcase({ products }: { products: CoreProduct[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const count = products.length;
  const current = products[active] ?? products[0];

  useEffect(() => {
    if (paused || count < 2) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    timer.current = setInterval(() => {
      setActive((i) => (i + 1) % count);
    }, SLIDE_MS);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [paused, count]);

  const go = (dir: 1 | -1) =>
    setActive((i) => (i + dir + count) % count);

  const CurrentIcon = current ? PRODUCT_ICONS[current.slug] ?? FileText : FileText;
  const details = current ? PRODUCT_DETAILS[current.slug] ?? [] : [];

  return (
    <section id="products" aria-label="Core products" className="scroll-mt-20 py-20 lg:py-24">
      <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="ap-eyebrow">Core products</p>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">
            The tools that run your music business.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink-soft sm:text-lg">
            Eight products, one artist record. Each one drafts from your facts
            and waits for your approval before anything goes out.
          </p>
        </div>

        {/* Slideshow */}
        {current && (
          <div
            className="mt-12 overflow-hidden rounded-[24px] border border-line bg-white shadow-ap-lg"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            <div className="grid gap-0 lg:grid-cols-[1fr_1.1fr]">
              <div className="flex flex-col justify-between bg-ink p-8 text-white sm:p-10">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-gold">
                    <CurrentIcon className="h-3.5 w-3.5" weight="fill" aria-hidden="true" />
                    {current.category}
                  </span>
                  <h3 className="mt-5 font-display text-2xl font-bold sm:text-3xl">
                    {current.name}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-white/80">
                    {current.tagline}
                  </p>
                  <p className="mt-6 text-xs font-bold uppercase tracking-[0.12em] text-white/60">
                    Inside this product
                  </p>
                  <ul className="mt-3 space-y-2.5">
                    {details.map((d) => (
                      <li key={d} className="flex items-start gap-2.5 text-sm text-white/90">
                        <CheckCircle
                          className="mt-0.5 h-4 w-4 shrink-0 text-gold"
                          weight="fill"
                          aria-hidden="true"
                        />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href={`/services/${current.slug}`}
                    className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep"
                  >
                    Open {current.name} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href={`#product-${current.slug}`}
                    className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold text-white hover:border-white/60"
                  >
                    Read the details
                  </Link>
                </div>
              </div>

              <div className="flex flex-col justify-between p-8 sm:p-10">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-faint">
                    Product {active + 1} of {count}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {products.map((p, i) => {
                      const Icon = PRODUCT_ICONS[p.slug] ?? FileText;
                      return (
                        <button
                          key={p.slug}
                          type="button"
                          onClick={() => setActive(i)}
                          aria-label={`Show ${p.name}`}
                          aria-pressed={i === active}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                            i === active
                              ? "border-brand bg-brand text-white"
                              : "border-line bg-muted/40 text-ink-soft hover:border-brand/50 hover:text-ink",
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          {p.name}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-6 text-sm leading-relaxed text-ink-soft">
                    Every product reads the same artist record, so a split you
                    lock in the catalogue shows up in your contracts, your EPK,
                    and your royalty tracker without retyping anything.
                  </p>
                </div>
                <div className="mt-8 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5" role="tablist" aria-label="Products">
                    {products.map((p, i) => (
                      <button
                        key={p.slug}
                        type="button"
                        role="tab"
                        aria-selected={i === active}
                        aria-label={`Go to ${p.name}`}
                        onClick={() => setActive(i)}
                        className={cn(
                          "h-2 rounded-full transition-all",
                          i === active ? "w-8 bg-brand" : "w-2 bg-line hover:bg-ink-faint",
                        )}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => go(-1)}
                      aria-label="Previous product"
                      className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-ink transition-colors hover:border-ink/40"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => go(1)}
                      aria-label="Next product"
                      className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-ink transition-colors hover:border-ink/40"
                    >
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 8-card grid linking to the detail sections */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p) => {
            const Icon = PRODUCT_ICONS[p.slug] ?? FileText;
            return (
              <Link
                key={p.slug}
                href={`#product-${p.slug}`}
                className="group flex flex-col justify-between rounded-[20px] border border-line bg-white p-6 shadow-ap-sm transition-colors hover:border-brand/50"
              >
                <div>
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-muted text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                    <Icon className="h-5 w-5" weight="duotone" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-lg font-bold leading-snug text-ink group-hover:text-brand">
                    {p.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
                    {p.tagline}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand">
                  See details <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>

        {/* Per-product detail sections */}
        <div className="mt-16 space-y-6">
          {products.map((p, i) => {
            const Icon = PRODUCT_ICONS[p.slug] ?? FileText;
            const bullets = PRODUCT_DETAILS[p.slug] ?? [];
            return (
              <article
                key={p.slug}
                id={`product-${p.slug}`}
                className="scroll-mt-24 rounded-[24px] border border-line bg-white p-7 shadow-ap-sm sm:p-9"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand text-white">
                      <Icon className="h-6 w-6" weight="fill" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-faint">
                        Product {i + 1} · {p.category}
                      </p>
                      <h3 className="mt-1 font-display text-2xl font-bold text-ink">
                        {p.name}
                      </h3>
                      <p className="mt-1 max-w-xl text-sm leading-relaxed text-ink-soft">
                        {p.tagline}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/services/${p.slug}`}
                    className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-black"
                  >
                    Open in Workspace <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
                <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                  {bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2.5 text-sm text-ink">
                      <CheckCircle
                        className="mt-0.5 h-4 w-4 shrink-0 text-success"
                        weight="fill"
                        aria-hidden="true"
                      />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Academy strip                                                    */
/* ------------------------------------------------------------------ */

export function AcademyStrip({
  courses,
  courseCount,
}: {
  courses: AcademyCourseItem[];
  courseCount: number;
}) {
  return (
    <section id="academy" aria-label="Academy courses" className="scroll-mt-20 border-t border-line bg-muted/25 py-20 lg:py-24">
      <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="ap-eyebrow">Artispreneur Academy</p>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">
            Learn the business side, one course at a time.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink-soft sm:text-lg">
            Short, practical courses on branding, publishing, booking, legal,
            and finance — taught for working artists, not MBAs.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => (
            <Link
              key={c.slug}
              href={`/academy/${c.slug}`}
              className="group flex flex-col justify-between rounded-[20px] border border-line bg-white p-6 shadow-ap-sm transition-colors hover:border-brand/50"
            >
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-gold-ink">
                  <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                  {c.category}
                </span>
                <h3 className="mt-3 font-display text-xl font-bold leading-snug text-ink group-hover:text-brand">
                  {c.title}
                </h3>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-soft">
                  {c.excerpt}
                </p>
              </div>
              <span className="mt-5 text-xs font-bold text-ink-soft">
                {c.module_count} modules
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/academy"
            className="inline-flex items-center gap-2 rounded-full bg-brand px-7 py-3 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
          >
            Browse all {courseCount} courses <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Hero laurel seal — the real logo artwork, never redrawn          */
/* ------------------------------------------------------------------ */

export function HeroSeal() {
  return (
    <div className="mx-auto grid h-24 w-24 place-items-center rounded-full border-2 border-gold bg-white shadow-ap">
      <Image
        src="/artispreneur-logo.png"
        alt="Artispreneur"
        width={64}
        height={64}
        className="h-16 w-16"
        priority
      />
    </div>
  );
}
