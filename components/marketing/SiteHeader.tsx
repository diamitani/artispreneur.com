"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { List, X } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { BrandLockup } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { ARTIST_DIRECTORY_LISTED } from "@/lib/artist-directory-flag";

/** Public navigation (IA v2). Mirrors the app's sections in public terms. */
const ALL_NAV = [
  { label: "How it works", href: "/#how" },
  { label: "Get Official", href: "/official" },
  { label: "Tools", href: "/services" },
  { label: "Contracts", href: "/contracts" },
  { label: "Prompts", href: "/prompts" },
  { label: "Artists", href: "/artists" },
  { label: "Directory", href: "/directory" },
  { label: "Academy", href: "/academy" },
  { label: "Pricing", href: "/pricing" },
];

const NAV = ALL_NAV.filter((item) => ARTIST_DIRECTORY_LISTED || item.href !== "/artists");

export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  const [signedIn, setSignedIn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let active = true;
    void fetch("/api/intake", { cache: "no-store" }).then(r => { if (active) setSignedIn(r.ok); }).catch(() => {});
    return () => { active = false; };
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
        scrolled || menuOpen ? "border-line bg-[rgba(255,255,255,0.94)] backdrop-blur" : "border-transparent bg-bg",
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <BrandLockup size={34} />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {NAV.map((item) => {
            const on = item.href !== "/#how" && pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "rounded-full px-3 py-2 text-sm font-medium transition-colors",
                  on ? "text-brand" : "text-ink-soft hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          <Link href={signedIn ? "/app/home" : "/login"} className="hidden rounded-full px-3 py-2 text-sm font-semibold text-ink-soft transition-colors hover:text-ink md:inline">
            {signedIn ? "My workspace" : "Log in"}
          </Link>
          <Link
            href={signedIn ? "/app/home" : "/intake"}
            className="inline-flex h-10 items-center rounded-[10px] bg-brand px-4 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
          >
            {signedIn ? "Open workspace" : "Start free"}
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
        <nav id="mobile-primary-navigation" className="border-t border-line bg-card px-4 pb-5 pt-2 lg:hidden" aria-label="Mobile primary">
          <ul className="mx-auto grid max-w-6xl">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="block border-b border-line py-3.5 font-display text-lg font-semibold text-ink">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href={signedIn ? "/app/home" : "/login"} className="block py-3.5 text-sm font-semibold text-ink-soft">
                {signedIn ? "My workspace" : "Log in"}
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
