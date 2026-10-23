"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRevenueCat } from "@/components/billing/RevenueCatProvider";
import { RevenueCatPaywallModal } from "@/components/billing/RevenueCatPaywallModal";

interface AuditQuestion {
  id: string;
  category: "Legal & Entity" | "Royalties & Rights" | "Contracts & Splits" | "Pitch & Assets" | "Sync & Catalog" | "Audience & Sales";
  question: string;
  subtext: string;
  points: number;
  fixAction: string;
  serviceSlug?: string;
}

const AUDIT_QUESTIONS: AuditQuestion[] = [
  {
    id: "pro_registered",
    category: "Royalties & Rights",
    question: "Are you registered as a Writer & Publisher with a PRO (ASCAP, BMI, SESAC, PRS)?",
    subtext: "Without this, 50% of your broadcast and live performance royalties are sitting in the 'black box'.",
    points: 15,
    fixAction: "Use Artispreneur Academy 'Royalty Architecture' course to register in 15 mins.",
    serviceSlug: "royalty-calculator",
  },
  {
    id: "soundexchange",
    category: "Royalties & Rights",
    question: "Is your artist identity registered with SoundExchange and The MLC?",
    subtext: "Collects digital performance royalties from Pandora, SiriusXM, and US streaming mechanicals.",
    points: 15,
    fixAction: "Set up SoundExchange ISRC and MLC writer mapping.",
    serviceSlug: "royalty-calculator",
  },
  {
    id: "split_sheets",
    category: "Contracts & Splits",
    question: "Do you sign written split sheets on 100% of your co-writes and producer sessions BEFORE release?",
    subtext: "Verbal agreements are the #1 cause of songs being pulled from Spotify and frozen royalty disputes.",
    points: 15,
    fixAction: "Generate legally binding Split Sheets in 60 seconds with Artispreneur Studio Agent.",
    serviceSlug: "split-sheet-generator",
  },
  {
    id: "business_entity",
    category: "Legal & Entity",
    question: "Do you have a dedicated business entity (LLC) or separate business bank account for creative income?",
    subtext: "Shields personal assets and unlocks tax deductions for studio gear, travel, and marketing.",
    points: 15,
    fixAction: "Follow the Artispreneur 3-step Business Registration Wizard.",
  },
  {
    id: "epk_live",
    category: "Pitch & Assets",
    question: "Do you have an active, one-link Electronic Press Kit (EPK) with high-res photos, bio, and streaming stats?",
    subtext: "Talent buyers, booking agents, and music journalists ignore email attachments and SoundCloud links.",
    points: 15,
    fixAction: "Build a responsive, modern EPK using Artispreneur EPK Builder.",
    serviceSlug: "epk-builder",
  },
  {
    id: "sync_metadata",
    category: "Sync & Catalog",
    question: "Do you have instrumental versions, clean edits, stems, and tagged WAVs ready for sync supervisors?",
    subtext: "Sync placements require 24-hour turnaround; untagged files are immediately disqualified.",
    points: 15,
    fixAction: "Audit catalog tags and pitch readiness in Academy Sync Masterclass.",
  },
  {
    id: "owned_audience",
    category: "Audience & Sales",
    question: "Do you own an email/SMS list of at least 250 fans that you can contact without social algorithms?",
    subtext: "Social media reach is rented; email and SMS lists drive 80%+ of direct ticket and merch sales.",
    points: 10,
    fixAction: "Launch fan capture funnels with Artispreneur Marketing Agent.",
  },
];

export function ArtispreneurAudit() {
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const { isPro } = useRevenueCat();

  const toggleAnswer = (id: string) => {
    setAnswers((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const calculateScore = () => {
    return AUDIT_QUESTIONS.reduce((total, q) => {
      return answers[q.id] ? total + q.points : total;
    }, 0);
  };

  const score = calculateScore();

  const getTierRating = (s: number) => {
    if (s >= 85) return { grade: "A+", title: "Sovereign Creative Enterprise", color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20", desc: "You have legitimate business foundations. You are ready to scale with autonomous agents, sync placement outreach, and team delegation." };
    if (s >= 60) return { grade: "B", title: "Emerging Artispreneur", color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20", desc: "You have strong creative momentum, but critical royalty leaks or asset gaps are costing you money and sync opportunities every month." };
    if (s >= 35) return { grade: "C", title: "Developing Independent", color: "text-orange-400", bg: "bg-orange-500/10 border-orange-500/20", desc: "You are operating mostly as an individual creator rather than a business. Fixing 2-3 key foundations will immediately unlock passive royalties." };
    return { grade: "D", title: "Creative Hobbyist", color: "text-rose-400", bg: "bg-rose-500/10 border-rose-500/20", desc: "Your art is unprotected and unmonetized. Let's fix your basic entity, PRO registration, and contract templates right away." };
  };

  const rating = getTierRating(score);
  const missingItems = AUDIT_QUESTIONS.filter((q) => !answers[q.id]);

  return (
    <div className="mx-auto max-w-4xl py-8 px-4 sm:px-6">
      {/* Header */}
      <div className="text-center mb-10">
        <span className="inline-block rounded-full bg-brand/10 border border-brand/20 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-brand">
          Diagnostic Assessment
        </span>
        <h1 className="mt-4 font-display text-3xl font-bold text-ink sm:text-5xl">
          The Artispreneur Business Readiness Audit
        </h1>
        <p className="mt-3 text-base sm:text-lg text-ink-soft max-w-2xl mx-auto">
          Evaluate your creative business infrastructure across rights, royalties, contracts, and pitch readiness in 2 minutes.
        </p>
      </div>

      {!submitted ? (
        <div className="space-y-6">
          <div className="rounded-ap border border-line bg-card p-6 sm:p-8 shadow-ap">
            <h2 className="text-lg font-bold text-ink mb-6 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
                ✓
              </span>
              Check all items that currently apply to your creative business:
            </h2>

            <div className="space-y-4">
              {AUDIT_QUESTIONS.map((q) => {
                const isChecked = !!answers[q.id];
                return (
                  <div
                    key={q.id}
                    onClick={() => toggleAnswer(q.id)}
                    className={`cursor-pointer rounded-xl border p-4 transition-all ${
                      isChecked
                        ? "border-brand bg-brand/5 shadow-sm"
                        : "border-line bg-card hover:border-ink-soft/40"
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}} // handled by parent div
                        className="mt-1 h-5 w-5 rounded border-line text-brand focus:ring-brand"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wider text-brand">
                            {q.category}
                          </span>
                          <span className="text-xs text-ink-faint">+{q.points} pts</span>
                        </div>
                        <p className="mt-1 text-base font-semibold text-ink">{q.question}</p>
                        <p className="mt-1 text-xs sm:text-sm text-ink-soft">{q.subtext}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 pt-6 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-xs text-ink-soft">
                Answer honestly — this creates your tailored action roadmap.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(true)}
                className="w-full sm:w-auto rounded-ap bg-brand px-8 py-3.5 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
              >
                Calculate My Score & Action Plan →
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-8 animate-in fade-in duration-300">
          {/* Score Card */}
          <div className={`rounded-ap border p-8 shadow-ap text-center ${rating.bg}`}>
            <div className="inline-flex items-center justify-center h-24 w-24 rounded-full bg-card border-2 border-line shadow-inner mb-4">
              <span className={`font-display text-4xl font-extrabold ${rating.color}`}>
                {score}
              </span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <span className={`text-xl font-bold ${rating.color}`}>Grade: {rating.grade}</span>
              <span className="text-ink-soft">·</span>
              <span className="text-xl font-bold text-ink">{rating.title}</span>
            </div>
            <p className="mt-3 text-sm sm:text-base text-ink-soft max-w-xl mx-auto">
              {rating.desc}
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-4">
              <button
                onClick={() => setSubmitted(false)}
                className="rounded-ap border border-line bg-card px-4 py-2 text-xs font-semibold text-ink hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
              >
                ↺ Retake Assessment
              </button>
              {!isPro && (
                <button
                  onClick={() => setPaywallOpen(true)}
                  className="rounded-ap bg-brand px-5 py-2 text-xs font-semibold text-white shadow-ap hover:bg-brand-deep transition"
                >
                  ⚡ Unlock Artispreneur Pro to Fix All Gaps
                </button>
              )}
            </div>
          </div>

          {/* Action Plan / Gaps to Fix */}
          <div className="rounded-ap border border-line bg-card p-6 sm:p-8 shadow-ap">
            <h2 className="font-display text-2xl font-bold text-ink mb-2">
              Your Entrepreneur Action Plan
            </h2>
            <p className="text-sm text-ink-soft mb-6">
              {missingItems.length === 0
                ? "Congratulations! You have completed all 7 foundational pillars. Use our autonomous agents to scale your operations."
                : `We identified ${missingItems.length} critical gaps in your creative business. Here is how to fix them:`}
            </p>

            <div className="space-y-4">
              {missingItems.map((item, index) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-line bg-bg/50"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand/10 text-brand text-xs font-bold">
                        {index + 1}
                      </span>
                      <span className="text-xs font-bold uppercase tracking-wider text-brand">
                        {item.category}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-ink">{item.question}</p>
                    <p className="mt-1 text-xs text-ink-soft">{item.fixAction}</p>
                  </div>

                  <div>
                    {item.serviceSlug ? (
                      <Link
                        href={`/services#${item.serviceSlug}`}
                        className="inline-block whitespace-nowrap rounded-ap bg-ink px-4 py-2 text-xs font-semibold text-bg hover:bg-brand transition-colors"
                      >
                        Launch Tool →
                      </Link>
                    ) : (
                      <Link
                        href="/academy"
                        className="inline-block whitespace-nowrap rounded-ap border border-line bg-card px-4 py-2 text-xs font-semibold text-ink hover:bg-zinc-100 transition-colors"
                      >
                        View Course →
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Pro Upgrade Promotion */}
            <div className="mt-8 rounded-xl border border-brand/20 bg-brand/5 p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div>
                <h3 className="text-base font-bold text-ink">
                  Want our AI co-pilot to handle this for you?
                </h3>
                <p className="mt-1 text-xs text-ink-soft">
                  Artispreneur Pro gives you unlimited EPK runs, split sheet generation, 41,800+ directory contacts, and 17 business courses.
                </p>
              </div>
              <button
                onClick={() => setPaywallOpen(true)}
                className="whitespace-nowrap rounded-ap bg-brand px-6 py-3 font-semibold text-white shadow-ap hover:bg-brand-deep transition"
              >
                {isPro ? "Go to Agent Console" : "Upgrade to All-Access ($96.45/year)"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Paywall Modal */}
      <RevenueCatPaywallModal
        isOpen={paywallOpen}
        onClose={() => setPaywallOpen(false)}
      />
    </div>
  );
}
