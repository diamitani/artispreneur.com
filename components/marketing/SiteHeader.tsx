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
    <header
      className={cn(
        "sticky top-0 z-50 border-b transition-colors duration-200",
        scrolled || menuOpen
          ? "border-line bg-white/95 backdrop-blur-md"
          : "border-transparent bg-white/85 backdrop-blur-sm",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandLockup size={34} />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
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

        <div className="flex items-center gap-2.5">
          <Link
            href={signedIn ? "/app/home" : "/login"}
            className="hidden whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:text-ink md:inline-flex"
          >
            {signedIn ? "Workspace" : "Log in"}
          </Link>
          <Link
            href="/solutions#enterprise"
            className="hidden whitespace-nowrap rounded-full border border-line bg-muted/60 px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-ink/30 hover:bg-muted sm:inline-flex"
          >
            Enterprise
          </Link>
          <Link
            href={signedIn ? "/app/rostr" : "/intake"}
            className="inline-flex h-10 items-center whitespace-nowrap rounded-full bg-brand px-5 text-sm font-semibold text-white shadow-ap transition-all hover:bg-brand-deep active:scale-[0.98]"
          >
            {signedIn ? "Open ROSTR" : "Get started"}
          </Link>
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-full text-ink transition hover:bg-muted lg:hidden"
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
          className="border-t border-line bg-white px-4 pb-6 pt-3 lg:hidden"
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
