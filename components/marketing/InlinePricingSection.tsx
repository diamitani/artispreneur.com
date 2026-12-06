"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Buildings, CheckCircle, MusicNotes, ShieldCheck } from "@phosphor-icons/react";
import { CheckoutButton } from "@/components/billing/CheckoutButton";
import { ALL_ACCESS_SLUG, LABEL_SLUG, PRO_SLUG } from "@/lib/products";
import { cn } from "@/lib/utils";

export function InlinePricingSection({
  allAccessPrice,
  labelPrice,
  skillCount,
  courseCount,
  directoryLabel,
  tone = "light",
}: {
  allAccessPrice: string;
  labelPrice: string;
  skillCount: number;
  courseCount: number;
  directoryLabel: string;
  /** "dark" renders the section as an espresso band (homepage). */
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  const [focus, setFocus] = useState<"independent" | "enterprise">("independent");

  return (
    <section
      id="pricing"
      className={cn(
        "scroll-mt-20 py-20 lg:py-24",
        dark ? "hv-dark rounded-[32px] bg-[#1a1a1a] mx-2 sm:mx-4" : "border-t border-line bg-white",
      )}
    >
      <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className={cn("font-display text-3xl font-bold leading-tight sm:text-5xl", dark ? "text-white" : "text-ink")}>
            Start free. Scale when your catalog grows.
          </h2>
          <p className={cn("mt-4 text-base sm:text-lg", dark ? "text-white/70" : "text-ink-soft")}>
            Zero middleman fees on your royalties or bookings. Upgrade only when you want unlimited automation or multi-artist seats.
          </p>

          <div className="mt-6 inline-flex rounded-full border border-line bg-muted/60 p-1">
            <button
              type="button"
              onClick={() => setFocus("independent")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors",
                focus === "independent" ? "bg-white text-ink shadow-sm" : "text-ink-soft hover:text-ink",
              )}
            >
              <MusicNotes className="h-3.5 w-3.5 text-brand" />
              Independent Creator
            </button>
            <button
              type="button"
              onClick={() => setFocus("enterprise")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors",
                focus === "enterprise" ? "bg-white text-ink shadow-sm" : "text-ink-soft hover:text-ink",
              )}
            >
              <Buildings className="h-3.5 w-3.5 text-brand" />
              Label &amp; Enterprise
            </button>
          </div>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {/* Free Tier */}
          <article className="flex h-full flex-col rounded-[24px] border border-line bg-white p-8 shadow-ap">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-faint">
              Starter · Artist ID
            </p>
            <h3 className="mt-3 font-display text-2xl font-bold text-ink">Free Forever</h3>
            <p className="mt-3 font-display text-5xl font-bold text-ink">
              $0
              <span className="text-lg font-medium text-ink-soft"> / month</span>
            </p>
            <p className="mt-3 text-sm text-ink-soft">
              Save your artist record, run the EIN/LLC/PRO registration wizard, and preview any skill.
            </p>
            <ul className="mt-6 flex-1 space-y-3 text-sm text-ink-soft">
              {[
                "Saved Artist Vault & career roadmap",
                "Guided EIN ($0 federal) & LLC checklist",
                "1 free preview run per music business tool",
                "Academy previews & directory browse",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-success" weight="fill" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/signup?next=/intake"
              className="mt-8 inline-flex h-12 items-center justify-center gap-2 rounded-full border border-line bg-white px-6 text-sm font-semibold text-ink transition-colors hover:border-ink"
            >
              Create free workspace <ArrowRight className="h-4 w-4" />
            </Link>
          </article>

          {/* All-Access Tier (Highlighted) */}
          <article
            className={cn(
              "flex h-full flex-col rounded-[24px] bg-white p-8 shadow-ap-xl transition-all",
              focus === "independent" ? "border-2 border-brand" : "border border-line",
            )}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">
                Pro Indie
              </p>
              <span className="rounded-full bg-brand px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                Best value
              </span>
            </div>
            <h3 className="mt-3 font-display text-2xl font-bold text-ink">All-Access Agent</h3>
            <p className="mt-3 font-display text-5xl font-bold text-ink">
              {allAccessPrice}
              <span className="text-lg font-medium text-ink-soft"> / month</span>
            </p>
            <p className="mt-3 text-sm text-ink-soft">
              Unlock all {skillCount} music business playbooks, 7 AI specialist teams, and industry directory contact exports.
            </p>
            <ul className="mt-6 flex-1 space-y-3 text-sm text-ink-soft">
              {[
                `All ${skillCount} music business playbooks + personalized workflow guidance`,
                `${directoryLabel} industry contacts + CSV export`,
                `All ${courseCount} Academy courses + 30 pre-filled contracts`,
                "Gmail, Drive & Calendar with your approval",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" weight="fill" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <CheckoutButton
                slug={ALL_ACCESS_SLUG}
                label={`Go All-Access (${allAccessPrice}/mo)`}
                className="flex h-12 w-full items-center justify-center rounded-full bg-brand px-6 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
              />
            </div>
            <p className="mt-3 text-center text-xs text-ink-faint">
              Cancel anytime · Token usage metered transparently
            </p>
          </article>

          {/* Pro Tier */}
          <article className="flex h-full flex-col rounded-[24px] border border-line bg-white p-8 shadow-ap">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-faint">
              Pro · High-volume
            </p>
            <h3 className="mt-3 font-display text-2xl font-bold text-ink">Pro</h3>
            <p className="mt-3 font-display text-5xl font-bold text-ink">
              $200
              <span className="text-lg font-medium text-ink-soft"> / month</span>
            </p>
            <p className="mt-3 text-sm text-ink-soft">
              Everything in All-Access, with 20x the daily token budget and priority processing for high-volume catalogs.
            </p>
            <ul className="mt-6 flex-1 space-y-3 text-sm text-ink-soft">
              {[
                "Everything in All-Access",
                "2,000,000 daily tokens (20x All-Access capacity)",
                "Priority processing",
                "Expanded allowances across all 7 specialist teams",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" weight="fill" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <CheckoutButton
                slug={PRO_SLUG}
                label="Go Pro ($200/mo)"
                className="flex h-12 w-full items-center justify-center rounded-full bg-brand px-6 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
              />
            </div>
            <p className="mt-3 text-center text-xs text-ink-faint">
              Cancel anytime · Token usage metered transparently
            </p>
          </article>

          {/* Label / Enterprise Tier */}
          <article
            className={cn(
              "flex h-full flex-col rounded-[24px] bg-parchment p-8 shadow-ap transition-all",
              focus === "enterprise" ? "border-2 border-brand shadow-ap-xl" : "border border-line",
            )}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold-ink">
                Enterprise &amp; Agency
              </p>
              {focus === "enterprise" && (
                <span className="rounded-full bg-ink px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                  Recommended
                </span>
              )}
            </div>
            <h3 className="mt-3 font-display text-2xl font-bold text-ink">Label Roster</h3>
            <p className="mt-3 font-display text-5xl font-bold text-ink">
              {labelPrice}
              <span className="text-lg font-medium text-ink-soft"> / mo / seat</span>
            </p>
            <p className="mt-3 text-sm text-ink-soft">
              Built for indie labels, managers, and agencies running multiple artist careers at scale.
            </p>
            <ul className="mt-6 flex-1 space-y-3 text-sm text-ink-soft">
              {[
                "Artist profiles and team planning tools",
                "Custom agency music business playbooks across your roster",
                "Manager role governance & team seats",
                "Background work with approval before sharing",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-ink" weight="fill" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <CheckoutButton
                slug={LABEL_SLUG}
                label="Start Label Workspace"
                className="flex h-12 w-full items-center justify-center rounded-full bg-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-black"
              />
            </div>
            <p className="mt-3 text-center text-xs text-ink-faint">
              Add or remove artist seats anytime
            </p>
          </article>
        </div>

        <div className={cn("mt-8 flex flex-wrap items-center justify-center gap-6 text-xs font-medium", dark ? "text-white/75" : "text-ink-soft")}>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-success" weight="fill" />
            100% master &amp; publishing ownership stays yours
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-success" weight="fill" />
            Stripe PCI-compliant checkout
          </span>
          <Link href="/pricing" className={cn("font-bold hover:underline", dark ? "text-gold" : "text-brand")}>
            Full comparison &amp; Directory CSV export
          </Link>
        </div>
      </div>
    </section>
  );
}
