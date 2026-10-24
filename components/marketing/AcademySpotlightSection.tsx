"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle,
  Clock,
  GraduationCap,
  Play,
  ShieldCheck,
  Sparkle,
} from "@phosphor-icons/react";
import { Eyebrow } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";

export function AcademySpotlightSection() {
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <section id="academy-spotlight" className="scroll-mt-20 border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-16 lg:py-28">
        {/* Left Column: Value Proposition & CTAs */}
        <div>
          <Eyebrow>Academy & Education</Eyebrow>
          <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
            Learn the business side before you sign.
          </h2>
          <p className="mt-4 max-w-xl text-lg text-ink-soft">
            17 practical video courses that explain publishing, royalties, and business setup
            in plain English — paired with checklists so you finish the task.
          </p>

          <ul className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
            <li>
              <GraduationCap className="h-6 w-6 text-brand" aria-hidden="true" />
              <h3 className="mt-2 font-display text-lg font-bold text-ink">Zero Fluff</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                Straight to the point lessons without confusing legal jargon.
              </p>
            </li>
            <li>
              <ShieldCheck className="h-6 w-6 text-brand" aria-hidden="true" />
              <h3 className="mt-2 font-display text-lg font-bold text-ink">P.R.O. & Royalties</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                ASCAP, BMI, and SESAC walkthroughs so royalties don&apos;t get lost.
              </p>
            </li>
            <li>
              <CheckCircle className="h-6 w-6 text-brand" aria-hidden="true" />
              <h3 className="mt-2 font-display text-lg font-bold text-ink">Action Checklists</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                Every video pairs with steps in your workspace to do it immediately.
              </p>
            </li>
            <li>
              <Sparkle className="h-6 w-6 text-brand" aria-hidden="true" />
              <h3 className="mt-2 font-display text-lg font-bold text-ink">Free to Start</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                Watch essential setup courses free. Full library in All-Access.
              </p>
            </li>
          </ul>

          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href="/academy/how-to-register-with-a-p-r-o" size="lg">
              Watch free PRO lesson <ArrowRight className="h-4 w-4" />
            </ButtonLink>
            <ButtonLink href="/academy" size="lg" variant="secondary">
              Browse all 17 courses
            </ButtonLink>
          </div>

          <p className="mt-5 text-sm text-ink-soft">
            Need hands-on help?{" "}
            <Link
              href="/official"
              className="font-semibold text-brand underline decoration-brand/30 underline-offset-4 hover:decoration-brand"
            >
              Use our guided Royalty Registration walkthrough →
            </Link>
          </p>
        </div>

        {/* Right Column: Hero Course Facade & Curriculum Preview */}
        <div className="ap-paper rounded-[24px] border border-line p-4 sm:p-6" role="img" aria-label="Featured Course: How to Register with a P.R.O.">
          <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-ap">
            {/* Interactive Video Facade */}
            <div className="relative aspect-video w-full overflow-hidden bg-ink">
              {isPlaying ? (
                <iframe
                  src="https://www.youtube.com/embed/Ht4-JbRYD3A?rel=0&autoplay=1"
                  title="How to Register with a P.R.O. — Video Lesson"
                  className="size-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setIsPlaying(true)}
                  className="group relative block size-full text-left"
                  aria-label="Play How to Register with a P.R.O. video"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/covers/academy/how-to-register-with-a-p-r-o.jpg"
                    alt="How to Register with a P.R.O."
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-ink/20 transition-colors group-hover:bg-ink/10" />
                  {/* Bottom-right: a centered button covers the title baked into the cover art (found clipped on mobile, 2026-10-23). */}
                  <div className="absolute inset-0 flex items-end justify-end p-3 sm:p-4">
                    <span className="flex size-14 items-center justify-center rounded-full bg-brand text-white shadow-ap transition-transform group-hover:scale-110 sm:size-16">
                      <Play className="ml-1 h-6 w-6" weight="fill" />
                    </span>
                  </div>
                  <span className="absolute bottom-3 left-3 rounded-full bg-ink/80 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
                    Free Course Preview
                  </span>
                </button>
              )}
            </div>

            {/* Course Details & Modules */}
            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-brand">Publishing</span>
                <span className="flex items-center gap-1 text-ink-faint">
                  <Clock className="h-3.5 w-3.5" /> 8 modules • ~25 min/module
                </span>
              </div>
              <h4 className="mt-1 font-display text-xl font-bold text-ink">
                How to Register with a P.R.O.
              </h4>
              <p className="mt-1 text-xs text-ink-soft">
                ASCAP, BMI, or SESAC — pick the right PRO and register without leaving money behind.
              </p>

              {/* Module Micro-List */}
              <div className="mt-4 divide-y divide-line rounded-xl border border-line text-xs">
                <div className="flex items-center justify-between p-2.5">
                  <span className="font-semibold text-ink">01. What is a P.R.O.? (Splits & Rights)</span>
                  <span className="font-medium text-success">Free Preview</span>
                </div>
                <div className="flex items-center justify-between p-2.5">
                  <span className="font-semibold text-ink">02. Signing Up (ASCAP vs. BMI vs. SESAC)</span>
                  <span className="text-ink-faint">Walkthrough</span>
                </div>
                <div className="flex items-center justify-between p-2.5">
                  <span className="font-semibold text-ink">03. Registering Songs & Claiming Royalties</span>
                  <span className="text-ink-faint">Checklist</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
