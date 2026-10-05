"use client";

import Link from "next/link";
import {
  ShieldCheck,
  Briefcase,
  UsersThree,
  Target,
  Sparkle,
  ArrowRight,
  FileText,
} from "@phosphor-icons/react";

const VALUES = [
  {
    num: "01",
    name: "Quality",
    headline: "Outputs worth putting your name on.",
    desc: "Every EPK, contract, release plan, and campaign is built to a standard an industry insider respects on first read. Label-Grade by default, never a template that looks like a template.",
    icon: ShieldCheck,
  },
  {
    num: "02",
    name: "Professionalism",
    headline: "Delivered and presented like a real label.",
    desc: "How the work arrives matters as much as the work. Artists look credible to every manager, booker, and sync supervisor they meet. Clean documents, precise language, consistent branding.",
    icon: Briefcase,
  },
  {
    num: "03",
    name: "Accessible",
    headline: "The industry, brought closer.",
    desc: "Plain language, embedded academy lessons, and real music business tools without gatekeepers or bloated retainers. Built for independent creators, managers, and labels.",
    icon: UsersThree,
  },
  {
    num: "04",
    name: "Effective",
    headline: "Built to produce results, not noise.",
    desc: "No generic AI filler. Every skill and team ends in a saved, usable deliverable that moves your career forward: land the show, close the deal, clear the splits, or collect the check.",
    icon: Target,
  },
  {
    num: "05",
    name: "Fun",
    headline: "Built to feel like making music.",
    desc: "Building a career is already a grind; running your business shouldn't feel like punishment. Live previews, visible progress scores, milestone moments, and zero busywork.",
    icon: Sparkle,
  },
];

export function BrandValuesSection() {
  return (
    <section className="border-b border-line bg-card/60 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
            Brand Values · System of Record
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Five standards behind every deliverable.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink-soft">
            Artispreneur is the System of Record and Agent of Record for independent music.
            One record per artist, connecting every skill, project, and saved asset.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {VALUES.map((v) => {
            const Icon = v.icon;
            return (
              <div
                key={v.num}
                className="relative flex flex-col justify-between rounded-ap border border-line bg-bg p-6 shadow-ap transition duration-200 hover:border-brand/50"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-brand">
                      {v.num}
                    </span>
                    <Icon className="h-5 w-5 text-brand" />
                  </div>
                  <h3 className="mt-3 font-display text-xl font-bold text-ink">
                    {v.name}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-brand">
                    {v.headline}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                    {v.desc}
                  </p>
                </div>
              </div>
            );
          })}

          {/* Reference Showcase Card */}
          <div className="relative flex flex-col justify-between rounded-ap border border-brand/40 bg-brand/5 p-6 shadow-ap">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-bold text-brand">
                  Live Reference Case
                </span>
                <FileText className="h-5 w-5 text-brand" />
              </div>
              <h3 className="mt-3 font-display text-xl font-bold text-ink">
                Pat Dia Press Kit
              </h3>
              <p className="mt-1 text-xs font-semibold text-brand">
                Score: 94/100 · Label-Ready Spec
              </p>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                Inspect the canonical reference test case: responsive HTML kit, 4 audience views (General, Booking, Media, Brand), verified credits, and sound summary.
              </p>
            </div>
            <div className="mt-6">
              <Link
                href="/epk/pat-dia"
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand hover:underline"
              >
                <span>Open Live Reference Kit</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
