"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { List, X } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { BrandLockup } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

/**
 * Avvyren-aligned Artispreneur navigation: single-line, <= 72px height,
 * connecting Product, Solutions (Indie + Enterprise), Academy, Pricing, and About.
 */
const PRIMARY_NAV = [
  { label: "Product", href: "/product" },
  { label: "Solutions", href: "/solutions" },
  { label: "Academy", href: "/academy" },
  { label: "Pricing", href: "/pricing" },
  { label: "About", href: "/about" },
];

const SECONDARY_MOBILE_NAV = [
  { label: "Enterprise & Labels", href: "/solutions#enterprise" },
  { label: "Press & MCP", href: "/press" },
];

export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  const [signedIn, setSignedIn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let active = true;
    void fetch("/api/intake", { cache: "no-store" })
      .then((r) => {
        if (active) setSignedIn(r.ok);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-50 px-2 pt-3 sm:px-4">
      <div
        className={cn(
          "mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 rounded-full border bg-elevated pl-3 pr-1.5 transition-shadow sm:gap-4 duration-200 sm:pl-5",
          scrolled || menuOpen
            ? "border-line shadow-ap-lg"
            : "border-line shadow-ap",
        )}
      >
        <BrandLockup size={30} className="min-w-0 shrink-0 [&>span]:text-base min-[360px]:[&>span]:text-[1.15rem] min-[400px]:[&>span]:text-[1.35rem]" />

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
          {PRIMARY_NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                  active ? "bg-muted text-brand font-semibold" : "text-ink-soft hover:bg-muted/70 hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Link
            href={signedIn ? "/app/home" : "/login"}
            className="hidden whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:text-ink md:inline-flex"
          >
            {signedIn ? "Workspace" : "Log in"}
          </Link>
          <Link
            href="/solutions#enterprise"
            className="hidden whitespace-nowrap rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-ink/30 hover:bg-muted sm:inline-flex"
          >
            Enterprise
          </Link>
          <Link
            href={signedIn ? "/app/rostr" : "/intake"}
            className="inline-flex h-10 items-center whitespace-nowrap rounded-full bg-brand px-3 text-sm sm:h-11 sm:px-5 font-semibold text-white shadow-ap transition-all hover:bg-brand-deep active:scale-[0.98]"
          >
            {signedIn ? <><span className="sm:hidden">Workspace</span><span className="hidden sm:inline">Open your workspace</span></> : "Get started"}
          </Link>
          <button
            type="button"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink transition hover:bg-muted lg:hidden"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-primary-navigation"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <List className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-primary-navigation"
          className="mx-auto mt-2 max-w-6xl rounded-3xl border border-line bg-elevated px-5 pb-5 pt-2 shadow-ap-lg lg:hidden"
          aria-label="Mobile primary"
        >
          <ul className="mx-auto grid max-w-7xl divide-y divide-line">
            {PRIMARY_NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="block py-3.5 text-base font-semibold text-ink transition-colors hover:text-brand"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            {SECONDARY_MOBILE_NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="block py-3.5 text-base font-semibold text-ink transition-colors hover:text-brand"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href={signedIn ? "/app/home" : "/login"}
                className="block py-3.5 text-sm font-semibold text-ink-soft"
              >
                {signedIn ? "Open Workspace" : "Log in"}
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
