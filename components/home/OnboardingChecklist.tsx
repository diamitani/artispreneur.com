"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle,
  Circle,
  ArrowRight,
  Sparkle,
  MusicNotes,
  Signature,
  Newspaper,
  Storefront,
  IdentificationCard,
  CaretDown,
  CaretUp,
} from "@phosphor-icons/react";

export interface OnboardingStatusProps {
  hasProfile: boolean;
  trackCount: number;
  contractCount: number;
  epkCount: number;
  hasReadyEpk?: boolean;
  hasStripeConnect?: boolean;
  artistName?: string;
}

interface StepItem {
  id: string;
  title: string;
  description: string;
  href: string;
  ctaText: string;
  done: boolean;
  icon: React.ElementType;
  timeEstimate: string;
}

export function OnboardingChecklist({
  hasProfile,
  trackCount,
  contractCount,
  epkCount,
  hasReadyEpk = false,
  hasStripeConnect = false,
  artistName = "",
}: OnboardingStatusProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  const steps: StepItem[] = [
    {
      id: "profile",
      title: "Set up your Artist Identity & Business Profile",
      description: "Answer 11 quick questions so every contract, EPK, and agent knows your legal name, PRO, and career goals.",
      href: hasProfile ? "/app/vault/identity" : "/intake",
      ctaText: hasProfile ? "Review Profile" : "Complete Profile",
      done: hasProfile,
      icon: IdentificationCard,
      timeEstimate: "3 min",
    },
    {
      id: "catalog",
      title: "Upload your first Master Track to the Vault",
      description: "Store your lossless audio, assign ISRCs, and lock down metadata in your private master vault.",
      href: "/app/catalog/upload",
      ctaText: trackCount > 0 ? "Add Another Track" : "Upload Audio",
      done: trackCount > 0,
      icon: MusicNotes,
      timeEstimate: "2 min",
    },
    {
      id: "splits",
      title: "Create a 100.00% Dual-Pool Split Sheet Agreement",
      description: "Prepare proposed master and publishing splits for all contributors to review. A saved draft is not a signed agreement.",
      href: "/app/vault/contracts/new?template=split-sheet",
      ctaText: contractCount > 0 ? "View Agreements" : "Generate Split Sheet",
      done: contractCount > 0,
      icon: Signature,
      timeEstimate: "2 min",
    },
    {
      id: "epk",
      title: "Build your Multi-Audience Electronic Press Kit (EPK)",
      description: "Build a private EPK draft for your audience. Download HTML or use your browser to Save as PDF; review missing facts before sharing.",
      href: "/app/epk",
      ctaText: epkCount > 0 ? "Manage EPK" : "Build Press Kit",
      done: hasReadyEpk,
      icon: Newspaper,
      timeEstimate: "3 min",
    },
    {
      id: "storefront",
      title: "Connect Stripe V2 Storefront & Monetization",
      description: "Sell master stems, merch, and booking services with direct creator payouts and review the provider requirements and fees before activating.",
      href: "/connect/dashboard",
      ctaText: hasStripeConnect ? "Creator Hub" : "Connect Stripe",
      done: hasStripeConnect,
      icon: Storefront,
      timeEstimate: "2 min",
    },
  ];

  const completedCount = steps.filter((s) => s.done).length;
  const progressPercent = Math.round((completedCount / steps.length) * 100);
  const isAllComplete = completedCount === steps.length;

  return (
    <section
      aria-labelledby="onboarding-heading"
      className="overflow-hidden rounded-2xl border border-line bg-card shadow-ap transition-all duration-200"
    >
      {/* Header Banner */}
      <div className="flex items-center justify-between border-b border-line bg-elevated px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-soft text-brand">
            <Sparkle className="h-5 w-5" weight="fill" aria-hidden="true" />
          </div>
          <div>
            <h2 id="onboarding-heading" className="font-display text-lg font-bold text-ink">
              {isAllComplete
                ? "Your Foundation is Whole (1.0) 🎉"
                : artistName
                ? `${artistName}'s Quick-Start Roadmap`
                : "Artist Business Foundation Checklist"}
            </h2>
            <p className="text-xs text-ink-soft">
              {isAllComplete
                ? "All 5 core foundation milestones completed. You are ready to multiply with outreach & campaigns!"
                : `${completedCount} of ${steps.length} milestones completed (${progressPercent}% wholeness).`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Progress Pill */}
          <div className="hidden items-center gap-2 sm:flex">
            <div className="h-2 w-24 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100} aria-label="Onboarding Progress">
              <div
                className="h-full bg-brand transition-all duration-500 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="font-mono text-xs font-bold text-ink">{progressPercent}%</span>
          </div>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            aria-expanded={isExpanded}
            aria-controls="onboarding-step-list"
            className="rounded-lg p-1.5 text-ink-soft hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            title={isExpanded ? "Collapse checklist" : "Expand checklist"}
          >
            {isExpanded ? (
              <CaretUp className="h-5 w-5" aria-hidden="true" />
            ) : (
              <CaretDown className="h-5 w-5" aria-hidden="true" />
            )}
            <span className="sr-only">{isExpanded ? "Collapse checklist" : "Expand checklist"}</span>
          </button>
        </div>
      </div>

      {/* Steps List */}
      {isExpanded && (
        <div id="onboarding-step-list" className="p-4 sm:p-6">
          <ul className="grid gap-3 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {steps.map((step, index) => {
              const StepIcon = step.icon;
              return (
                <li
                  key={step.id}
                  className={`relative flex flex-col justify-between rounded-xl border p-4 transition-all duration-150 ${
                    step.done
                      ? "border-emerald-500/20 bg-emerald-950/10"
                      : "border-line bg-bg hover:border-brand/40"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-faint">
                        <StepIcon className="h-4 w-4 text-brand" aria-hidden="true" />
                        Step 0{index + 1}
                      </span>
                      <span className="text-[11px] font-medium text-ink-faint">
                        ~{step.timeEstimate}
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-sm font-semibold text-ink line-clamp-2">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-soft line-clamp-3">
                      {step.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-line/60 pt-3">
                    <span className="flex items-center gap-1.5 text-xs font-medium">
                      {step.done ? (
                        <>
                          <CheckCircle className="h-4 w-4 text-emerald-500" weight="fill" aria-hidden="true" />
                          <span className="text-emerald-500 font-semibold">Complete</span>
                        </>
                      ) : (
                        <>
                          <Circle className="h-4 w-4 text-ink-faint" aria-hidden="true" />
                          <span className="text-ink-faint">Action required</span>
                        </>
                      )}
                    </span>

                    <Link
                      href={step.href}
                      className={`inline-flex items-center gap-1 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded px-2 py-1 ${
                        step.done
                          ? "text-ink-soft hover:text-ink"
                          : "text-brand hover:underline"
                      }`}
                    >
                      {step.ctaText}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
