"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CaretLeft, CaretRight, ArrowSquareOut } from "@phosphor-icons/react";
import { SectionHeading } from "@/components/marketing/SectionHeading";

/**
 * EPK template showcase — a rotating carousel embedding the ACTUAL EPK
 * template HTMLs as live iframes inside browser-frame mocks. Real templates,
 * not mockups: the Luh Kel template system Patrick ships with EPK Builder.
 * Captions are explicit that the artist content is sample/demo content.
 */

interface Slide {
  id: string;
  template: string;
  headline: string;
  caption: string;
  /** Hydrated static HTML for the in-page iframe preview (zero `{{`). */
  previewSrc: string;
  /** Canonical public URL opened by "Open full preview". */
  href: string;
}

const SLIDES: Slide[] = [
  {
    id: "general",
    template: "General",
    headline: "The story-first EPK",
    caption:
      "For press, labels, and playlists — hero, stats, bio, music, releases, timeline, and contact. Shown with sample artist content.",
    previewSrc: "/epk-showcase/general.html",
    href: "/epk/general",
  },
  {
    id: "booking",
    template: "Booking",
    headline: "The buyer-facing EPK",
    caption:
      "For venues, promoters, and festivals — set lengths, audience stats, dates, packages, and the advance checklist. Shown with sample artist content.",
    previewSrc: "/epk-showcase/booking.html",
    href: "/epk/booking",
  },
  {
    id: "partnerships",
    template: "Partnerships",
    headline: "The brand-facing EPK",
    caption:
      "For sponsors and agencies — audience demographics, brand wall, and activation formats. Shown with sample artist content.",
    previewSrc: "/epk-showcase/partnerships.html",
    href: "/epk/partnerships",
  },
];

const ROTATE_MS = 6000;
/** Internal iframe canvas size; scaled to the container width. */
const FRAME_W = 1280;
const FRAME_H = 800;

function BrowserFrame({ slide, active }: { slide: Slide; active: boolean }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / FRAME_W);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={wrapRef}
      className="overflow-hidden rounded-ap border border-line bg-card shadow-ap"
    >
      {/* Browser chrome */}
      <div className="flex items-center gap-3 border-b border-line bg-muted px-4 py-2.5">
        <div className="flex gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-ink-faint/40" />
          <span className="h-2.5 w-2.5 rounded-full bg-ink-faint/40" />
          <span className="h-2.5 w-2.5 rounded-full bg-ink-faint/40" />
        </div>
        <p className="truncate rounded-full bg-bg px-4 py-1 text-xs text-ink-faint">
          artispreneur.com/epk/{slide.id} · live template preview
        </p>
        <span className="ml-auto hidden shrink-0 items-center gap-1.5 rounded-full bg-gold-soft px-2.5 py-1 text-[11px] font-semibold text-ink sm:inline-flex">
          Sample artist content
        </span>
      </div>
      {/* Scaled live preview */}
      <div style={{ height: scale > 0 ? FRAME_H * scale : 320 }}>
        {scale > 0 && (
          <iframe
            title={`${slide.template} EPK template — live preview with sample artist content`}
            src={active ? slide.previewSrc : undefined}
            loading="lazy"
            sandbox="allow-scripts"
            scrolling="no"
            aria-hidden={!active}
            tabIndex={active ? 0 : -1}
            style={{
              width: FRAME_W,
              height: FRAME_H,
              border: 0,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
              pointerEvents: active ? "auto" : "none",
            }}
          />
        )}
      </div>
    </div>
  );
}

export function EpkShowcase() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const count = SLIDES.length;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const go = useCallback(
    (next: number) => setIndex(((next % count) + count) % count),
    [count]
  );

  useEffect(() => {
    if (paused || reducedMotion) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), ROTATE_MS);
    return () => clearInterval(t);
  }, [paused, reducedMotion, count]);

  const slide = SLIDES[index];

  return (
    <section
      aria-roledescription="carousel"
      aria-label="EPK template showcase"
      className="border-b border-line bg-muted"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <SectionHeading
          eyebrow="Real templates, real value"
          title="This is what your EPK can look like."
          sub="Three production templates from the EPK Builder — not mockups, the actual pages. They rotate below; open any of them full-screen."
          align="center"
          className="mb-10"
        />

        <div className="relative">
          <BrowserFrame key={slide.id} slide={slide} active />

          {/* Arrows */}
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Previous template"
            className="absolute left-3 top-1/2 hidden -translate-y-1/2 rounded-full border border-line bg-card p-2.5 text-ink shadow-ap transition-colors hover:bg-muted sm:block"
          >
            <CaretLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Next template"
            className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-full border border-line bg-card p-2.5 text-ink shadow-ap transition-colors hover:bg-muted sm:block"
          >
            <CaretRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Caption + controls */}
        <div className="mt-6 flex flex-col items-center gap-4 text-center">
          <div key={slide.id} className="animate-fade-in">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
              {slide.template}
            </p>
            <h3 className="mt-1 font-display text-2xl font-bold text-ink">
              {slide.headline}
            </h3>
            <p className="mx-auto mt-2 max-w-2xl text-ink-soft">{slide.caption}</p>
          </div>
          <div className="flex items-center gap-2" role="tablist" aria-label="Choose template">
            {SLIDES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Show ${s.template} template`}
                onClick={() => go(i)}
                className={`h-2.5 rounded-full transition-all ${
                  i === index ? "w-8 bg-brand" : "w-2.5 bg-ink-faint/40 hover:bg-ink-faint"
                }`}
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/intake"
              className="rounded-ap bg-brand px-6 py-3 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
            >
              Build yours →
            </Link>
            <a
              href={slide.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-ap border border-line bg-card px-5 py-3 font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
            >
              Open full preview
              <ArrowSquareOut className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
