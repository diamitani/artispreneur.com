import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  Buildings,
  CheckCircle,
  Cpu,
  Disc,
  FileText,
  Lightning,
  PaperPlaneTilt,
  ShieldCheck,
} from "@phosphor-icons/react/dist/ssr";
import { getSkills, getSkillCategories } from "@/lib/skills/catalog";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { CONTRACT_COUNT } from "@/lib/contracts/library";
import { getCourses } from "@/lib/content";

export const metadata: Metadata = {
  title: "Product · Artispreneur OS & ROSTR Runtime",
  description:
    "Explore Artispreneur's four core engines: ROSTR Agent OS, Catana Catalogue & Splits, EPK & Outreach Automation, and Composio + Cloudflare Integrations.",
};

const ENGINES = [
  {
    id: "rostr",
    icon: Lightning,
    badge: "ROSTR Agent OS",
    title: "48+ skills that activate, register, and execute.",
    body: "Artie reads your artist record once and routes every job to specialized music-business playbooks. Activate built-in skills or register custom workflows in your workspace.",
    bullets: [
      "PAL compilation and One Must Act (W = 1.00) readiness gates",
      "Calibrated Truth Guard prevents invented emails, venues, and splits",
      "Middle-Out DAG parallelization keeps agent turns fast",
    ],
    href: "/app/rostr",
    cta: "Open ROSTR Console",
  },
  {
    id: "catalogue",
    icon: Disc,
    badge: "Catana Catalogue",
    title: "Dual-pool splits, audio ingestion, and 30 contracts.",
    body: "Upload WAV/MP3 files or DSP links to extract BPM, key, and ISRCs. Composition and Sound Recording pools stay independently balanced at 100.00%.",
    bullets: [
      `${CONTRACT_COUNT} pre-filled music contracts stored privately in your Vault`,
      "SHA-256 audio asset hashing and metadata validation",
      "16-tab Excel master catalogue workbook export",
    ],
    href: "/contracts",
    cta: "Browse contract templates",
  },
  {
    id: "epk",
    icon: FileText,
    badge: "EPK & Outreach",
    title: "Press kits and verified booking outreach.",
    body: `Generate audience-specific web EPKs and 3-page print PDFs. Match venues and playlist curators from ${DIRECTORY_TOTAL_LABEL} real industry contacts.`,
    bullets: [
      "Booking, press, festival, and brand partnership variants",
      "Zero unverified metrics or fabricated press quotes",
      "Syncs with your contacts tracker and submission deadlines",
    ],
    href: "/services/create-an-epk",
    cta: "Try EPK Builder",
  },
  {
    id: "integrations",
    icon: PaperPlaneTilt,
    badge: "Composio + Cloudflare",
    title: "Connected to your real inbox, drive, and edge runtime.",
    body: "Link Gmail, Google Drive, Calendar, Spotify, and Notion through Composio OAuth. Offload heavy background runs to Cloudflare Durable Agents.",
    bullets: [
      "Read actions run immediately for live context",
      "Every outbound send waits for your explicit Approve click",
      "Per-user isolated backend workspaces in Supabase Postgres",
    ],
    href: "/app/connections",
    cta: "View app connections",
  },
];

export default function ProductPage() {
  const skills = getSkills();
  const categories = getSkillCategories();
  const courseCount = getCourses().length;

  return (
    <div className="bg-white text-ink">
      {/* Header */}
      <section className="border-b border-line bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="ap-eyebrow">Platform architecture</p>
            <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-6xl">
              Everything your music business needs in one system.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-ink-soft">
              One connected operating system for independent artists, producers, songwriters, and enterprise label teams.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/intake"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white shadow-ap hover:bg-brand-deep"
              >
                Start free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/services"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-white px-6 text-sm font-semibold text-ink hover:border-ink/40"
              >
                Browse all {skills.length} skills
              </Link>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { value: `${skills.length}`, label: "Registered ROSTR skills" },
              { value: `${categories.length}`, label: "Business departments" },
              { value: `${CONTRACT_COUNT}`, label: "Pre-filled contracts" },
              { value: `${courseCount}`, label: "Academy courses" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-line bg-muted/35 p-5">
                <p className="font-display text-3xl font-bold text-ink">{stat.value}</p>
                <p className="mt-1 text-xs font-medium text-ink-soft">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Four Core Engines */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
          {ENGINES.map((eng, idx) => (
            <div
              key={eng.id}
              id={eng.id}
              className="grid gap-8 rounded-[24px] border border-line bg-white p-7 shadow-ap sm:p-10 lg:grid-cols-[1.2fr_1fr] lg:items-center"
            >
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f1dc8a] bg-gold-soft px-3 py-1 text-xs font-bold text-gold-ink">
                  <eng.icon className="h-3.5 w-3.5" weight="fill" />
                  {eng.badge}
                </span>
                <h2 className="mt-4 font-display text-2xl font-bold text-ink sm:text-4xl">
                  {eng.title}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-ink-soft">
                  {eng.body}
                </p>
                <ul className="mt-5 space-y-2.5">
                  {eng.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2.5 text-sm text-ink">
                      <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" weight="fill" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href={eng.href}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline"
                >
                  {eng.cta} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="rounded-2xl border border-line bg-muted/45 p-6">
                <div className="flex items-center justify-between border-b border-line pb-3">
                  <span className="text-xs font-bold uppercase tracking-[0.12em] text-ink-faint">
                    Module 0{idx + 1}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
                    <ShieldCheck className="h-4 w-4" weight="fill" />
                    Production Live
                  </span>
                </div>
                <div className="mt-4 space-y-3">
                  <div className="rounded-xl border border-line bg-white p-4">
                    <p className="text-xs font-semibold text-ink-faint">Runtime Layer</p>
                    <p className="mt-1 text-sm font-bold text-ink">
                      Vercel AI SDK + ROSTR Harness
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-white p-4">
                    <p className="text-xs font-semibold text-ink-faint">Persistence &amp; Isolation</p>
                    <p className="mt-1 text-sm font-bold text-ink">
                      Supabase Postgres + Row-Level Security
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-white p-4">
                    <p className="text-xs font-semibold text-ink-faint">Edge &amp; App Actions</p>
                    <p className="mt-1 text-sm font-bold text-ink">
                      Cloudflare Durable Agents + Composio OAuth
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Enterprise Callout */}
      <section className="border-t border-line bg-parchment py-16">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-brand">
              <Buildings className="h-5 w-5" weight="fill" />
              <span className="text-xs font-bold uppercase tracking-[0.14em]">
                Enterprise &amp; Agency Layer
              </span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
              Managing multiple artists or a label catalog?
            </h2>
            <p className="mt-2 text-sm text-ink-soft">
              Run isolated workspaces per roster act, customize ROSTR skills, and manage team permissions from one console.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/solutions#enterprise"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-deep"
            >
              View Enterprise solutions
            </Link>
            <Link
              href="/pricing"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-white px-6 text-sm font-semibold text-ink hover:border-ink/40"
            >
              See Label pricing
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
