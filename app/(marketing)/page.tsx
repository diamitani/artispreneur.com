import type { CSSProperties } from "react";
import { DM_Sans } from "next/font/google";
import Link from "next/link";
import {
  ArrowRight,
  Buildings,
  CheckCircle,
  Compass,
  Disc,
  Lightning,
  LockKey,
  MicrophoneStage,
  MusicNotes,
  PaperPlaneTilt,
  Radio,
  ShieldCheck,
  Sparkle,
  VinylRecord,
} from "@phosphor-icons/react/dist/ssr";
import { TAGLINE, getCourses } from "@/lib/content";
import { ALL_ACCESS_PRICE_CENTS, LABEL_PRICE_CENTS, PRO_PRICE_CENTS } from "@/lib/products";
import { INTEGRATIONS } from "@/lib/integrations";
import { formatPrice } from "@/components/billing/format";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { getSkill, getSkills } from "@/lib/skills/catalog";
import { HeroCommandConsole } from "@/components/marketing/HeroCommandConsole";
import {
  InteractiveDeliverableLab,
  LandingFaqAccordion,
  RoyaltyAndReadinessAudit,
  StickyConversionBar,
} from "@/components/marketing/ConversionEngines";
import { InlinePricingSection } from "@/components/marketing/InlinePricingSection";
import {
  LiveArtieAssistantPanel,
  ProductTabsShowcase,
} from "@/components/marketing/ProductTabsShowcase";
import { VsChatGptMatrix } from "@/components/marketing/VsChatGptMatrix";
import {
  AcademyStrip,
  CapabilityBand,
  HeroSeal,
  ProductShowcase,
  ToolsTodayStrip,
  type AcademyCourseItem,
  type CoreProduct,
} from "@/components/marketing/HomepageCentred";

/**
 * Centred homepage port (2026-11-18): white, red/gold, DM Sans body copy,
 * centred 1120px column, real logo artwork. Live hero copy and every
 * working homepage tool are kept; only the layout is new.
 */
const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const ECOSYSTEM_MARKS = [
  { name: "Spotify", icon: MusicNotes },
  { name: "Apple Music", icon: Disc },
  { name: "YouTube", icon: Radio },
  { name: "SoundCloud", icon: VinylRecord },
  { name: "Live Venues", icon: MicrophoneStage },
  { name: "PRO & Sync", icon: Compass },
];

const PROBLEMS = [
  {
    n: "01",
    title: "Scattered tools, missed deals",
    body: "Bios live in Notes, split sheets hide in old threads, and booking contacts sit in spreadsheets nobody updates.",
    tags: ["Docs", "PRO Portals", "Spreadsheets", "Inbox", "DAW"],
  },
  {
    n: "02",
    title: "Hours burned on manual admin",
    body: "Rewriting pitches, formatting press kits, and chasing collaborator splits steals studio time every single week.",
    tags: ["EPKs", "Split Sheets", "Venue Pitches", "Rollout"],
  },
  {
    n: "03",
    title: "Stranded royalties and rights",
    body: "Missing ISRCs, unregistered PRO splits, and unclaimed neighboring rights quietly leave revenue on the table.",
    tags: ["ISRCs", "ASCAP / BMI", "The MLC", "Clearances"],
  },
];

const PIPELINE_STEPS = [
  {
    n: "01",
    title: "Artist Intake",
    body: "Capture your sound, catalog, and collaborators once in your private record.",
    status: "Saved to Vault",
  },
  {
    n: "02",
    title: "PAL Compilation",
    body: "Your request compiles into verified objectives with Calibrated Truth rules.",
    status: "W = 1.00 Checked",
  },
  {
    n: "03",
    title: "ROSTR Execution",
    body: "Activated skills draft EPKs, split sheets, budgets, and pitch sequences.",
    status: "Parallel DAG",
  },
  {
    n: "04",
    title: "Human Approval",
    body: "Nothing sends, posts, or signs without your explicit Approve click.",
    status: "Approval Gated",
  },
  {
    n: "05",
    title: "Vault & Composio Sync",
    body: "Finished assets save to your workspace and sync to Gmail, Drive, and Calendar.",
    status: "Synced",
  },
];

/** The eight core products, sourced live from the skill catalog. */
const CORE_PRODUCT_SLUGS = [
  "create-an-epk",
  "create-split-sheet-agreement",
  "upload-track-to-catalogue",
  "register-with-pro",
  "get-ein",
  "create-llc",
  "track-royalties-on-dsps",
  "release-music-with-dsp",
] as const;

export default function MarketingHome() {
  const skills = getSkills();
  const skillCount = skills.length;
  const courses = getCourses();
  const courseCount = courses.length;
  const allAccess = formatPrice(ALL_ACCESS_PRICE_CENTS);
  const pro = formatPrice(PRO_PRICE_CENTS);
  const label = formatPrice(LABEL_PRICE_CENTS);

  // Homepage rule (Patrick, 2026-11-18): no "goal" mentions on the
  // user-facing homepage — the Goal Setting skill stays live at
  // /services/artist-goals, but it is not previewed here, so the word
  // never reaches the served homepage HTML (incl. the RSC payload).
  const previewSkills = skills
    .filter((s) => s.slug !== "artist-goals")
    .map((s) => ({
      slug: s.slug,
      name: s.name,
      desk: s.desk,
      category: s.category,
      tagline: s.tagline,
    }));

  const coreProducts: CoreProduct[] = CORE_PRODUCT_SLUGS.map((slug) => {
    const skill = getSkill(slug);
    if (!skill) throw new Error(`Homepage core product missing from skill catalog: ${slug}`);
    return {
      slug: skill.slug,
      name: skill.name,
      tagline: skill.tagline,
      category: skill.category,
    };
  });

  const academyCourses: AcademyCourseItem[] = courses.slice(0, 6).map((c) => ({
    slug: c.slug,
    title: c.title,
    category: c.category,
    excerpt: c.excerpt,
    module_count: c.module_count,
  }));

  /** ChatGPT plugin + Claude connector as small link cards to /developers. */
  const aiAppIntegrations = INTEGRATIONS.filter(
    (integration) => integration.id === "chatgpt" || integration.id === "claude",
  );

  return (
    <div
      className={`bg-white text-ink ${dmSans.variable}`}
      style={
        {
          "--font-sans":
            "var(--font-dm-sans), 'Plus Jakarta Sans', Inter, Arial, sans-serif",
        } as CSSProperties
      }
    >
      {/* 1. Centred hero: laurel seal + black pill + live hero copy */}
      <section className="relative overflow-hidden bg-white pb-16 pt-10 md:pt-14 lg:pb-24">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px]"
          style={{
            background:
              "radial-gradient(900px 360px at 50% -80px, rgb(245 193 0 / 0.14), transparent 70%), radial-gradient(700px 320px at 82% 40px, rgb(192 39 45 / 0.08), transparent 70%)",
          }}
          aria-hidden="true"
        />

        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <HeroSeal />

            <p className="mt-6 inline-flex items-center rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-white">
              Your label workspace &amp; your agent
            </p>

            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-6xl lg:text-[4.25rem]">
              Your music business,{" "}
              <span className="italic font-semibold leading-[1.1] pb-1 text-brand">
                finally under control.
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
              Build your press kit, lock 100% splits, register royalties, and run label rosters from one AI workspace.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/intake"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-brand px-7 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
              >
                Start free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/#pricing"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-line bg-white px-7 text-sm font-semibold text-ink transition-colors hover:border-ink"
              >
                See plans ({allAccess}/mo)
              </Link>
            </div>

            <Link
              href="/product"
              className="mt-6 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-medium text-ink-soft shadow-sm transition-colors hover:border-brand/40 hover:text-ink"
            >
              <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                NEW
              </span>
              <span>ROSTR Agent OS &amp; {skillCount} music business skills</span>
              <ArrowRight className="h-3.5 w-3.5 text-brand" />
            </Link>
          </div>

          <HeroCommandConsole
            skillCount={skillCount}
            directoryLabel={DIRECTORY_TOTAL_LABEL}
          />
        </div>
      </section>

      {/* 2. Ecosystem Strip */}
      <section className="border-y border-line bg-muted/30 py-10">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <p className="text-center text-sm font-medium text-ink-soft">
            Built for independent artists, producers, managers, and modern music teams.
          </p>
          <div className="mt-6 grid grid-cols-3 gap-6 sm:grid-cols-6">
            {ECOSYSTEM_MARKS.map((mark) => (
              <div
                key={mark.name}
                className="flex items-center justify-center gap-2 text-ink-faint"
                aria-label={mark.name}
              >
                <mark.icon className="h-5 w-5 text-ink-soft" weight="duotone" aria-hidden="true" />
                <span className="text-sm font-semibold tracking-tight text-ink-soft">
                  {mark.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Tools you can use today */}
      <ToolsTodayStrip />

      {/* 4. Workflows | Skills | Agents | OS */}
      <CapabilityBand skillCount={skillCount} />

      {/* 5. Problem Agitation (01 / 02 / 03) */}
      <section className="py-20 lg:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="ap-eyebrow">The problem</p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">
              Great music stalls when the business side is improvised.
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {PROBLEMS.map((p) => (
              <article
                key={p.n}
                className="flex flex-col justify-between rounded-[20px] border border-line bg-muted/35 p-7 transition-colors hover:border-brand/40"
              >
                <div>
                  <span className="text-xs font-bold tracking-[0.16em] text-ink-faint">
                    {p.n}
                  </span>
                  <h3 className="mt-3 font-display text-2xl font-bold text-ink">
                    {p.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">
                    {p.body}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-1.5 border-t border-line pt-4">
                  {p.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-medium text-ink-soft"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Interactive Royalty & Readiness Audit (Lengthy Page Stay + Conversion Hook) */}
      <RoyaltyAndReadinessAudit />

      {/* 7. Workspace & Agent — label workspace + Artie, human approval on sends */}
      <section id="workspace" className="scroll-mt-20 border-y border-line bg-white py-20 lg:py-24">
        <div className="mx-auto grid max-w-[1120px] gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:px-8">
          <div>
            <p className="ap-eyebrow">Your label workspace &amp; your agent</p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">
              Let your AI team handle the busywork.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-soft sm:text-lg">
              Powered by the Vercel AI SDK, Composio OAuth integrations, and Cloudflare Durable Agents for reliable, grounded execution.
            </p>

            <ul className="mt-8 space-y-4">
              {[
                {
                  icon: Sparkle,
                  title: "Sees your record and acts immediately",
                  body: "Never start from a blank chat box. Artie reads your artist record, catalog splits, and active skills automatically.",
                },
                {
                  icon: LockKey,
                  title: "Calibrated Truth Guard",
                  body: "Creative freedom for lyrics and bios, strict zero-hallucination verification on emails, venues, dates, and splits.",
                },
                {
                  icon: PaperPlaneTilt,
                  title: "Composio connected apps with approval gates",
                  body: "Connect Gmail, Google Drive, Calendar, and Spotify. Reads run immediately; every send waits for your Approve click.",
                },
              ].map((item) => (
                <li key={item.title} className="flex items-start gap-3.5">
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-line bg-muted/40 text-brand shadow-sm">
                    <item.icon className="h-4 w-4" weight="fill" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-ink">{item.title}</p>
                    <p className="mt-1 text-sm text-ink-soft">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/intake"
                className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white shadow-ap hover:bg-brand-deep"
              >
                Start free roadmap <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/signup?next=/app/rostr"
                className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-6 py-3 text-sm font-semibold text-ink hover:border-ink/40"
              >
                Open ROSTR Console
              </Link>
            </div>
          </div>

          <LiveArtieAssistantPanel />
        </div>
      </section>

      {/* 8. Core products — slideshow + grid + detail sections */}
      <ProductShowcase products={coreProducts} />

      {/* 9. Tabbed Product Walkthrough */}
      <section className="border-t border-line bg-muted/20 py-20 lg:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">
              See your music business clearly.
            </h2>
            <p className="mt-4 text-base text-ink-soft sm:text-lg">
              Switch between independent artist workflows and enterprise label governance in one unified platform.
            </p>
          </div>

          <ProductTabsShowcase />
        </div>
      </section>

      {/* 10. Interactive Deliverable Sandbox (Split Sheets, EPK Variants, Skills) */}
      <InteractiveDeliverableLab skills={previewSkills} />

      {/* 11. The Platform Bento (4-Cell Diverse Grid) */}
      <section className="py-20 lg:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">
              One operating system. Every music workflow.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-soft sm:text-lg">
              Built for solo independents on day one, ready to scale into multi-artist label and agency operations.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {/* Cell 1: Brand Red */}
            <article className="flex flex-col justify-between rounded-[24px] bg-brand p-8 text-white shadow-ap-lg">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                  <Lightning className="h-3.5 w-3.5" weight="fill" />
                  ROSTR Skill Runtime
                </span>
                <h3 className="mt-5 font-display text-2xl font-bold sm:text-3xl">
                  Activate &amp; Run {skillCount}+ Skills
                </h3>
                <p className="mt-2.5 max-w-md text-sm leading-relaxed text-white/90">
                  Toggle specialist playbooks for bios, release plans, booking pitches, or register custom agency workflows directly into your runtime.
                </p>
              </div>
              <div className="mt-8 rounded-2xl bg-white p-5 text-ink">
                <div className="flex items-center justify-between text-xs font-semibold text-ink-faint">
                  <span>Active Runtime Skills</span>
                  <span className="text-success">Synced to Vault</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {["EPK Builder", "Split Sheet", "PRO Setup", "Booking Outreach"].map((s) => (
                    <span
                      key={s}
                      className="rounded-full border border-line bg-muted/50 px-3 py-1 text-xs font-semibold text-ink"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <Link
                  href="/services"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:underline"
                >
                  Explore all skills <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>

            {/* Cell 2: Charcoal + Gold */}
            <article className="flex flex-col justify-between rounded-[24px] bg-ink p-8 text-white shadow-ap-lg">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-gold">
                  <Disc className="h-3.5 w-3.5" weight="fill" />
                  Catana Catalogue Engine
                </span>
                <h3 className="mt-5 font-display text-2xl font-bold sm:text-3xl">
                  Masters, Splits &amp; Rights Ledger
                </h3>
                <p className="mt-2.5 max-w-md text-sm leading-relaxed text-white/80">
                  Ingest audio or DSP links, enforce dual 100.00% Composition and Master pools, and generate pre-filled agreements from 30 templates.
                </p>
              </div>
              <div className="mt-8 rounded-2xl border border-white/15 bg-white/5 p-5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-white/80">Composition Pool</span>
                  <span className="font-display text-lg font-bold text-gold">100.00%</span>
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2.5 text-sm">
                  <span className="text-white/80">Sound Recording Pool</span>
                  <span className="font-display text-lg font-bold text-gold">100.00%</span>
                </div>
                <Link
                  href="/contracts"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-gold hover:underline"
                >
                  Open contract library <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>

            {/* Cell 3: Parchment */}
            <article className="flex flex-col justify-between rounded-[24px] border border-line bg-parchment p-8 text-ink">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f1dc8a] bg-gold-soft px-3 py-1 text-xs font-semibold text-gold-ink">
                  <ShieldCheck className="h-3.5 w-3.5" weight="fill" />
                  Get Official &amp; Royalties
                </span>
                <h3 className="mt-5 font-display text-2xl font-bold sm:text-3xl">
                  Formation, Banking &amp; PRO Setup
                </h3>
                <p className="mt-2.5 max-w-md text-sm leading-relaxed text-ink-soft">
                  Guided IRS EIN ($0), state LLC steps, ASCAP/BMI registration, and unclaimed royalty checks without middleman markups.
                </p>
              </div>
              <div className="mt-8 rounded-2xl border border-line bg-white p-5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-ink">Federal EIN + PRO Path</span>
                  <span className="text-brand">Under $100 Software</span>
                </div>
                <Link
                  href="/official"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:underline"
                >
                  Start official setup <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>

            {/* Cell 4: Enterprise White */}
            <article className="flex flex-col justify-between rounded-[24px] border border-line bg-white p-8 text-ink shadow-ap">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-muted px-3 py-1 text-xs font-semibold text-ink">
                  <Buildings className="h-3.5 w-3.5 text-brand" weight="fill" />
                  Enterprise &amp; Agency Layer
                </span>
                <h3 className="mt-5 font-display text-2xl font-bold sm:text-3xl">
                  Multi-Artist Roster Workspaces
                </h3>
                <p className="mt-2.5 max-w-md text-sm leading-relaxed text-ink-soft">
                  Give every artist on your roster an isolated Supabase workspace while managers oversee deliverables, seats, and Cloudflare edge tasks.
                </p>
              </div>
              <div className="mt-8 rounded-2xl border border-line bg-muted/40 p-5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-ink">Label &amp; Management Seats</span>
                  <span className="text-brand">{label}/mo per artist</span>
                </div>
                <Link
                  href="/solutions#enterprise"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:underline"
                >
                  Explore Enterprise layer <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 12. Artispreneur vs Generic ChatGPT Comparison Matrix */}
      <section className="bg-muted/20 py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <VsChatGptMatrix />
        </div>
      </section>

      {/* 13. On-Page Pricing & Direct Stripe Checkout Conversion Section */}
      <InlinePricingSection
        allAccessPrice={allAccess}
        labelPrice={label}
        skillCount={skillCount}
        courseCount={courseCount}
        directoryLabel={DIRECTORY_TOTAL_LABEL}
      />

      {/* 14. 5-Step Automation Pipeline */}
      <section className="border-t border-line bg-muted/25 py-20 lg:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">
              From idea to verified asset, automatically.
            </h2>
            <p className="mt-4 text-base text-ink-soft">
              Every action runs through deterministic checks and saves directly to your private backend workspace.
            </p>
          </div>

          <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {PIPELINE_STEPS.map((step) => (
              <li
                key={step.n}
                className="flex flex-col justify-between rounded-2xl border border-line bg-white p-5 shadow-ap"
              >
                <div>
                  <span className="font-display text-3xl font-bold text-gold-ink">
                    {step.n}
                  </span>
                  <h3 className="mt-3 font-display text-lg font-bold text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                    {step.body}
                  </p>
                </div>
                <span className="mt-5 inline-flex w-fit items-center gap-1 rounded-full border border-line bg-muted/60 px-2.5 py-1 text-[11px] font-semibold text-ink">
                  <CheckCircle className="h-3.5 w-3.5 text-success" weight="fill" />
                  {step.status}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 15. Where Artispreneur lives — ChatGPT plugin + Claude connector */}
      <section className="border-t border-line bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="ap-eyebrow">Use it where you already work</p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">
              Artispreneur lives inside ChatGPT and Claude.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-soft sm:text-lg">
              Add Artispreneur to the AI app you already use. Free, no
              Artispreneur account needed.
            </p>
          </div>

          <div className="mx-auto mt-12 grid max-w-2xl gap-6 sm:grid-cols-2">
            {aiAppIntegrations.map((integration) => (
              <Link
                key={integration.id}
                href="/developers"
                className="group flex items-start justify-between gap-4 rounded-[20px] border border-line bg-muted/35 p-6 transition-colors hover:border-brand/50 hover:bg-white"
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-ink">
                    <CheckCircle className="h-3.5 w-3.5 text-success" weight="fill" />
                    {integration.statusLabel}
                  </span>
                  <h3 className="mt-3 font-display text-2xl font-bold text-ink group-hover:text-brand">
                    {integration.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                    {integration.body}
                  </p>
                </div>
                <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
              </Link>
            ))}
          </div>

          <p className="mt-8 text-center text-sm text-ink-soft">
            Setup steps for every app on the{" "}
            <Link href="/developers" className="font-semibold text-brand hover:underline">
              developers page
            </Link>
            .
          </p>
        </div>
      </section>

      {/* 16. Academy */}
      <AcademyStrip courses={academyCourses} courseCount={courseCount} />

      {/* 17. Objection-Crushing FAQ Accordion */}
      <LandingFaqAccordion />

      {/* 18. Closing Conversion Block */}
      <section className="border-t border-line bg-parchment py-20 lg:py-24">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <p className="ap-eyebrow">{TAGLINE}</p>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">
            Build a music business that works as hard as you do.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
            Start free with your artist record and guided setup. Upgrade to All-Access ({allAccess}/mo), Pro ({pro}/mo), or Label ({label}/mo per artist) whenever your roster grows.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/intake"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-brand px-7 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
            >
              Start free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/solutions#enterprise"
              className="inline-flex h-12 items-center gap-2 rounded-full border border-line bg-white px-7 text-sm font-semibold text-ink transition-colors hover:border-ink/40"
            >
              Enterprise &amp; Labels
            </Link>
          </div>
        </div>
      </section>

      {/* 19. Sticky Scroll Conversion Bar */}
      <StickyConversionBar />
    </div>
  );
}
