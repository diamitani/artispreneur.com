"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Buildings,
  CheckCircle,
  Disc,
  FileText,
  Lightning,
  PaperPlaneTilt,
  Robot,
  ShieldCheck,
  Sparkle,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

type TabId = "independent" | "catalogue" | "outreach" | "enterprise";

const TABS: Array<{
  id: TabId;
  label: string;
  headline: string;
  summary: string;
  bullets: string[];
  ctaLabel: string;
  ctaHref: string;
  metrics: Array<{ label: string; value: string }>;
}> = [
  {
    id: "independent",
    label: "Independent OS",
    headline: "Every step of your music business in one calm workspace.",
    summary:
      "Tell Artispreneur about your sound once. Your artist record powers every bio, contract, EPK, and rollout checklist automatically.",
    bullets: [
      "Guided EIN, LLC, business bank, and PRO setup",
      "48+ specialized music business skills ready on demand",
      "Private Artist Vault saves every doc, contract, and audio file",
    ],
    ctaLabel: "Start your free plan",
    ctaHref: "/intake",
    metrics: [
      { label: "Foundation path", value: "$0 to start" },
      { label: "Time to first plan", value: "< 3 min" },
      { label: "Saved outputs", value: "Private Vault" },
    ],
  },
  {
    id: "catalogue",
    label: "Catalogue & Splits",
    headline: "Protect 100.00% of every master and publishing split.",
    summary:
      "Upload finished masters or paste streaming links. Catana parses BPM, key, ISRC, and SHA-256 hashes while verifying dual-pool ownership.",
    bullets: [
      "Separate Composition (100%) and Sound Recording (100%) pools",
      "Pre-filled split sheets and producer agreements from live metadata",
      "16-tab Excel workbook export with sync-readiness audit",
    ],
    ctaLabel: "Explore Catalogue tools",
    ctaHref: "/product#catalogue",
    metrics: [
      { label: "Rights pools", value: "Dual 100%" },
      { label: "Contract library", value: "30 templates" },
      { label: "Workbook export", value: "16 tabs" },
    ],
  },
  {
    id: "outreach",
    label: "EPK & Outreach",
    headline: "Pitch bookers, press, and curators with verified facts.",
    summary:
      "Build audience-tuned EPKs (web + 3-page PDF) and queue personalized Gmail outreach through Composio, always waiting for your Approve click.",
    bullets: [
      "Booking, press, festival, and brand EPK variants",
      "Searchable industry directory across venues, curators, and radio",
      "Human-in-the-loop approval before any email ever leaves your inbox",
    ],
    ctaLabel: "Open EPK Builder",
    ctaHref: "/services/create-an-epk",
    metrics: [
      { label: "EPK formats", value: "Web + 3p PDF" },
      { label: "Truth guard", value: "0 invented claims" },
      { label: "Outbox safety", value: "Approval gated" },
    ],
  },
  {
    id: "enterprise",
    label: "Enterprise & Labels",
    headline: "Run multi-artist rosters without cross-contamination.",
    summary:
      "Every artist on your roster gets an isolated Supabase workspace, custom ROSTR skills, consolidated split governance, and Cloudflare edge execution.",
    bullets: [
      "Isolated per-artist Vaults with role-based manager access",
      "Register custom agency playbooks directly into the ROSTR runtime",
      "Per-artist seat billing synced cleanly through Stripe",
    ],
    ctaLabel: "Explore Enterprise & Labels",
    ctaHref: "/solutions#enterprise",
    metrics: [
      { label: "Workspace isolation", value: "Postgres RLS" },
      { label: "Edge execution", value: "Cloudflare DO" },
      { label: "Roster pricing", value: "$99/mo/seat" },
    ],
  },
];

export function ProductTabsShowcase() {
  const [active, setActive] = useState<TabId>("independent");
  const current = TABS.find((t) => t.id === active) ?? TABS[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap justify-center gap-1.5 rounded-full border border-line bg-muted/60 p-1.5 w-fit mx-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActive(t.id)}
            className={cn(
              "rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm",
              active === t.id
                ? "bg-white text-ink shadow-sm border border-line"
                : "text-ink-soft hover:text-ink",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 rounded-[24px] border border-line bg-white p-6 shadow-ap-lg sm:p-10 lg:grid-cols-[1.15fr_1fr] lg:items-center">
        <div>
          <h3 className="font-display text-2xl font-bold leading-tight text-ink sm:text-3xl">
            {current.headline}
          </h3>
          <p className="mt-3 text-base leading-relaxed text-ink-soft">
            {current.summary}
          </p>
          <ul className="mt-5 space-y-2.5">
            {current.bullets.map((b) => (
              <li key={b} className="flex items-start gap-2.5 text-sm text-ink">
                <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" weight="fill" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6">
            <Link
              href={current.ctaHref}
              className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
            >
              {current.ctaLabel} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-muted/45 p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <span className="text-xs font-bold uppercase tracking-[0.12em] text-ink-faint">
              {current.label} telemetry
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft px-2.5 py-0.5 text-[11px] font-bold text-gold-ink">
              <Sparkle className="h-3 w-3" weight="fill" />
              Live OS
            </span>
          </div>

          <div className="mt-4 grid gap-3">
            {current.metrics.map((m) => (
              <div
                key={m.label}
                className="flex items-center justify-between rounded-xl border border-line bg-white px-4 py-3.5"
              >
                <span className="text-sm font-medium text-ink-soft">{m.label}</span>
                <span className="font-display text-lg font-bold text-ink">{m.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const AI_PRESETS = [
  "Why should I separate master and publishing splits?",
  "How do I register with ASCAP and claim unmatched royalties?",
  "Can my agency run 10 artist workspaces with custom skills?",
];

export function LiveArtieAssistantPanel() {
  const [question, setQuestion] = useState(AI_PRESETS[0]);
  const [answer, setAnswer] = useState<string | null>(
    "Composition splits cover the songwriter and publisher; Sound Recording splits cover the master owner and producer. Catana keeps both pools at an independent 100.00% so your split sheets never leak rights.",
  );
  const [loading, setLoading] = useState(false);

  async function askArtie(q: string) {
    const trimmed = q.trim();
    if (!trimmed || loading) return;
    setQuestion(trimmed);
    setLoading(true);
    try {
      const res = await fetch("/api/agent/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: trimmed,
          track: trimmed.toLowerCase().includes("agency") ? "enterprise" : "independent",
        }),
      });
      const data = await res.json();
      if (res.ok && data.summary) {
        setAnswer(data.summary);
      }
    } catch {
      /* keep existing answer */
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-[22px] border border-line bg-muted/40 p-5 shadow-ap-lg sm:p-6">
      <div className="rounded-2xl border border-line bg-white p-5">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand text-white">
              <Robot className="h-4 w-4" weight="fill" />
            </span>
            <span className="text-sm font-bold text-ink">Ask Artie AI</span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
            <span className="h-2 w-2 rounded-full bg-success" />
            ROSTR Runtime
          </span>
        </div>

        <div className="mt-4 space-y-3">
          <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-ink px-4 py-2.5 text-xs font-medium text-white">
            {question}
          </div>

          <div className="rounded-2xl rounded-tl-sm border border-line bg-muted/40 p-4 text-xs leading-relaxed text-ink">
            {loading ? "Artie is checking your ROSTR skills and catalog rules..." : answer}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {AI_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => void askArtie(preset)}
              className="rounded-full border border-line bg-muted/50 px-3 py-1 text-[11px] font-medium text-ink-soft transition-colors hover:border-brand/50 hover:bg-white hover:text-brand"
            >
              {preset.slice(0, 38)}...
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askArtie(question);
          }}
          className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 focus-within:border-brand"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask anything about music business or ROSTR..."
            className="w-full bg-transparent text-xs text-ink placeholder:text-ink-faint focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            aria-label="Send question to Artie"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand text-white hover:bg-brand-deep disabled:opacity-50"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
