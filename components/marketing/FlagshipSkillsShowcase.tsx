"use client";

import Link from "next/link";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import React, { useMemo, useState, useEffect } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle,
  Clock,
  Code,
  Compass,
  Cpu,
  Eye,
  FileText,
  MagnifyingGlass,
  Package,
  ShieldCheck,
  Sparkle,
  TerminalWindow,
  Wrench,
  X,
} from "@phosphor-icons/react/dist/ssr";
import type { Skill } from "@/lib/skills/catalog";
import { SkillIconTile, categoryAccent } from "@/components/skills/SkillIcon";
import { cn } from "@/lib/utils";

/**
 * Mapping of each Flagship Skill to its specialized LangChain Sub-Agent
 * and operational platform desk.
 */
export const SKILL_AGENT_MAP: Record<
  string,
  { agentId: string; agentName: string; deskName: string; roleHeadline: string }
> = {
  "get-ein": {
    agentId: "legal-business-setup-agent",
    agentName: "Legal & Entity Setup Agent",
    deskName: "Business Manager",
    roleHeadline: "IRS .gov form guide & corporate identifier specialist",
  },
  "create-llc": {
    agentId: "legal-business-setup-agent",
    agentName: "Legal & Entity Setup Agent",
    deskName: "Business Manager",
    roleHeadline: "State LLC formation & operating agreement architect",
  },
  "open-business-bank-account": {
    agentId: "finance-manager",
    agentName: "Finance Manager",
    deskName: "Business Manager",
    roleHeadline: "Artist banking, treasury separation & accounting readiness",
  },
  "register-with-pro": {
    agentId: "legal-business-setup-agent",
    agentName: "Legal & Entity Setup Agent",
    deskName: "Release Manager",
    roleHeadline: "ASCAP, BMI & SESAC songwriter registration guide",
  },
  "create-an-epk": {
    agentId: "epk-builder",
    agentName: "EPK Builder",
    deskName: "Publicist",
    roleHeadline: "Audience-targeted electronic press kits with claim verification",
  },
  "create-an-artist-bio": {
    agentId: "brand-strategist",
    agentName: "Brand Strategist",
    deskName: "Publicist",
    roleHeadline: "Multi-format narrative bios (tagline, Spotify, press)",
  },
  "release-music-with-dsp": {
    agentId: "distribution-manager",
    agentName: "Distribution Manager",
    deskName: "Release Manager",
    roleHeadline: "6-week rollout scheduling, metadata integrity & delivery checklist",
  },
  "set-up-dsp": {
    agentId: "distribution-manager",
    agentName: "Distribution Manager",
    deskName: "Release Manager",
    roleHeadline: "Spotify for Artists, Apple Music & Amazon Music verification",
  },
  "write-a-business-plan": {
    agentId: "career-strategist",
    agentName: "Career Strategist",
    deskName: "Manager",
    roleHeadline: "Executive roadmaps, revenue streams & 12-month budget modeling",
  },
  "create-split-sheet-agreement": {
    agentId: "contracts-agent",
    agentName: "Contracts Assistant",
    deskName: "Business Manager",
    roleHeadline: "100.00% split validation, publishing vs master rights sheets",
  },
  "license-music": {
    agentId: "contracts-agent",
    agentName: "Contracts Assistant",
    deskName: "Business Manager",
    roleHeadline: "Sync brief generation, metadata tagging & licensing clearance",
  },
  "add-music-to-collaborative-playlist": {
    agentId: "booking-manager",
    agentName: "Booking & Outreach Manager",
    deskName: "Booking Agent",
    roleHeadline: `Targeted curator matching from ${DIRECTORY_TOTAL_LABEL}+ directory listings`,
  },
};

interface FlagshipSkillsShowcaseProps {
  skills: Skill[];
}

export function FlagshipSkillsShowcase({ skills }: FlagshipSkillsShowcaseProps) {
  const [search, setSearch] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<string>("All");
  const [inspectingSkill, setInspectingSkill] = useState<Skill | null>(null);

  // Filter groups
  const filterCategories = [
    { id: "All", label: "All Flagship", count: skills.length },
    { id: "Legal & Business", label: "Legal & Entity", count: 3 },
    { id: "Contracts", label: "Contracts & Rights", count: 2 },
    { id: "Press & Studio", label: "Studio & Press", count: 2 },
    { id: "Release & DSP", label: "Release & DSP", count: 3 },
    { id: "Strategy & Outreach", label: "Strategy & Outreach", count: 2 },
  ];

  // Helper to categorize
  const matchFilter = (s: Skill, filterId: string) => {
    if (filterId === "All") return true;
    if (filterId === "Legal & Business") {
      return ["get-ein", "create-llc", "open-business-bank-account"].includes(s.slug);
    }
    if (filterId === "Contracts") {
      return ["create-split-sheet-agreement", "license-music"].includes(s.slug);
    }
    if (filterId === "Press & Studio") {
      return ["create-an-epk", "create-an-artist-bio"].includes(s.slug);
    }
    if (filterId === "Release & DSP") {
      return ["register-with-pro", "release-music-with-dsp", "set-up-dsp"].includes(s.slug);
    }
    if (filterId === "Strategy & Outreach") {
      return ["write-a-business-plan", "add-music-to-collaborative-playlist"].includes(s.slug);
    }
    return true;
  };

  const filteredSkills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return skills.filter((s) => {
      const inCategory = matchFilter(s, selectedFilter);
      if (!inCategory) return false;
      if (!q) return true;

      const meta = SKILL_AGENT_MAP[s.slug];
      const hay = [
        s.name,
        s.tagline,
        s.blurb,
        s.category,
        s.desk,
        meta?.agentName ?? "",
        meta?.deskName ?? "",
        ...s.deliverables,
        ...s.tools,
      ]
        .join(" ")
        .toLowerCase();

      return hay.includes(q);
    });
  }, [skills, selectedFilter, search]);

  // Lock background scroll when modal open
  useEffect(() => {
    if (inspectingSkill) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [inspectingSkill]);

  return (
    <section id="skills-marketplace" className="scroll-mt-16 border-b border-line bg-bg py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-brand">
            <Sparkle className="h-3.5 w-3.5 text-brand" weight="fill" />
            Skills Marketplace · Flagship Suite
          </div>
          <h2 className="mt-4 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            12 Flagship Skills. Autonomous Execution.
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-ink-soft">
            Every skill is a production playbook engineered with deterministic steps, typed tool calls, and strict
            safety guardrails. Run one-off or unlock the entire suite with All-Access.
          </p>

          {/* Value Props Bar */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-ink-soft">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle className="h-4 w-4 text-emerald-600" weight="fill" />
              12 Vertical Sub-Agents
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle className="h-4 w-4 text-emerald-600" weight="fill" />
              Deterministic Deliverables
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle className="h-4 w-4 text-emerald-600" weight="fill" />
              Zero Hallucinated Claims
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle className="h-4 w-4 text-emerald-600" weight="fill" />
              Portable SKILL.md Standard
            </span>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="mt-12 rounded-2xl border border-line bg-card p-3 shadow-sm sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Search Input */}
            <div className="relative flex-1">
              <MagnifyingGlass
                className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
                aria-hidden
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search skills, deliverables, tools (e.g. 'EPK', 'EIN', 'PRO', 'split sheet')..."
                className="w-full rounded-xl border border-line bg-bg py-2.5 pl-10 pr-9 text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-faint hover:bg-muted hover:text-ink"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Category Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 [scrollbar-width:none]">
              {filterCategories.map((cat) => {
                const isActive = selectedFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedFilter(cat.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                      isActive
                        ? "bg-ink text-white shadow-sm"
                        : "border border-line bg-card text-ink-soft hover:border-ink/20 hover:text-ink"
                    )}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.2 text-[10px] tabular-nums",
                        isActive ? "bg-white/20 text-white" : "bg-muted text-ink-faint"
                      )}
                    >
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 12 Skills Grid (4x3 on xl / 3x4 on lg / 2x6 on sm) */}
        <div className="mt-8">
          {filteredSkills.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-card py-16 text-center">
              <p className="font-display text-lg font-bold text-ink">No skills match “{search}”</p>
              <p className="mt-1 text-sm text-ink-soft">
                Try searching for “EIN”, “EPK”, “PRO”, or click “All Flagship” above.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSelectedFilter("All");
                }}
                className="mt-4 rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-brand"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredSkills.map((skill) => {
                const meta = SKILL_AGENT_MAP[skill.slug];
                const accent = categoryAccent(skill.category);

                return (
                  <article
                    key={skill.slug}
                    className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-line bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-ink/20 hover:shadow-lg"
                  >
                    {/* Top Accent Stripe */}
                    <div
                      className="absolute inset-x-0 top-0 h-1 transition-all duration-300 group-hover:h-1.5"
                      style={{ background: accent }}
                      aria-hidden
                    />

                    <div>
                      {/* Header Row: Icon + Price */}
                      <div className="flex items-start justify-between gap-3 pt-1">
                        <SkillIconTile icon={skill.icon} category={skill.category} size="md" />
                        <div className="text-right">
                          <span className="inline-block rounded-full bg-muted px-2.5 py-0.5 font-display text-sm font-bold text-ink">
                            {skill.price}
                          </span>
                          <span className="block text-[10px] font-medium text-ink-faint">or All-Access</span>
                        </div>
                      </div>

                      {/* Desk & Agent Attribution Badge */}
                      <div className="mt-3.5 flex items-center gap-1.5">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ background: accent }}
                          aria-hidden
                        />
                        <span className="truncate text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                          {meta?.deskName} · {meta?.agentName}
                        </span>
                      </div>

                      {/* Skill Title & Tagline */}
                      <h3 className="mt-1.5 font-display text-lg font-bold leading-tight text-ink group-hover:text-brand">
                        {skill.name}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-soft">
                        {skill.tagline}
                      </p>

                      {/* Specs Row */}
                      <div className="mt-4 flex items-center gap-3 border-t border-line/60 pt-3 text-[11px] text-ink-faint">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-ink-faint" />
                          ~{skill.minutes} min
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Package className="h-3.5 w-3.5 text-ink-faint" />
                          {skill.deliverables.length} deliverables
                        </span>
                      </div>

                      {/* Deliverables snippet */}
                      <div className="mt-2.5 space-y-1">
                        {skill.deliverables.slice(0, 2).map((deliv, idx) => (
                          <div key={idx} className="flex items-start gap-1.5 text-[11px] text-ink-soft">
                            <span className="mt-0.5 text-brand">›</span>
                            <span className="line-clamp-1">{deliv}</span>
                          </div>
                        ))}
                        {skill.deliverables.length > 2 && (
                          <p className="text-[10px] font-medium text-ink-faint">
                            +{skill.deliverables.length - 2} more deliverables
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Bottom Actions */}
                    <div className="mt-5 flex items-center gap-2 border-t border-line pt-3">
                      <button
                        type="button"
                        onClick={() => setInspectingSkill(skill)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line bg-card py-2 text-xs font-semibold text-ink transition hover:border-brand/40 hover:bg-brand/5 hover:text-brand"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspect Spec
                      </button>
                      <Link
                        href={`/app/desks/go?skill=${skill.slug}`}
                        className="inline-flex items-center justify-center rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand"
                        title={`Run ${skill.name} in ${meta?.deskName ?? "Team"}`}
                      >
                        Run in Team <ArrowRight className="ml-1 h-3 w-3" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Banner linking to full 51+ skills catalog */}
        <div className="mt-12 rounded-2xl border border-line bg-gradient-to-r from-muted/80 via-card to-muted/80 p-6 text-center sm:p-8">
          <h3 className="font-display text-xl font-bold text-ink sm:text-2xl">
            Need custom automation or our complete 51-skill catalog?
          </h3>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-ink-soft">
            Explore the complete Artist Shop with advanced Lab skills, custom split models, full catalog publishing,
            and downloadable portable SKILL.md packages.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/services"
              className="rounded-ap bg-brand px-6 py-2.5 text-sm font-semibold text-white shadow-ap transition hover:bg-brand-deep"
            >
              Browse Complete Shop (51 Skills) →
            </Link>
            <Link
              href="/pricing"
              className="rounded-ap border border-line bg-card px-5 py-2.5 text-sm font-semibold text-ink transition hover:border-ink/40"
            >
              View All-Access Pass ($20/month)
            </Link>
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* DETAILED SPECIFICATION & SYSTEM ARCHITECTURE MODAL                  */}
      {/* =================================================================== */}
      {inspectingSkill && (
        <SkillDetailModal
          skill={inspectingSkill}
          meta={SKILL_AGENT_MAP[inspectingSkill.slug]}
          onClose={() => setInspectingSkill(null)}
        />
      )}
    </section>
  );
}

/**
 * Rich Modal breaking down how the skill operates individually within the system.
 */
function SkillDetailModal({
  skill,
  meta,
  onClose,
}: {
  skill: Skill;
  meta?: { agentId: string; agentName: string; deskName: string; roleHeadline: string };
  onClose: () => void;
}) {
  const accent = categoryAccent(skill.category);
  const [activeTab, setActiveTab] = useState<"system" | "playbook" | "deliverables" | "guardrails">("system");
  const [copied, setCopied] = useState(false);

  const handleCopyStarter = () => {
    navigator.clipboard.writeText(skill.starter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200"
    >
      {/* Backdrop click listener */}
      <div className="fixed inset-0" onClick={onClose} aria-hidden />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-2xl">
        {/* Top Accent Line */}
        <div className="h-1.5 w-full" style={{ background: accent }} />

        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-line px-6 py-5">
          <div className="flex items-start gap-4">
            <SkillIconTile icon={skill.icon} category={skill.category} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white"
                  style={{ background: accent }}
                >
                  {skill.category}
                </span>
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-ink-soft">
                  {meta?.deskName}
                </span>
                <span className="font-mono text-xs font-bold text-ink">{skill.price}</span>
              </div>
              <h3 className="mt-1 font-display text-2xl font-bold text-ink">{skill.name}</h3>
              <p className="mt-0.5 text-sm text-ink-soft">{skill.tagline}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-ink-faint transition hover:bg-muted hover:text-ink"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-line bg-muted/40 px-6">
          {[
            { id: "system", label: "How It Works In System", icon: Cpu },
            { id: "playbook", label: "Execution Playbook", icon: TerminalWindow },
            { id: "deliverables", label: "Deliverables & Tools", icon: Package },
            { id: "guardrails", label: "Safety & Guardrails", icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={cn(
                  "inline-flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition",
                  isActive
                    ? "border-brand text-brand"
                    : "border-transparent text-ink-soft hover:border-line hover:text-ink"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 text-sm text-ink-soft">
          {activeTab === "system" && (
            <div className="space-y-6">
              {/* Agent Attribution Card */}
              <div className="rounded-xl border border-line bg-muted/30 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink-faint">
                  Autonomous Specialist Assignment
                </p>
                <div className="mt-2 flex items-start justify-between gap-4">
                  <div>
                    <h4 className="font-display text-base font-bold text-ink">{meta?.agentName}</h4>
                    <p className="mt-0.5 text-xs text-ink-soft">{meta?.roleHeadline}</p>
                    <p className="mt-1 font-mono text-[11px] text-ink-faint">
                      Agent ID: <span className="text-brand">{meta?.agentId}</span> · Team: {meta?.deskName}
                    </p>
                  </div>
                  <span className="rounded-md border border-line bg-card px-2.5 py-1 text-xs font-semibold text-ink">
                    ~{skill.minutes} min run
                  </span>
                </div>
              </div>

              {/* Execution Pipeline Overview */}
              <div>
                <h4 className="font-display text-sm font-bold uppercase tracking-wider text-ink">
                  End-to-End Execution Flow
                </h4>
                <div className="mt-3 space-y-3">
                  <div className="flex items-start gap-3 rounded-lg border border-line bg-card p-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xs font-bold text-brand">
                      1
                    </span>
                    <div>
                      <p className="text-xs font-bold text-ink">Intent Routing & Despatch</p>
                      <p className="mt-0.5 text-xs text-ink-soft">
                        Master Orchestrator (Artie) receives your ask, matches the intent pattern via{" "}
                        <code className="text-brand">routing-policy.yaml</code>, and delegates execution to{" "}
                        <strong>{meta?.agentName}</strong>.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-lg border border-line bg-card p-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xs font-bold text-brand">
                      2
                    </span>
                    <div>
                      <p className="text-xs font-bold text-ink">Fact Gathering & Structured Intake</p>
                      <p className="mt-0.5 text-xs text-ink-soft">
                        The specialist prompts you exclusively for verified facts (never fabricating credits or
                        press). Missing items are requested one at a time.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-lg border border-line bg-card p-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xs font-bold text-brand">
                      3
                    </span>
                    <div>
                      <p className="text-xs font-bold text-ink">Deterministic Playbook & Tool Execution</p>
                      <p className="mt-0.5 text-xs text-ink-soft">
                        The sub-agent invokes bound LangChain tools (e.g.{" "}
                        {skill.tools.map((t) => (
                          <code key={t} className="mr-1 rounded bg-muted px-1.5 py-0.5 text-[11px] text-ink font-mono">
                            {t}
                          </code>
                        ))}
                        ) to compute formulas, validate claims, or draft formatted output.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-lg border border-line bg-card p-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xs font-bold text-brand">
                      4
                    </span>
                    <div>
                      <p className="text-xs font-bold text-ink">Delivery to Artist Library & Portable Export</p>
                      <p className="mt-0.5 text-xs text-ink-soft">
                        The finished artifact is permanently saved to your Library. You can also export the portable{" "}
                        <code className="text-brand">SKILL.md</code> package for use in Claude Code, Cursor, or AGY.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Starter Trigger Prompt */}
              <div>
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-bold uppercase tracking-wider text-ink">
                    Turn Starter Prompt
                  </h4>
                  <button
                    type="button"
                    onClick={handleCopyStarter}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                  >
                    {copied ? "Copied to clipboard!" : "Copy prompt"}
                  </button>
                </div>
                <div className="mt-2 rounded-xl border border-line bg-muted/60 p-3 font-mono text-xs text-ink">
                  “{skill.starter}”
                </div>
              </div>
            </div>
          )}

          {activeTab === "playbook" && (
            <div className="space-y-5">
              <div>
                <h4 className="font-display text-sm font-bold uppercase tracking-wider text-ink">
                  Deterministic Step-by-Step Playbook
                </h4>
                <p className="mt-1 text-xs text-ink-soft">
                  The exact instruction sequence injected into the agent runtime from{" "}
                  <code className="text-brand font-mono">skills/{skill.slug}/SKILL.md</code>.
                </p>
              </div>

              <div className="rounded-xl border border-line bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-200">
                <pre className="whitespace-pre-wrap">{skill.playbook}</pre>
              </div>

              <div>
                <h5 className="font-display text-xs font-bold uppercase tracking-wider text-ink">
                  Required Inputs Gathered From You
                </h5>
                <ul className="mt-2 space-y-1.5">
                  {skill.inputs.map((inp, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-ink-soft">
                      <span className="font-bold text-brand">•</span>
                      <span>{inp}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {activeTab === "deliverables" && (
            <div className="space-y-6">
              <div>
                <h4 className="font-display text-sm font-bold uppercase tracking-wider text-ink">
                  Standard Deliverables Produced
                </h4>
                <p className="mt-1 text-xs text-ink-soft">
                  Saved directly to your workspace Library upon completion:
                </p>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {skill.deliverables.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 rounded-lg border border-line bg-card p-3">
                      <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" weight="fill" />
                      <span className="text-xs font-medium text-ink">{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-display text-sm font-bold uppercase tracking-wider text-ink">
                  Connected Tools & Function Calls
                </h4>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {skill.tools.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-muted/60 px-3 py-1.5 font-mono text-xs text-ink"
                    >
                      <Wrench className="h-3.5 w-3.5 text-brand" />
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-dashed border-line bg-muted/30 p-4">
                <p className="text-xs font-bold text-ink">Portable SKILL.md Ecosystem Compatibility</p>
                <p className="mt-1 text-xs text-ink-soft">
                  Purchasing or running this skill generates a compliant standard <code className="text-brand">SKILL.md</code>{" "}
                  bundle with YAML frontmatter, execution playbook, and safety rules that can run natively in Claude Code,
                  Cursor, Antigravity IDE, or any Anthropic/OpenAI tools harness.
                </p>
              </div>
            </div>
          )}

          {activeTab === "guardrails" && (
            <div className="space-y-5">
              <div>
                <h4 className="font-display text-sm font-bold uppercase tracking-wider text-ink">
                  Non-Negotiable System Guardrails
                </h4>
                <p className="mt-1 text-xs text-ink-soft">
                  Artispreneur agents strictly adhere to high-integrity music business guardrails:
                </p>
              </div>

              <div className="space-y-2.5">
                {skill.guardrails.map((g, idx) => (
                  <div key={idx} className="flex items-start gap-3 rounded-lg border border-line bg-card p-3.5">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand" weight="duotone" />
                    <div>
                      <p className="text-xs font-bold text-ink">Enforced Constraint #{idx + 1}</p>
                      <p className="mt-0.5 text-xs text-ink-soft">{g}</p>
                    </div>
                  </div>
                ))}
                <div className="flex items-start gap-3 rounded-lg border border-line bg-card p-3.5">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand" weight="duotone" />
                  <div>
                    <p className="text-xs font-bold text-ink">Claim Verification Protocol</p>
                    <p className="mt-0.5 text-xs text-ink-soft">
                      No press quotes, DSP stream counts, playlist placements, or award claims are ever fabricated.
                      Every claim without an verifiable source is dropped.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-muted/30 px-6 py-4">
          <div className="text-xs text-ink-soft">
            <span>Runs in <strong>{meta?.deskName}</strong></span> ·{" "}
            <span>Single purchase {skill.price} or All-Access ($20/month)</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/services/${skill.slug}`}
              className="rounded-lg border border-line bg-card px-3.5 py-2 text-xs font-semibold text-ink hover:bg-muted"
            >
              Service Overview
            </Link>
            <Link
              href={`/app/desks/go?skill=${skill.slug}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-deep"
            >
              Run in {meta?.deskName ?? "Team"} Now <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
