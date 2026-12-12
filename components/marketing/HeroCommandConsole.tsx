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
  MusicNotes,
  PaperPlaneTilt,
  Plus,
  Robot,
  ShieldCheck,
  Sparkle,
  UsersThree,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

type PreviewTab = "overview" | "catalogue" | "epk" | "enterprise";
type TrackMode = "independent" | "enterprise";

interface PreviewResponse {
  ok: boolean;
  track: TrackMode;
  model: string;
  summary: string;
  skills: Array<{
    slug: string;
    name: string;
    desk: string;
    tagline: string;
    href: string;
    runHref: string;
  }>;
  recommendedApps: string[];
  nextHref: string;
}

const SAMPLE_PROMPTS: Array<{ label: string; prompt: string; track: TrackMode }> = [
  {
    label: "Build my booking EPK",
    prompt: "Build a booking EPK and match 10 venues for my next release",
    track: "independent",
  },
  {
    label: "Verify 100% song splits",
    prompt: "Generate a split sheet and register my single with ASCAP",
    track: "independent",
  },
  {
    label: "Set up label roster",
    prompt: "Manage 6 roster artists with artist records and royalty checklists",
    track: "enterprise",
  },
];

export function HeroCommandConsole({
  skillCount,
  directoryLabel,
}: {
  skillCount: number;
  directoryLabel: string;
}) {
  const [prompt, setPrompt] = useState("");
  const [track, setTrack] = useState<TrackMode>("independent");
  const [focus, setFocus] = useState<string>("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PreviewResponse | null>(null);
  const [activeTab, setActiveTab] = useState<PreviewTab>("overview");

  async function runPreview(customPrompt?: string, customTrack?: TrackMode) {
    const query = (customPrompt ?? prompt).trim();
    if (!query || loading) return;
    const activeTrack = customTrack ?? track;
    if (customPrompt) setPrompt(customPrompt);
    if (customTrack) setTrack(customTrack);

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/agent/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: query, track: activeTrack, focus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not preview that right now.");
      } else {
        setResult(data as PreviewResponse);
      }
    } catch {
      setError("Network issue while contacting Artie. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-8 space-y-6">
      {/* Avvyren-style Interactive AI Command Bar on Pure White */}
      <div className="mx-auto max-w-3xl rounded-2xl border border-line bg-white p-3 shadow-ap-xl transition-all focus-within:border-brand/50">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runPreview();
          }}
          className="space-y-3"
        >
          <div className="px-2 pt-1">
            <label htmlFor="hero-artie-input" className="sr-only">
              Ask Artie AI about your music career or roster
            </label>
            <input data-clarity-mask="true"
              id="hero-artie-input"
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder='Ask Artie AI: "Build my booking EPK and register my new single"...'
              className="w-full bg-transparent text-base text-ink placeholder:text-ink-faint focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-line/70 pt-2.5">
            <div className="ap-no-scrollbar flex items-center gap-1.5 overflow-x-auto">
              <Link
                href="/intake"
                aria-label="Open full artist intake"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-muted/60 text-ink-soft transition-colors hover:border-ink/30 hover:text-ink"
              >
                <Plus className="h-4 w-4" />
              </Link>

              <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#f1dc8a] bg-gold-soft px-3 text-xs font-semibold text-gold-ink">
                <Sparkle className="h-3.5 w-3.5" weight="fill" />
                Artie AI
              </span>

              <button
                type="button"
                onClick={() => setTrack(track === "independent" ? "enterprise" : "independent")}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-xs font-semibold text-ink transition-colors hover:bg-muted"
              >
                {track === "enterprise" ? (
                  <>
                    <Buildings className="h-3.5 w-3.5 text-brand" />
                    Enterprise / Label
                  </>
                ) : (
                  <>
                    <MusicNotes className="h-3.5 w-3.5 text-brand" />
                    Independent Artist
                  </>
                )}
              </button>

              <select
                aria-label="Workflow focus"
                value={focus}
                onChange={(e) => setFocus(e.target.value)}
                className="h-8 shrink-0 rounded-full border border-line bg-white px-3 text-xs font-medium text-ink-soft focus:border-brand focus:outline-none"
              >
                <option value="all">All {skillCount} playbooks</option>
                <option value="epk">EPK &amp; Booking</option>
                <option value="catalog">Splits &amp; Catalog</option>
                <option value="legal">Formation &amp; PRO</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              aria-label="Run Artie preview"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-ap transition-all hover:bg-brand-deep disabled:opacity-45"
            >
              {loading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <ArrowRight className="h-4 w-4" weight="bold" />
              )}
            </button>
          </div>
        </form>

        {/* Quick 3-second action chips */}
        <div className="mt-2.5 flex flex-wrap items-center gap-2 px-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
            Try:
          </span>
          {SAMPLE_PROMPTS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => void runPreview(item.prompt, item.track)}
              className="rounded-full border border-line bg-muted/50 px-3 py-1 text-xs font-medium text-ink-soft transition-colors hover:border-brand/40 hover:bg-white hover:text-brand"
            >
              {item.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-danger/30 bg-red-50 px-3.5 py-2.5 text-xs text-danger">
            {error}
          </div>
        )}

        {result && (
          <div className="mt-3 rounded-xl border border-line bg-muted/50 p-4 text-left animate-fade-in">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Robot className="h-4 w-4 text-brand" weight="fill" />
                <span className="text-xs font-bold uppercase tracking-[0.1em] text-brand">
                  {result.track === "enterprise" ? "Enterprise Roster Plan" : "Artist Career Plan"}
                </span>
              </div>
              <span className="rounded-full border border-line bg-white px-2.5 py-0.5 text-[11px] font-medium text-ink-faint">
                Your artist tools are ready
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ink">{result.summary}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {result.skills.map((skill) => (
                <Link
                  key={skill.slug}
                  href={skill.href}
                  className="rounded-xl border border-line bg-white p-3 transition-colors hover:border-brand/50"
                >
                  <p className="text-xs font-bold text-ink">{skill.name}</p>
                  <p className="mt-1 line-clamp-2 text-[11px] text-ink-soft">{skill.tagline}</p>
                </Link>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="text-[11px] text-ink-faint">
                Recommended apps: {result.recommendedApps.join(", ")}. Review the connection before use.
              </p>
              <div className="flex items-center gap-2">
                <Link
                  href={`/signup?next=${encodeURIComponent(result.nextHref)}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand-deep"
                >
                  Save &amp; unlock free workspace <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Avvyren-style Live Product Workspace Frame on Pure White */}
      <div className="mx-auto max-w-6xl overflow-hidden rounded-[22px] border border-line bg-white shadow-ap-xl">
        {/* Top Console Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-muted/40 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand font-display text-sm font-bold text-white">
              A
            </span>
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-ink">
              Artispreneur OS
            </span>
          </div>

          <div
            className="flex flex-wrap items-center gap-1 rounded-full border border-line bg-white p-1"
            role="tablist"
            aria-label="Workspace preview tabs"
          >
            {(
              [
                { id: "overview", label: "Overview" },
                { id: "catalogue", label: "Catalogue & Splits" },
                { id: "epk", label: "EPK & Outreach" },
                { id: "enterprise", label: "Enterprise Roster" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  activeTab === tab.id
                    ? "bg-brand text-white shadow-sm"
                    : "text-ink-soft hover:text-ink",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="hidden items-center gap-2 sm:flex">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bfe3cb] bg-[#effaf2] px-2.5 py-1 text-[11px] font-semibold text-success">
              <ShieldCheck className="h-3.5 w-3.5" weight="fill" />
              Plan, create, and review
            </span>
          </div>
        </div>

        {/* Interactive Tab Panels */}
        <div className="p-5 sm:p-8">
          {activeTab === "overview" && (
            <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
              <div className="space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-faint">
                      Explore your workspace tools
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-bold text-ink">
                      Your career operating system
                    </h3>
                  </div>
                  <Link
                    href="/intake"
                    className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-black"
                  >
                    Launch yours free <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-line bg-muted/40 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                      Available playbooks
                    </p>
                    <p className="mt-1.5 font-display text-3xl font-bold text-ink">{skillCount}</p>
                    <p className="mt-1 text-xs text-success font-medium">Tools for your workspace</p>
                  </div>
                  <div className="rounded-xl border border-line bg-muted/40 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                      Industry directory
                    </p>
                    <p className="mt-1.5 font-display text-3xl font-bold text-ink">{directoryLabel}</p>
                    <p className="mt-1 text-xs text-ink-soft">Venues, curators, press</p>
                  </div>
                  <div className="rounded-xl border border-line bg-muted/40 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                      Split tracking
                    </p>
                    <p className="mt-1.5 font-display text-3xl font-bold text-brand">2 pools</p>
                    <p className="mt-1 text-xs text-ink-soft">Master and composition</p>
                  </div>
                </div>

                <div className="rounded-xl border border-line bg-white p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-[0.1em] text-ink-faint">
                      Foundation checklist
                    </p>
                    <span className="text-xs font-semibold text-brand">Step-by-step</span>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {[
                      { label: "Complete artist record & brand story", status: "Build your profile", done: false },
                      { label: "Register works with ASCAP / BMI & claim royalties", status: "Guided checklist", done: false },
                      { label: "Build a booking EPK for review", status: "Create a draft", done: false },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between gap-3 rounded-lg border border-line/70 bg-muted/20 px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          <CheckCircle
                            className={cn("h-4 w-4 shrink-0", row.done ? "text-success" : "text-gold-ink")}
                            weight="fill"
                          />
                          <span className="text-sm font-medium text-ink">{row.label}</span>
                        </div>
                        <span className="hidden rounded-full border border-line bg-white px-2.5 py-0.5 text-[11px] font-medium text-ink-soft sm:inline">
                          {row.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Live Agent Queue */}
              <div className="flex flex-col justify-between rounded-xl border border-line bg-muted/35 p-5">
                <div>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-[0.1em] text-ink-faint">
                      What you can create
                    </p>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand">
                      <Lightning className="h-3.5 w-3.5" weight="fill" />
                      You approve
                    </span>
                  </div>

                  <div className="mt-4 space-y-3">
                    {[
                      {
                        title: "Create an EPK draft",
                        detail: "Build from your own facts and review before sharing",
                        badge: "Draft",
                      },
                      {
                        title: "Prepare a split sheet",
                        detail: "Enter shares for both rights pools; contributors review",
                        badge: "Review",
                      },
                      {
                        title: "Draft a venue pitch",
                        detail: "Connect Gmail and approve the draft before sending",
                        badge: "Approval",
                      },
                    ].map((act) => (
                      <div key={act.title} className="rounded-xl border border-line bg-white p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-ink">{act.title}</p>
                          <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[10px] font-bold uppercase text-gold-ink">
                            {act.badge}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-ink-soft">{act.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between rounded-xl border border-line bg-white px-4 py-3">
                  <span className="text-xs font-medium text-ink-soft">
                    Connect your apps. Approve before sending.
                  </span>
                  <Link href="/app/rostr" className="text-xs font-bold text-brand hover:underline">
                    Open your workspace
                  </Link>
                </div>
              </div>
            </div>
          )}

          {activeTab === "catalogue" && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-line bg-muted/30 p-5">
                <div className="flex items-center gap-2 text-brand">
                  <Disc className="h-5 w-5" weight="duotone" />
                  <h3 className="font-display text-xl font-bold text-ink">
                    Catana Master Catalogue
                  </h3>
                </div>
                <p className="mt-2 text-sm text-ink-soft">
                  Ingest WAV/MP3 masters or DSP links. Extract BPM, key, ISRC, SHA-256 checksums, and export a 16-tab valuation workbook.
                </p>
                <div className="mt-4 space-y-2">
                  {[
                    { pool: "Composition (Publishing) Pool", pct: "Your shares", note: "Enter writer and publisher shares for review" },
                    { pool: "Sound Recording (Master) Pool", pct: "Your shares", note: "Enter artist and producer shares for review" },
                  ].map((p) => (
                    <div key={p.pool} className="flex items-center justify-between rounded-lg border border-line bg-white px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-ink">{p.pool}</p>
                        <p className="text-xs text-ink-soft">{p.note}</p>
                      </div>
                      <span className="font-display text-lg font-bold text-success">{p.pct}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-line bg-white p-5">
                <p className="text-xs font-bold uppercase tracking-[0.1em] text-ink-faint">
                  30 Music Contract Templates
                </p>
                <p className="mt-2 text-sm text-ink-soft">
                  Start from split sheet, producer agreement, beat lease, and sync license templates. Review the names, shares and terms before anyone signs.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {["Split Sheet", "Producer Agreement", "Sync License", "Management Deal", "Feature Clearance"].map((doc) => (
                    <span key={doc} className="rounded-full border border-line bg-muted/50 px-3 py-1 text-xs font-semibold text-ink">
                      {doc}
                    </span>
                  ))}
                </div>
                <Link href="/contracts" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
                  Browse contract library <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}

          {activeTab === "epk" && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-line bg-muted/30 p-5">
                <div className="flex items-center gap-2 text-brand">
                  <FileText className="h-5 w-5" weight="duotone" />
                  <h3 className="font-display text-xl font-bold text-ink">
                    Booking-Ready EPK Engine
                  </h3>
                </div>
                <p className="mt-2 text-sm text-ink-soft">
                  Build a private web EPK draft for venues, press, festivals, or brand partnerships. Download HTML or use your browser to Save as PDF. Review facts and missing information before sharing.
                </p>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {["Booking Variant", "Press Variant", "Brand Variant"].map((v) => (
                    <div key={v} className="rounded-lg border border-line bg-white p-3 text-center text-xs font-semibold text-ink">
                      {v}
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-line bg-white p-5">
                <div className="flex items-center gap-2 text-brand">
                  <PaperPlaneTilt className="h-5 w-5" weight="duotone" />
                  <h3 className="font-display text-xl font-bold text-ink">
                    Outreach drafts and approvals
                  </h3>
                </div>
                <p className="mt-2 text-sm text-ink-soft">
                  Match venues and playlist curators from {directoryLabel} contacts. Artie drafts personalized Gmail pitches and waits for your explicit approval.
                </p>
                <Link href="/services/create-an-epk" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
                  Explore EPK Builder <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}

          {activeTab === "enterprise" && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-line bg-muted/30 p-5">
                <div className="flex items-center gap-2 text-brand">
                  <UsersThree className="h-5 w-5" weight="duotone" />
                  <h3 className="font-display text-xl font-bold text-ink">
                    Label roster tools (planned)
                  </h3>
                </div>
                <p className="mt-2 text-sm text-ink-soft">
                  Label subscriptions and team billing are planned. Join the waitlist to hear when multi-artist team access is ready.
                </p>
                <div className="mt-4 space-y-2">
                  {[
                    { seat: "Artist workspace", detail: "Profile, catalogue and EPK drafts" },
                    { seat: "Manager workspace (planned)", detail: "Roster coordination and review" },
                  ].map((r) => (
                    <div key={r.seat} className="flex items-center justify-between rounded-lg border border-line bg-white px-4 py-2.5 text-xs">
                      <span className="font-bold text-ink">{r.seat}</span>
                      <span className="text-ink-soft">{r.detail}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-line bg-white p-5">
                <p className="text-xs font-bold uppercase tracking-[0.1em] text-ink-faint">
                  Agency & Label Governance
                </p>
                <p className="mt-2 text-sm text-ink-soft">
                  Artist workspaces are available now. Shared team access, per-seat billing and background label automation are planned, not active subscription features.
                </p>
                <Link href="/solutions#enterprise" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
                  View Enterprise & Label solutions <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
