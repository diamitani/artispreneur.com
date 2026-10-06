import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, ChatText, Handshake, Lightning } from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import AgentSkillsMarketplace from "@/components/marketplace/AgentSkillsMarketplace";
import { PROMPT_COUNT } from "@/lib/prompts";
import { MARKETPLACE_SKILL_COUNT } from "@/lib/products";

export const metadata: Metadata = {
  title: "Marketplace",
  description: "Skills, prompts, courses and services for every part of your music career.",
};

const SHELVES: { icon: Icon; name: string; body: string; href?: string; cta: string }[] = [
  { icon: Lightning, name: "Skills", body: `${MARKETPLACE_SKILL_COUNT} skills that finish one job and save the result. Free for members.`, href: "#skills", cta: "Browse below" },
  { icon: ChatText, name: "Prompts", body: `${PROMPT_COUNT} ready-to-run prompts. Run one with Artie or copy it anywhere.`, href: "/prompts", cta: "Open prompts" },
  { icon: BookOpen, name: "Academy", body: "Courses and lessons that explain how the industry actually works.", href: "/academy", cta: "Open Academy" },
  { icon: Handshake, name: "Services", body: "A human expert for what agents can't do. Request one and we'll set it up.", href: "/app/marketplace/services", cta: "Request a service" },
];

export default function MarketplacePage() {
  return (
    <div className="space-y-8">
      {/* Grand Music Industry Economy Showcase Banner */}
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        <div className="rounded-2xl bg-gradient-to-r from-amber-500/15 via-slate-900 to-indigo-950/30 border border-amber-500/30 p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-xs font-bold uppercase tracking-wider border border-amber-500/30">
              ⚡ Two-Sided Music Economy Live
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
              Hire Vocal Features, Session Musicians, Beat Producers & Book Studios
            </h2>
            <p className="text-xs md:text-sm text-slate-300">
              List your creative fees or hire top-tier talent with direct Stripe Connect payouts, escrow protection, and automated split sheet agreements.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <Link
              href="/marketplace"
              className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs text-center transition shadow-lg shadow-amber-500/20 whitespace-nowrap"
            >
              Explore Grand Economy ↗
            </Link>
            <Link
              href="/connect/services/new"
              className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs text-center transition whitespace-nowrap"
            >
              + List Your Rates
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Marketplace</p>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SHELVES.map((s) => (
            <li key={s.name}>
              <Link href={s.href ?? "#"} className="group flex h-full flex-col rounded-ap border border-line bg-card p-4 shadow-ap transition hover:border-brand/60">
                <s.icon className="h-6 w-6 text-brand" weight="duotone" aria-hidden />
                <span className="mt-2 font-display text-lg font-bold text-ink">{s.name}</span>
                <span className="mt-1 flex-1 text-sm text-ink-soft">{s.body}</span>
                <span className="mt-3 text-sm font-semibold text-brand group-hover:underline">{s.cta}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col gap-3 rounded-ap border border-gold/60 bg-gold-soft/50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-lg font-bold text-ink">Take it with you</p>
            <p className="text-sm text-ink-soft">
              Download every skill and prompt, with ready-made setups for ChatGPT, Claude, Cursor and more.
            </p>
          </div>
          <a
            href="/api/skills/export-all"
            download
            className="inline-flex shrink-0 items-center justify-center rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep"
          >
            Download everything (.zip)
          </a>
        </div>
      </div>
      <div id="skills">
        <AgentSkillsMarketplace
          title="Skills"
          subtitle="Pick a job. The right agent runs it with you and saves the finished work to your workspace."
        />
      </div>
    </div>
  );
}
