"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BrandLockup } from "@/components/ui/primitives";
import { SLIDE_VIEWS } from "@/components/investors/slides";
import {
  ARTIST_EPKS_URL,
  INVESTOR_EMAIL,
  INVESTOR_MAILTO,
  INVESTOR_SLIDES,
  LIVE_PLATFORM_URL,
} from "@/lib/investors/deck";
import "@/components/investors/investors.css";

type ViewMode = "deck" | "scroll";

function clampSlide(n: number) {
  return Math.min(INVESTOR_SLIDES.length - 1, Math.max(0, n));
}

function slideFromHash(): number {
  if (typeof window === "undefined") return 0;
  const raw = window.location.hash.replace(/^#/, "");
  const named = INVESTOR_SLIDES.findIndex((slide) => slide.id === raw);
  if (named >= 0) return named;
  const numeric = Number(raw.replace(/^slide-/, ""));
  if (Number.isFinite(numeric) && numeric >= 1) return clampSlide(numeric - 1);
  return 0;
}

export function InvestorsDeck() {
  const [mode, setMode] = useState<ViewMode>("deck");
  const [index, setIndex] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const slide = INVESTOR_SLIDES[index];
  const progress = ((index + 1) / INVESTOR_SLIDES.length) * 100;

  const goTo = useCallback((next: number, updateHash = true) => {
    const clamped = clampSlide(next);
    setIndex(clamped);
    if (updateHash && typeof window !== "undefined") {
      const id = INVESTOR_SLIDES[clamped].id;
      window.history.replaceState(null, "", `#${id}`);
    }
    if (mode === "scroll") {
      document.getElementById(`slide-${INVESTOR_SLIDES[clamped].id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      document.getElementById(`slide-${INVESTOR_SLIDES[clamped].id}`)?.scrollTo({ top: 0 });
    }
  }, [mode]);

  const switchMode = useCallback((next: ViewMode) => {
    setMode(next);
    window.scrollTo({ top: 0 });
    if (next === "scroll") {
      requestAnimationFrame(() => {
        document.getElementById(`slide-${INVESTOR_SLIDES[index].id}`)?.scrollIntoView({ behavior: "auto", block: "start" });
      });
    }
  }, [index]);

  useEffect(() => {
    setIndex(slideFromHash());
    if (window.matchMedia("(max-width: 767px)").matches) setMode("scroll");
    const onHash = () => setIndex(slideFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (mode !== "scroll") return;
    const syncFromScroll = () => {
      const offset = 128;
      let current = 0;
      INVESTOR_SLIDES.forEach((item, i) => {
        const el = document.getElementById(`slide-${item.id}`);
        if (el && el.getBoundingClientRect().top <= offset) current = i;
      });
      const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 12;
      if (nearBottom) current = INVESTOR_SLIDES.length - 1;
      setIndex(current);
      const id = INVESTOR_SLIDES[current].id;
      if (window.location.hash !== `#${id}`) {
        window.history.replaceState(null, "", `#${id}`);
      }
    };
    syncFromScroll();
    window.addEventListener("scroll", syncFromScroll, { passive: true });
    return () => window.removeEventListener("scroll", syncFromScroll);
  }, [mode]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (event.key === "Escape") {
        setDrawerOpen(false);
        return;
      }
      if (mode !== "deck") return;
      if (event.key === "ArrowRight" || event.key === "PageDown" || event.key === " ") {
        event.preventDefault();
        goTo(index + 1);
      } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        goTo(index - 1);
      } else if (event.key === "Home") {
        event.preventDefault();
        goTo(0);
      } else if (event.key === "End") {
        event.preventDefault();
        goTo(INVESTOR_SLIDES.length - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, index, mode]);

  const darkChrome = mode === "deck" && (index === 0 || index === INVESTOR_SLIDES.length - 1);

  const dots = useMemo(
    () =>
      INVESTOR_SLIDES.map((item, i) => (
        <button
          key={item.id}
          type="button"
          aria-label={`Go to slide ${item.number}: ${item.nav}`}
          aria-current={i === index ? "true" : undefined}
          onClick={() => goTo(i)}
          className={`h-2.5 rounded-full transition-all ${i === index ? "w-6 bg-brand" : "w-2.5 bg-line hover:bg-gold"}`}
        />
      )),
    [goTo, index],
  );

  return (
    <div className={`inv-root ${mode === "scroll" ? "inv-scroll" : "inv-deck"}`}>
      <header className="inv-header inv-no-print">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLockup href="/" size={28} />
            <span className="hidden truncate text-xs font-semibold uppercase tracking-[0.12em] text-ink-faint sm:inline">
              Investor Presentation
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="hidden rounded-full border border-line p-0.5 sm:flex" role="group" aria-label="View mode">
              <button
                type="button"
                onClick={() => switchMode("deck")}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${mode === "deck" ? "bg-brand text-white" : "text-ink-soft"}`}
              >
                Slide Deck
              </button>
              <button
                type="button"
                onClick={() => switchMode("scroll")}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${mode === "scroll" ? "bg-brand text-white" : "text-ink-soft"}`}
              >
                Scroll View
              </button>
            </div>
            <button
              type="button"
              className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink sm:hidden"
              onClick={() => switchMode(mode === "deck" ? "scroll" : "deck")}
            >
              {mode === "deck" ? "Scroll" : "Deck"}
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink"
            >
              Slides
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink md:inline-flex"
            >
              Print / PDF
            </button>
            <a
              href={INVESTOR_MAILTO}
              className="inline-flex whitespace-nowrap rounded-full bg-brand px-3 py-1.5 text-xs font-semibold text-white"
            >
              Data room
            </a>
          </div>
        </div>
        <div className="inv-progress" aria-hidden="true">
          <span style={{ width: `${mode === "deck" ? progress : 100}%` }} />
        </div>
      </header>

      <div className="inv-links inv-no-print mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 text-xs text-ink-soft sm:px-6">
        <a href={LIVE_PLATFORM_URL} className="font-semibold text-brand hover:underline">
          artispreneur.com
        </a>
        <a href={ARTIST_EPKS_URL} className="font-semibold text-brand hover:underline">
          artistepks.com
        </a>
        <a href={INVESTOR_MAILTO} className="font-semibold text-brand hover:underline">
          {INVESTOR_EMAIL}
        </a>
        <span className="text-ink-faint">Angel / VC intros and data room requests</span>
      </div>

      <main
        id="main-content"
        className={mode === "deck" ? `inv-stage ${darkChrome ? "inv-slide-dark" : "bg-white"}` : undefined}
      >
        {SLIDE_VIEWS.map((View, i) => {
          const meta = INVESTOR_SLIDES[i];
          const dark = i === 0 || i === INVESTOR_SLIDES.length - 1;
          const active = i === index;
          const hideInDeck = mode === "deck" && !active;
          return (
            <section
              key={meta.id}
              id={`slide-${meta.id}`}
              hidden={hideInDeck}
              className={`inv-slide ${dark ? "inv-slide-dark" : "bg-white"} ${mode === "deck" && active ? "inv-slide-enter overflow-y-auto" : ""}`}
              aria-roledescription="slide"
              aria-label={`Slide ${meta.number} of ${INVESTOR_SLIDES.length}: ${meta.nav}`}
              aria-hidden={hideInDeck ? true : undefined}
            >
              <View />
            </section>
          );
        })}
        <p className="sr-only" aria-live="polite">
          Slide {slide.number} of {INVESTOR_SLIDES.length}: {slide.title}
        </p>
      </main>

      <footer className="inv-footer inv-no-print">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            disabled={index === 0}
            className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink disabled:opacity-40"
          >
            Previous
          </button>
          <div className="hidden items-center gap-1.5 md:flex">{dots}</div>
          <p className="text-xs font-semibold text-ink-soft md:hidden">
            {index + 1} / {INVESTOR_SLIDES.length}
          </p>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            disabled={index === INVESTOR_SLIDES.length - 1}
            className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </footer>

      {drawerOpen ? (
        <div className="inv-drawer inv-no-print">
          <button type="button" className="absolute inset-0 bg-ink/50" aria-label="Close slide list" onClick={() => setDrawerOpen(false)} />
          <nav className="absolute right-0 top-0 flex h-full w-[min(100%,320px)] flex-col bg-white shadow-ap-xl" aria-label="Jump to slide">
            <div className="flex items-center justify-between border-b border-line px-4 py-4">
              <p className="font-display text-lg font-bold text-ink">Jump to slide</p>
              <button type="button" onClick={() => setDrawerOpen(false)} className="text-sm font-semibold text-brand">
                Close
              </button>
            </div>
            <ol className="flex-1 overflow-y-auto p-3">
              {INVESTOR_SLIDES.map((item, i) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      goTo(i);
                      setDrawerOpen(false);
                    }}
                    className={`mb-1 flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left ${
                      i === index ? "bg-gold-soft" : "hover:bg-muted"
                    }`}
                  >
                    <span className="w-6 shrink-0 text-xs font-bold text-brand">{String(item.number).padStart(2, "0")}</span>
                    <span>
                      <span className="block text-sm font-semibold text-ink">{item.nav}</span>
                      <span className="block text-xs text-ink-soft">{item.title}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
