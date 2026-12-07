"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CaretDown, List, X } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { BrandLockup } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

/**
 * Slim 58px centred nav: logo left, a Product mega menu, then the four core
 * sections, get-started right. Every link points at a real route, and the
 * blurbs make no claims beyond what the product does today.
 */
const PRIMARY_NAV = [
  { label: "Marketplace", href: "/marketplace" },
  { label: "Directory", href: "/directory" },
  { label: "Academy", href: "/academy" },
  { label: "Pricing", href: "/pricing" },
];

const MEGA_MENU: Array<{
  group: string;
  links: Array<{ label: string; href: string; blurb: string }>;
}> = [
  {
    group: "Product",
    links: [
      {
        label: "Products",
        href: "/#pricing",
        blurb: "Press kits, contracts, catalogue, business and PRO registration, royalties.",
      },
      {
        label: "Platform",
        href: "/product",
        blurb: "What the workspace does, end to end.",
      },
      {
        label: "MCP",
        href: "/developers",
        blurb: "Use Artispreneur inside ChatGPT, Claude, and other AI apps.",
      },
      {
        label: "Agent",
        href: "/agents",
        blurb: "Meet Artie and your specialist artist team.",
      },
    ],
  },
  {
    group: "Start here",
    links: [
      {
        label: "Start free",
        href: "/intake",
        blurb: "Create your artist record and workspace.",
      },
      {
        label: "First setup",
        href: "/start",
        blurb: "The guided path: record, EIN, PRO, catalogue.",
      },
      {
        label: "Get official",
        href: "/official",
        blurb: "EIN, LLC, bank, and PRO setup, step by step.",
      },
    ],
  },
  {
    group: "Your music",
    links: [
      {
        label: "Catalogue",
        href: "/catalog",
        blurb: "Your tracks, metadata, and rights notes in one place.",
      },
      {
        label: "Contracts",
        href: "/contracts",
        blurb: "Split sheets and agreement templates.",
      },
      {
        label: "Royalty check",
        href: "/royalty-check",
        blurb: "See what royalties may be waiting for you.",
      },
    ],
  },
  {
    group: "Labels & teams",
    links: [
      {
        label: "Start your label",
        href: "/label",
        blurb: "Label plan options for managing artists.",
      },
      {
        label: "Managers & rosters",
        href: "/for-managers",
        blurb: "Run several artists from one place.",
      },
      {
        label: "Enterprise",
        href: "/enterprise",
        blurb: "Roll Artispreneur out across a label or management team.",
      },
    ],
  },
];

const SECONDARY_MOBILE_NAV = [
  { label: "Resources", href: "/resources" },
  { label: "News & press", href: "/press" },
];

export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  const [signedIn, setSignedIn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);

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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setMegaOpen(false);
      }
    };
    const onScroll = () => setScrolled(window.scrollY > 8);
    const onPointerDown = (e: MouseEvent) => {
      if (
        megaOpen &&
        headerRef.current &&
        !headerRef.current.contains(e.target as Node)
      ) {
        setMegaOpen(false);
      }
    };
    onScroll();
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [megaOpen]);

  useEffect(() => {
    setMenuOpen(false);
    setMegaOpen(false);
  }, [pathname]);

  return (
    <header
      ref={headerRef}
      className={cn(
        "sticky top-0 z-50 border-b transition-colors duration-200",
        scrolled || menuOpen || megaOpen
          ? "border-line bg-white/95 backdrop-blur-md"
          : "border-transparent bg-white/85 backdrop-blur-sm",
      )}
    >
      <div className="mx-auto flex h-[58px] max-w-[1120px] items-center justify-between gap-4 px-4 sm:px-6">
        <BrandLockup size={32} className="min-w-0 shrink-0 [&>span]:text-base min-[360px]:[&>span]:text-[1.15rem] min-[400px]:[&>span]:text-[1.35rem]" />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          <button
            type="button"
            aria-expanded={megaOpen}
            aria-controls="explore-mega-menu"
            onClick={() => setMegaOpen((o) => !o)}
            className={cn(
              "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
              megaOpen
                ? "bg-muted font-semibold text-brand"
                : "text-ink-soft hover:bg-muted/70 hover:text-ink",
            )}
          >
            Product
            <CaretDown
              className={cn("h-3.5 w-3.5 transition-transform", megaOpen && "rotate-180")}
              aria-hidden="true"
            />
          </button>
          {PRIMARY_NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                  active ? "bg-muted font-semibold text-brand" : "text-ink-soft hover:bg-muted/70 hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2.5">
          <Link
            href={signedIn ? "/app/home" : "/login"}
            className="hidden whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:text-ink md:inline-flex"
          >
            {signedIn ? "Workspace" : "Log in"}
          </Link>
          <Link
            href={signedIn ? "/app/rostr" : "/intake"}
            className="inline-flex h-10 items-center whitespace-nowrap rounded-full bg-brand px-3 text-sm font-semibold text-white shadow-ap transition-all hover:bg-brand-deep active:scale-[0.98] sm:px-5"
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

      {megaOpen && (
        <div
          id="explore-mega-menu"
          className="hidden border-t border-line bg-white shadow-ap-lg lg:block"
        >
          <div className="mx-auto grid max-w-[1120px] grid-cols-4 gap-8 px-6 py-8">
            {MEGA_MENU.map((group) => (
              <div key={group.group}>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">
                  {group.group}
                </p>
                <ul className="mt-4 space-y-4">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="group block"
                        onClick={() => setMegaOpen(false)}
                      >
                        <span className="text-sm font-bold text-ink transition-colors group-hover:text-brand">
                          {link.label}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-ink-soft">
                          {link.blurb}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {menuOpen && (
        <nav
          id="mobile-primary-navigation"
          className="max-h-[calc(100dvh-58px)] overflow-y-auto overscroll-contain border-t border-line bg-white px-4 pb-6 pt-3 lg:hidden"
          aria-label="Mobile primary"
        >
          <ul className="mx-auto grid max-w-[1120px] divide-y divide-line">
            {PRIMARY_NAV.filter(
              (item) => !MEGA_MENU.flatMap((g) => g.links).some((l) => l.href === item.href),
            ).map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="block py-3.5 text-base font-semibold text-ink transition-colors hover:text-brand"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            {MEGA_MENU.flatMap((group) => group.links).map((item) => (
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
