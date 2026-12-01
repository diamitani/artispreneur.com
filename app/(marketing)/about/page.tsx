import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  CheckCircle,
  LockKey,
  ShieldCheck,
  Sparkle,
} from "@phosphor-icons/react/dist/ssr";
import { BRAND } from "@/lib/brand";
import { getSkills } from "@/lib/skills/catalog";
import { getCourses } from "@/lib/content";
import { CONTRACT_COUNT } from "@/lib/contracts/library";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "About · Art Means Business",
  description:
    "Artispreneur's mission, brand values, and security architecture for independent music entrepreneurs and labels.",
  path: "/about",
});

const SECURITY_PILLARS = [
  {
    title: "User-scoped Postgres RLS",
    body: "Every workspace, artist record, contract, and audio track is bound to the verified Supabase user UUID with Row-Level Security.",
  },
  {
    title: "AES-256-GCM BYOK encryption",
    body: "Bring your own AI provider keys safely. Keys are encrypted at rest and never returned in plaintext to client bundles.",
  },
  {
    title: "Calibrated Truth Guard",
    body: "Creative freedom for lyrics and storytelling, zero tolerance for hallucinating recipient emails, venue addresses, dates, or splits.",
  },
  {
    title: "Human-in-the-loop approvals",
    body: "Outward actions through Composio (Gmail, Calendar, Drive) pause in an approval queue until you explicitly click Approve.",
  },
];

export default function AboutPage() {
  const skillCount = getSkills().length;
  const courseCount = getCourses().length;

  return (
    <div className="bg-white text-ink">
      {/* Header */}
      <section className="border-b border-line bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="ap-eyebrow">{BRAND.tagline}</p>
            <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-6xl">
              Empowering artists to run real businesses.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-ink-soft">
              {BRAND.positioning}
            </p>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { value: `${skillCount}+`, label: "music business playbooks" },
              { value: `${courseCount}`, label: "Academy courses" },
              { value: `${CONTRACT_COUNT}`, label: "Music contract templates" },
              { value: DIRECTORY_TOTAL_LABEL, label: "Industry directory entries" },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-line bg-muted/35 p-5">
                <p className="font-display text-3xl font-bold text-ink">{s.value}</p>
                <p className="mt-1 text-xs font-medium text-ink-soft">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Brand Values */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">
              Five principles behind every deliverable.
            </h2>
            <p className="mt-3 text-base text-ink-soft">
              Every output produced by Artie or a specialist music business skill is evaluated against our five-question quality standard.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {BRAND.values.map((val, idx) => (
              <article
                key={val.name}
                className="rounded-2xl border border-line bg-white p-6 shadow-ap"
              >
                <span className="text-xs font-bold tracking-[0.14em] text-brand">
                  0{idx + 1}
                </span>
                <h3 className="mt-2 font-display text-2xl font-bold text-ink">
                  {val.name}
                </h3>
                <p className="mt-1 text-sm font-semibold text-ink-soft">{val.line}</p>
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">{val.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Trust & Security */}
      <section id="security" className="scroll-mt-20 border-t border-line bg-muted/30 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bfe3cb] bg-[#effaf2] px-3 py-1 text-xs font-bold text-success">
              <ShieldCheck className="h-3.5 w-3.5" weight="fill" />
              Trust &amp; Security
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
              Your catalog and contracts deserve serious protection.
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {SECURITY_PILLARS.map((pillar) => (
              <div key={pillar.title} className="rounded-2xl border border-line bg-white p-6">
                <div className="flex items-center gap-2 text-ink">
                  <LockKey className="h-5 w-5 text-brand" weight="duotone" />
                  <h3 className="font-display text-xl font-bold">{pillar.title}</h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{pillar.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-white p-6 sm:p-8">
            <div>
              <p className="font-display text-2xl font-bold text-ink">
                Ready to organize your music business?
              </p>
              <p className="mt-1 text-sm text-ink-soft">
                Start free in under 3 minutes with no card required.
              </p>
            </div>
            <div className="flex gap-3">
              <Link
                href="/intake"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-deep"
              >
                Get started <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/product"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-white px-6 text-sm font-semibold text-ink hover:border-ink/40"
              >
                Explore product
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
