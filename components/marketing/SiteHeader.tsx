"use client";

import Link from "next/link";
import Image from "next/image";
import { List, X } from "@phosphor-icons/react";
import { useEffect, useState } from "react";

const NAV = [
  { label: "How it works", href: "/#operating-model" },
  { label: "Skills", href: "/#skills-marketplace" },
  { label: "Prompts", href: "/prompts" },
  { label: "Artists", href: "/artists" },
  { label: "Directory", href: "/directory" },
  { label: "Academy", href: "/academy" },
  { label: "Pricing", href: "/pricing" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-3" onClick={closeMenu}>
          <Image
            src="/artispreneur-logo.png"
            alt="Artispreneur"
            width={160}
            height={40}
            className="h-10 w-auto"
            priority
          />
          <span className="hidden text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint sm:inline">
            Art Means Business.
          </span>
        </Link>
        <nav className="hidden items-center gap-5 lg:flex" aria-label="Primary">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-ink-soft transition-colors hover:text-brand"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/login"
            className="hidden text-sm font-medium text-ink-soft transition-colors hover:text-brand md:inline"
          >
            Log in
          </Link>
          <Link
            href="/intake"
            className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
          >
            Get my roadmap
          </Link>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-ap border border-line text-ink transition hover:border-brand hover:text-brand lg:hidden"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <List className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>
      {menuOpen && (
        <nav
          id="mobile-primary-navigation"
          className="border-t border-line bg-card px-4 py-4 shadow-ap lg:hidden"
          aria-label="Mobile primary"
        >
          <div className="mx-auto grid max-w-6xl gap-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMenu}
                className="rounded-ap px-3 py-3 text-sm font-semibold text-ink-soft transition hover:bg-muted hover:text-brand"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/login"
              onClick={closeMenu}
              className="rounded-ap px-3 py-3 text-sm font-semibold text-ink-soft transition hover:bg-muted hover:text-brand md:hidden"
            >
              Log in
            </Link>
            <Link
              href="/services"
              onClick={closeMenu}
              className="rounded-ap px-3 py-3 text-sm font-semibold text-ink-soft transition hover:bg-muted hover:text-brand"
            >
              Browse skills
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
