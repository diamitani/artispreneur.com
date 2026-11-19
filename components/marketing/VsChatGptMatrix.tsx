import React from "react";
import Link from "next/link";
import { Check, X, Sparkle, ArrowRight, ShieldCheck } from "@phosphor-icons/react/dist/ssr";

interface ComparisonRow {
  feature: string;
  category: string;
  chatGpt: {
    status: boolean;
    text: string;
  };
  artispreneur: {
    status: boolean;
    text: string;
    highlight?: boolean;
  };
}

const COMPARISON_ROWS: ComparisonRow[] = [
  {
    category: "Music Rights & Legal",
    feature: "Dual-Pool Split Sheets (100.00% Math)",
    chatGpt: {
      status: false,
      text: "Hallucinates contract terms; cannot separate Composition vs Master rights or guarantee 100% split math.",
    },
    artispreneur: {
      status: true,
      text: "Automated dual-pool split sheets with strict 100.00% validation, prefilled from your legal record.",
      highlight: true,
    },
  },
  {
    category: "Data & Memory",
    feature: "Single Source of Truth (Artist Vault)",
    chatGpt: {
      status: false,
      text: "Thread amnesia. You must re-prompt your bio, ISRC codes, PRO affiliations, and release plans every single time.",
    },
    artispreneur: {
      status: true,
      text: "Permanent Artist Vault. Save your business identity once; all 7 agents on your AI team and 30 contracts read it automatically.",
      highlight: true,
    },
  },
  {
    category: "Deliverables",
    feature: "Live Web EPKs & Multi-View Press Kits",
    chatGpt: {
      status: false,
      text: "Outputs markdown text. You still have to spend hours formatting in Canva, Notion, or Squarespace.",
    },
    artispreneur: {
      status: true,
      text: "Generates responsive, multi-view web EPKs (Booker, Press, Fan, Presenter) plus downloadable press PDFs in 1 click.",
    },
  },
  {
    category: "Monetization",
    feature: "Stripe Connect V2 Creator Commerce",
    chatGpt: {
      status: false,
      text: "Zero commerce capabilities. Cannot sell stems, take booking deposits, or manage payouts.",
    },
    artispreneur: {
      status: true,
      text: "Built-in Stripe Connect V2 creator hub to sell stem packs, merchandise, and music services directly to fans.",
      highlight: true,
    },
  },
  {
    category: "Execution & Tooling",
    feature: "Connected App Integrations (Gmail, Drive, Spotify)",
    chatGpt: {
      status: false,
      text: "Isolated text box. Cannot draft Gmail pitches, sync to Google Drive, or query live DSP databases.",
    },
    artispreneur: {
      status: true,
      text: "Composio app integrations with human-in-the-loop approval gates for safe, verified outreach.",
    },
  },
  {
    category: "Intelligence & Workflows",
    feature: "48 Specialized Music Business Playbooks",
    chatGpt: {
      status: false,
      text: "High prompt fatigue. You must be an expert prompt engineer to avoid generic, unhelpful advice.",
    },
    artispreneur: {
      status: true,
      text: "A 7-agent AI team (Manager, Business Manager, Publicist, Release Manager, Booking Agent, Content Director, Outreach Manager) with Jev System-One intent routing.",
    },
  },
];

export function VsChatGptMatrix({ className = "" }: { className?: string }) {
  return (
    <section aria-labelledby="matrix-title" className={`space-y-8 ${className}`}>
      <div className="text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 text-brand text-xs font-semibold tracking-wider uppercase mb-3 border border-brand/20">
          <Sparkle className="h-3.5 w-3.5" weight="fill" aria-hidden="true" />
          The Artispreneur Advantage
        </div>
        <h2 id="matrix-title" className="font-display text-3xl sm:text-4xl font-bold text-ink">
          Why Artispreneur Beats Generic ChatGPT Prompting
        </h2>
        <p className="mt-3 text-sm sm:text-base text-ink-soft leading-relaxed">
          Generic AI tools offer a blank chat box with no memory, no music rights engine, and no real-world tools.
          Artispreneur is a complete, connected operating system engineered exclusively for independent music careers.
        </p>
      </div>

      {/* Mobile: stacked cards (a 3-col table with this much text cannot fit 390px) */}
      <div className="space-y-4 md:hidden">
        {COMPARISON_ROWS.map((row) => (
          <div key={row.feature} className="rounded-2xl border border-line bg-card p-5 shadow-ap">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
              {row.category}
            </span>
            <strong className="mt-0.5 block font-semibold text-ink">{row.feature}</strong>
            <div className="mt-3 flex items-start gap-2.5 text-xs text-ink-soft">
              <div className="mt-0.5 shrink-0 rounded-full bg-rose-500/10 p-1 text-rose-500">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <span>{row.chatGpt.text}</span>
            </div>
            <div className={`mt-3 flex items-start gap-2.5 rounded-xl border border-brand/20 p-3 text-xs ${row.artispreneur.highlight ? "bg-brand/[0.06]" : "bg-brand/[0.03]"}`}>
              <div className="mt-0.5 shrink-0 rounded-full bg-emerald-500/10 p-1 text-emerald-600">
                <Check className="h-3.5 w-3.5" weight="bold" aria-hidden="true" />
              </div>
              <span className="font-medium text-ink">{row.artispreneur.text}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-line bg-elevated p-6 md:hidden">
        <p className="font-semibold text-ink text-sm">
          Ready to stop prompting from scratch and build a real music business?
        </p>
        <p className="mt-0.5 text-xs text-ink-soft">Get started free in 3 minutes. No credit card required.</p>
        <Link
          href="/signup?next=/free"
          className="mt-4 inline-flex items-center gap-2 rounded-ap bg-brand px-5 py-2.5 font-semibold text-white shadow-ap transition hover:bg-brand-deep"
        >
          Start Your Free Workspace <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Desktop / Tablet Comparison Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-line bg-card shadow-ap md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line bg-elevated text-xs font-semibold uppercase tracking-wider text-ink-faint">
                <th scope="col" className="p-4 sm:p-5 w-1/3">
                  Capability & Foundation
                </th>
                <th scope="col" className="p-4 sm:p-5 w-1/3 bg-muted/40">
                  <span className="text-ink-soft">Raw ChatGPT / Claude Prompt</span>
                </th>
                <th scope="col" className="p-4 sm:p-5 w-1/3 bg-brand/5 border-l border-brand/20">
                  <div className="flex items-center gap-1.5 text-brand font-bold">
                    <ShieldCheck className="h-4 w-4" weight="fill" aria-hidden="true" />
                    <span>Artispreneur Artist OS</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-sm">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature} className="transition-colors hover:bg-muted/30">
                  <td className="p-4 sm:p-5 align-top">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint block">
                      {row.category}
                    </span>
                    <strong className="text-ink font-semibold text-sm sm:text-base block mt-0.5">
                      {row.feature}
                    </strong>
                  </td>

                  <td className="p-4 sm:p-5 align-top bg-muted/20 text-ink-soft text-xs sm:text-sm">
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 rounded-full bg-rose-500/10 p-1 text-rose-500 shrink-0">
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </div>
                      <span>{row.chatGpt.text}</span>
                    </div>
                  </td>

                  <td
                    className={`p-4 sm:p-5 align-top border-l border-brand/20 text-ink text-xs sm:text-sm ${
                      row.artispreneur.highlight ? "bg-brand/[0.04]" : ""
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 rounded-full bg-emerald-500/10 p-1 text-emerald-600 shrink-0">
                        <Check className="h-3.5 w-3.5" weight="bold" aria-hidden="true" />
                      </div>
                      <span className="font-medium text-ink">{row.artispreneur.text}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer CTA */}
        <div className="hidden border-t border-line bg-elevated p-6 md:flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-ink text-sm">
              Ready to stop prompting from scratch and build a real music business?
            </p>
            <p className="text-xs text-ink-soft mt-0.5">
              Get started free in 3 minutes. No credit card required.
            </p>
          </div>
          <Link
            href="/signup?next=/intake"
            className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white shadow-ap transition hover:bg-brand-deep"
          >
            Start Free Workspace <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
