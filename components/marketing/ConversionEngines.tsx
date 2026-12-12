"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CaretDown,
  CheckCircle,
  Disc,
  FileText,
  Lightning,
  LockKey,
  Plug,
  ShieldCheck,
  Sparkle,
  Warning,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* 1. Interactive Music Business & Royalty Readiness Audit            */
/* ------------------------------------------------------------------ */

const AUDIT_CHECKS = [
  {
    id: "entity",
    label: "Federal EIN & business entity",
    risk: "Personal liability & mixed finances",
    skill: "EIN & LLC Formation",
    slug: "get-ein",
  },
  {
    id: "pro",
    label: "PRO writer + publisher registered",
    risk: "Performance royalties stranded",
    skill: "PRO Registration",
    slug: "register-with-pro",
  },
  {
    id: "mlc",
    label: "The MLC & SoundExchange claimed",
    risk: "Unclaimed digital mechanicals & neighboring rights",
    skill: "Unclaimed Royalties",
    slug: "claim-tracks-with-pro",
  },
  {
    id: "splits",
    label: "Written 100% split sheets signed",
    risk: "Blocked sync & release disputes",
    skill: "Split Sheet Agreement",
    slug: "create-split-sheet-agreement",
  },
  {
    id: "epk",
    label: "Audience-tuned EPK & stems ready",
    risk: "Lost venue bookings & press placements",
    skill: "EPK Builder",
    slug: "create-an-epk",
  },
] as const;

export function RoyaltyAndReadinessAudit() {
  const [tracks, setTracks] = useState(6);
  const [collaborators, setCollaborators] = useState(2);
  const [checked, setChecked] = useState<Record<string, boolean>>({
    entity: false,
    pro: true,
    mlc: false,
    splits: false,
    epk: false,
  });

  const doneCount = Object.values(checked).filter(Boolean).length;
  const score = Math.round((doneCount / AUDIT_CHECKS.length) * 100);
  const missing = AUDIT_CHECKS.filter((c) => !checked[c.id]);

  const toggle = (id: string) =>
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <section className="py-20 lg:py-24">
      <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">
            Check what your music business is leaving exposed.
          </h2>
          <p className="mt-4 text-base text-ink-soft sm:text-lg">
            Select your release footprint and toggle what you already have in place to get an instant action plan.
          </p>
        </div>

        <div className="mt-12 grid gap-6 rounded-[24px] border border-line bg-white p-6 shadow-ap-xl sm:p-10 lg:grid-cols-[1.15fr_1fr]">
          {/* Left Interactive Controls */}
          <div className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="rounded-2xl border border-line bg-muted/35 p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-ink">
                  <label htmlFor="audit-tracks">Released / upcoming tracks</label>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-bold text-brand border border-line">
                    {tracks} tracks
                  </span>
                </div>
                <input data-clarity-mask="true"
                  id="audit-tracks"
                  type="range"
                  min={1}
                  max={50}
                  value={tracks}
                  onChange={(e) => setTracks(Number(e.target.value))}
                  className="mt-3 w-full accent-[var(--ap-brand)]"
                />
              </div>

              <div className="rounded-2xl border border-line bg-muted/35 p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-ink">
                  <label htmlFor="audit-collabs">Co-writers / producers</label>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-bold text-brand border border-line">
                    {collaborators} per track
                  </span>
                </div>
                <input data-clarity-mask="true"
                  id="audit-collabs"
                  type="range"
                  min={1}
                  max={6}
                  value={collaborators}
                  onChange={(e) => setCollaborators(Number(e.target.value))}
                  className="mt-3 w-full accent-[var(--ap-brand)]"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-faint">
                Tap what is already completed
              </p>
              <div className="mt-3 space-y-2.5">
                {AUDIT_CHECKS.map((item) => {
                  const isOn = Boolean(checked[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggle(item.id)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                        isOn
                          ? "border-[#bfe3cb] bg-[#effaf2]/60 text-ink"
                          : "border-line bg-white text-ink hover:border-brand/40",
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <CheckCircle
                          className={cn("h-5 w-5 shrink-0", isOn ? "text-success" : "text-line")}
                          weight={isOn ? "fill" : "regular"}
                        />
                        <span className="text-sm font-semibold">{item.label}</span>
                      </div>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                          isOn ? "bg-white text-success border border-[#bfe3cb]" : "bg-muted text-ink-faint",
                        )}
                      >
                        {isOn ? "Protected" : "Missing"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Live Readiness Output + High-Converting CTA */}
          <div className="flex flex-col justify-between rounded-2xl border border-line bg-muted/40 p-6">
            <div>
              <div className="flex items-center justify-between border-b border-line pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-faint">
                    Business readiness
                  </p>
                  <p className="mt-1 font-display text-4xl font-bold text-ink">
                    {score}%
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-ink-soft">
                    {tracks * collaborators} total split slots
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-brand">
                    {missing.length === 0 ? "All 5 foundations covered" : `${missing.length} gaps to close`}
                  </p>
                </div>
              </div>

              <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white border border-line">
                <div
                  className="h-full rounded-full bg-brand transition-all duration-300"
                  style={{ width: `${score}%` }}
                />
              </div>

              <div className="mt-5 space-y-2.5">
                {missing.length === 0 ? (
                  <div className="rounded-xl border border-[#bfe3cb] bg-white p-4 text-sm text-ink">
                    <p className="font-bold text-success">Foundation complete (W = 1.00)</p>
                    <p className="mt-1 text-xs text-ink-soft">
                      You are ready to scale outreach, booking pitches, and sync submissions across {tracks} tracks.
                    </p>
                  </div>
                ) : (
                  missing.map((gap) => (
                    <div
                      key={gap.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-line bg-white p-3.5"
                    >
                      <div className="flex items-start gap-2.5">
                        <Warning className="mt-0.5 h-4 w-4 shrink-0 text-brand" weight="fill" />
                        <div>
                          <p className="text-xs font-bold text-ink">{gap.risk}</p>
                          <p className="mt-0.5 text-[11px] text-ink-soft">
                            Fix with music business tool: {gap.skill}
                          </p>
                        </div>
                      </div>
                      <Link
                        href={`/services/${gap.slug}`}
                        className="shrink-0 text-[11px] font-bold text-brand hover:underline"
                      >
                        Preview
                      </Link>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-6 space-y-2.5 border-t border-line pt-5">
              <Link
                href={`/signup?next=${encodeURIComponent("/app/home")}`}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
              >
                Fix my gaps free in Workspace <ArrowRight className="h-4 w-4" />
              </Link>
              <p className="text-center text-xs text-ink-faint">
                Free account saves your checklist and unlocks 48+ music business playbooks.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Interactive Deliverable Sandbox ("Try Before You Sign Up")      */
/* ------------------------------------------------------------------ */

export interface PreviewSkillItem {
  slug: string;
  name: string;
  desk: string;
  category: string;
  tagline: string;
}

const EPK_VARIANTS = {
  booking: {
    label: "Booking & Venues",
    focus: "Live draw, stage plot, tech rider, past rooms, and instant booking contact",
    highlights: ["Capacity fit: 150 to 600 cap rooms", "35 min tight live set + stems", "Stage plot & input list attached"],
    cta: "Email venue talent buyer with your approval",
  },
  press: {
    label: "Press & Media",
    focus: "400-word editorial story, focus single, high-res press photos, and verified quotes",
    highlights: ["Lead story angle + origin hook", "WAV stream + lyrics sheet", "Press kit 3-page PDF ready"],
    cta: "Pitch music editors & blogs",
  },
  brand: {
    label: "Brand & Sync",
    focus: "One-stop clearance status, audience fit, instrumental stems, and licensing terms",
    highlights: ["100% cleared master & publishing", "Instrumental + acapella stems ready", "TV / film / ad sync contact"],
    cta: "Send sync one-sheet",
  },
} as const;

export function InteractiveDeliverableLab({ skills }: { skills: PreviewSkillItem[] }) {
  const [labTab, setLabTab] = useState<"splits" | "epk" | "skills">("splits");
  const [writerA, setWriterA] = useState(50);
  const [masterA, setMasterA] = useState(50);
  const [epkVariant, setEpkVariant] = useState<keyof typeof EPK_VARIANTS>("booking");
  const [deskFilter, setDeskFilter] = useState("all");

  const writerB = 100 - writerA;
  const masterB = 100 - masterA;
  const currentEpk = EPK_VARIANTS[epkVariant];

  const desks = useMemo(
    () => ["all", ...Array.from(new Set(skills.map((s) => s.desk)))],
    [skills],
  );
  const shownSkills = useMemo(
    () => (deskFilter === "all" ? skills : skills.filter((s) => s.desk === deskFilter)).slice(0, 6),
    [skills, deskFilter],
  );

  return (
    <section className="border-y border-line bg-muted/25 py-20 lg:py-24">
      <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">
            Test the tools before you create an account.
          </h2>
          <p className="mt-4 text-base text-ink-soft sm:text-lg">
            Verify split math, preview EPK formats, and inspect real music business playbooks right here.
          </p>
        </div>

        {/* Sandbox Tab Switcher */}
        <div className="mt-8 flex flex-wrap justify-center gap-1.5 rounded-full border border-line bg-white p-1.5 w-fit mx-auto shadow-sm">
          {(
            [
              { id: "splits", label: "100% Split Sheet Math", icon: Disc },
              { id: "epk", label: "EPK Variant Switcher", icon: FileText },
              { id: "skills", label: `Explore ${skills.length} Music Business Playbooks`, icon: Lightning },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setLabTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:text-sm",
                labTab === tab.id ? "bg-brand text-white" : "text-ink-soft hover:text-ink",
              )}
            >
              <tab.icon className="h-4 w-4" weight={labTab === tab.id ? "fill" : "regular"} />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-8 rounded-[24px] border border-line bg-white p-6 shadow-ap-lg sm:p-10">
          {labTab === "splits" && (
            <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
              <div className="space-y-5">
                <h3 className="font-display text-2xl font-bold text-ink">
                  Dual-pool split sheet verification
                </h3>
                <p className="text-sm leading-relaxed text-ink-soft">
                  Never mix songwriting (Composition) and recording (Master) ownership. Adjust collaborator shares below and Artispreneur locks both pools at 100.00%.
                </p>

                <div className="space-y-4">
                  <div className="rounded-xl border border-line bg-muted/35 p-4">
                    <div className="flex justify-between text-xs font-bold text-ink">
                      <span>Composition Pool (Songwriter vs. Co-writer)</span>
                      <span className="text-success">100.00% Locked</span>
                    </div>
                    <input data-clarity-mask="true"
                      type="range"
                      min={0}
                      max={100}
                      value={writerA}
                      onChange={(e) => setWriterA(Number(e.target.value))}
                      aria-label="Primary writer composition percentage"
                      className="mt-3 w-full accent-[var(--ap-brand)]"
                    />
                    <div className="mt-2 flex justify-between text-xs font-semibold text-ink-soft">
                      <span>You: {writerA}%</span>
                      <span>Collaborator: {writerB}%</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-line bg-muted/35 p-4">
                    <div className="flex justify-between text-xs font-bold text-ink">
                      <span>Sound Recording Pool (Artist vs. Producer)</span>
                      <span className="text-success">100.00% Locked</span>
                    </div>
                    <input data-clarity-mask="true"
                      type="range"
                      min={0}
                      max={100}
                      value={masterA}
                      onChange={(e) => setMasterA(Number(e.target.value))}
                      aria-label="Primary artist master percentage"
                      className="mt-3 w-full accent-[var(--ap-brand)]"
                    />
                    <div className="mt-2 flex justify-between text-xs font-semibold text-ink-soft">
                      <span>Artist: {masterA}%</span>
                      <span>Producer: {masterB}%</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-parchment p-6">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-faint">
                  Pre-filled contract preview
                </p>
                <p className="mt-2 font-display text-2xl font-bold text-ink">
                  Split Sheet Agreement
                </p>
                <div className="mt-4 space-y-2.5 rounded-xl border border-line bg-white p-4 text-xs">
                  <div className="flex justify-between border-b border-line pb-2">
                    <span className="font-semibold text-ink">Composition Total</span>
                    <span className="font-bold text-success">{writerA + writerB}.00%</span>
                  </div>
                  <div className="flex justify-between border-b border-line pb-2">
                    <span className="font-semibold text-ink">Master Recording Total</span>
                    <span className="font-bold text-success">{masterA + masterB}.00%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-soft">Vault Security</span>
                    <span className="font-semibold text-ink">Private RLS + Signed PDF Upload</span>
                  </div>
                </div>
                <Link
                  href={`/signup?next=${encodeURIComponent("/app/contracts/new?template=split-sheet")}`}
                  className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-deep"
                >
                  Save &amp; export split sheet PDF <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}

          {labTab === "epk" && (
            <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
              <div className="space-y-4">
                <h3 className="font-display text-2xl font-bold text-ink">
                  One artist record. Three tailored press kits.
                </h3>
                <p className="text-sm text-ink-soft">
                  Bookers do not read the same pitch as music editors or sync supervisors. Switch variants below to see how Artispreneur formats your EPK web page and 3-page PDF.
                </p>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(EPK_VARIANTS) as Array<keyof typeof EPK_VARIANTS>).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setEpkVariant(k)}
                      className={cn(
                        "rounded-full px-4 py-2 text-xs font-semibold transition-colors",
                        epkVariant === k
                          ? "bg-ink text-white"
                          : "border border-line bg-muted/40 text-ink hover:border-ink/40",
                      )}
                    >
                      {EPK_VARIANTS[k].label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-muted/35 p-6">
                <span className="rounded-full bg-gold-soft px-3 py-1 text-[11px] font-bold text-gold-ink">
                  {currentEpk.label} Variant
                </span>
                <p className="mt-3 text-sm font-semibold text-ink">{currentEpk.focus}</p>
                <ul className="mt-4 space-y-2">
                  {currentEpk.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2 text-xs text-ink-soft">
                      <CheckCircle className="h-4 w-4 shrink-0 text-success" weight="fill" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-faint">
                    <Plug className="h-3.5 w-3.5 text-brand" />
                    {currentEpk.cta}
                  </span>
                  <Link
                    href={`/signup?next=${encodeURIComponent("/services/create-an-epk")}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-deep"
                  >
                    Build my EPK free <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          {labTab === "skills" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {desks.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDeskFilter(d)}
                      className={cn(
                        "rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors",
                        deskFilter === d
                          ? "bg-ink text-white"
                          : "border border-line bg-muted/40 text-ink-soft hover:text-ink",
                      )}
                    >
                      {d}
                    </button>
                  ))}
                </div>
                <Link href="/services" className="text-xs font-bold text-brand hover:underline">
                  Browse all {skills.length} skills
                </Link>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {shownSkills.map((sk) => (
                  <Link
                    key={sk.slug}
                    href={`/services/${sk.slug}`}
                    className="group flex flex-col justify-between rounded-2xl border border-line bg-muted/25 p-5 transition-colors hover:border-brand/50 hover:bg-white"
                  >
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-brand">
                        {sk.category}
                      </span>
                      <h4 className="mt-1.5 font-display text-lg font-bold text-ink group-hover:text-brand">
                        {sk.name}
                      </h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">{sk.tagline}</p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-ink">
                      Run free in Workspace <ArrowRight className="h-3.5 w-3.5 text-brand" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Objection-Crushing FAQ Accordion + Sticky Conversion Bar        */
/* ------------------------------------------------------------------ */

const LANDING_FAQS = [
  {
    q: "Do I keep 100% ownership of my masters, publishing, and contracts?",
    a: "Yes. Artispreneur never takes a cut of your masters, royalties, or bookings. Every contract, split sheet, and catalog export stays in your private Artist Vault.",
  },
  {
    q: "Why should I pay $20/mo when I already have ChatGPT?",
    a: "Generic chat threads forget your songs, invent fake venues, and cannot validate 100.00% dual-pool splits or connect to your Gmail and Google Drive with human approval gates. Artispreneur keeps one permanent artist record and runs 48+ specialized music business playbooks.",
  },
  {
    q: "Does Artie send emails or post to my accounts automatically?",
    a: "Never without your approval. Connected-app read actions pull live context right away, while every outbound email, calendar invite, or social post pauses as an approval card until you click Approve.",
  },
  {
    q: "Can labels, managers, and agencies isolate multiple artists?",
    a: "Label and team features are developing. Keep each artist's private records in their own account until multi-artist access is available.",
  },
  {
    q: "Can I start for free and cancel anytime?",
    a: "Yes. Creating your artist record, running the business registration wizard, and previewing playbooks costs $0. Paid plans are billed via Stripe and can be canceled anytime.",
  },
];

export function LandingFaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="py-20 lg:py-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">
            Frequently asked questions
          </h2>
          <p className="mt-3 text-base text-ink-soft">
            Clear answers on ownership, pricing, security, and integrations.
          </p>
        </div>

        <div className="mt-10 space-y-3">
          {LANDING_FAQS.map((item, i) => {
            const open = openIdx === i;
            return (
              <div key={item.q} className="rounded-2xl border border-line bg-white">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenIdx(open ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                >
                  <span className="font-display text-lg font-bold text-ink">{item.q}</span>
                  <CaretDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-ink-soft transition-transform",
                      open && "rotate-180 text-brand",
                    )}
                  />
                </button>
                {open && (
                  <div className="border-t border-line/60 px-6 py-4 text-sm leading-relaxed text-ink-soft">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function StickyConversionBar() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const checklist = document.getElementById("artist-readiness-heading")?.closest("section");
    const updateVisibility = () => {
      const bounds = checklist?.getBoundingClientRect();
      // Leave the space the floating CTA can occupy clear while readers use
      // the checklist. The header and in-page signup links remain available.
      const blocksChecklist = bounds && bounds.bottom > 0 && bounds.top < window.innerHeight;
      setVisible(window.scrollY > 720 && !blocksChecklist);
    };
    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    window.addEventListener("resize", updateVisibility);
    return () => {
      window.removeEventListener("scroll", updateVisibility);
      window.removeEventListener("resize", updateVisibility);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-4 z-40 mx-auto max-w-2xl px-4 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-full border border-line bg-white/95 px-5 py-2.5 shadow-ap-xl backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-brand text-white">
            <Sparkle className="h-3.5 w-3.5" weight="fill" />
          </span>
          <p className="text-xs font-semibold text-ink sm:text-sm">
            48+ music business playbooks &amp; private Artist Vault
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/#pricing"
            className="hidden rounded-full border border-line bg-muted/60 px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-ink/40 sm:inline-flex"
          >
            $20/mo All-Access
          </Link>
          <Link
            href="/signup?next=/intake"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-brand-deep"
          >
            Start free <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
