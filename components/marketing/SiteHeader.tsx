"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CaretDown, List, X } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { BrandLockup } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { ARTIST_DIRECTORY_LISTED } from "@/lib/artist-directory-flag";

interface NavLink { label: string; href: string; note: string }
interface NavGroup { label: string; links: NavLink[] }

/**
 * Public navigation (IA v4, 2026-10-17): three menus of sub-pages plus
 * Pricing, instead of nine flat links. Each panel says what a page is for.
 */
const GROUPS: NavGroup[] = [
  {
    label: "Platform",
    links: [
      { label: "How it works", href: "/#how", note: "Your AI manager and team, step by step" },
      { label: "Agents & tools", href: "/services", note: "Run a tool, get a finished deliverable" },
      { label: "Get Official", href: "/official", note: "EIN, LLC, PRO and bank setup, guided" },
      { label: "Royalty Health Check", href: "/royalty-check", note: "Free: find songs that aren't collecting" },
      { label: "Contracts", href: "/contracts", note: "Split sheets and agreements, pre-filled" },
      { label: "For labels & managers", href: "/for-managers", note: "One workspace for your whole roster" },
      { label: "For developers", href: "/developers", note: "MCP server, API and plugins" },
    ],
  },
  {
    label: "Artist Shop",
    links: [
      { label: "The Artist Shop", href: "/artist-shop", note: "Free PRO setup, EIN and catalog agents, plus your full team" },
      { label: "Hire music pros", href: "/marketplace", note: "Features, beats, mixing, studio time" },
      { label: "Agents & tools to download", href: "/marketplace?tab=downloads", note: "Use our agents in Claude, ChatGPT, Cursor or Grok" },
      { label: "Sell your services", href: "/marketplace?tab=sell", note: "List your rates and get paid through Stripe" },
    ],
  },
  {
    label: "Resources",
    links: [
      { label: "Industry directory", href: "/directory", note: "Venues, press, radio and playlist curators" },
      { label: "Playbuild", href: "/playbuild", note: "Verified Spotify playlists that take independent artists" },
      { label: "Academy", href: "/academy", note: "Short courses on the music business" },
      { label: "Articles", href: "/academy/articles", note: "Academy articles, tutorials and music business news" },
      { label: "Prompt library", href: "/prompts", note: "Copy-ready prompts for any AI tool" },
      { label: "Press", href: "/press", note: "News, product updates and our press kit" },
      ...(ARTIST_DIRECTORY_LISTED ? [{ label: "Artists", href: "/artists", note: "Public artist pages and EPKs" }] : []),
      { label: "Free tools", href: "/free", note: "Business setup checklists, no account needed" },
    ],
  },
];

function isOn(pathname: string, href: string): boolean {
  const path = href.split(/[?#]/)[0];
  return path !== "/" && pathname.startsWith(path);
}

export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  const [signedIn, setSignedIn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    let active = true;
    void fetch("/api/intake", { cache: "no-store" }).then(r => { if (active) setSignedIn(r.ok); }).catch(() => {});
    return () => { active = false; };
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setMenuOpen(false); setOpen(null); } };
    const onScroll = () => setScrolled(window.scrollY > 8);
    const onClick = (e: MouseEvent) => { if (navRef.current && !navRef.current.contains(e.target as Node)) setOpen(null); };
    onScroll();
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  useEffect(() => { setMenuOpen(false); setOpen(null); }, [pathname]);

  const hoverOpen = (label: string) => { clearTimeout(closeTimer.current); setOpen(label); };
  const hoverClose = () => { closeTimer.current = setTimeout(() => setOpen(null), 150); };

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b transition-colors duration-200",
        scrolled || menuOpen || open ? "border-line bg-[rgba(255,255,255,0.96)] backdrop-blur" : "border-transparent bg-bg",
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <BrandLockup size={34} />
        <div ref={navRef} className="hidden lg:block">
          <nav className="flex items-center gap-1" aria-label="Primary">
            {GROUPS.map((group) => {
              const id = `nav-panel-${group.label.toLowerCase()}`;
              const expanded = open === group.label;
              const active = group.links.some((l) => isOn(pathname, l.href));
              return (
                <div key={group.label} className="relative" onMouseEnter={() => hoverOpen(group.label)} onMouseLeave={hoverClose}>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={id}
                    onClick={() => setOpen(expanded ? null : group.label)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm font-medium transition-colors",
                      active || expanded ? "text-brand" : "text-ink-soft hover:text-ink",
                    )}
                  >
                    {group.label}
                    <CaretDown className={cn("h-3.5 w-3.5 transition-transform", expanded && "rotate-180")} aria-hidden="true" />
                  </button>
                  {expanded && (
                    <div id={id} className="absolute left-1/2 top-full z-50 w-[22rem] -translate-x-1/2 pt-2">
                      <ul className="rounded-ap border border-line bg-card p-2 shadow-ap-lg">
                        {group.links.map((link) => (
                          <li key={link.href}>
                            <Link
                              href={link.href}
                              aria-current={isOn(pathname, link.href) ? "page" : undefined}
                              className="block rounded-[10px] px-3 py-2.5 transition-colors hover:bg-muted focus-visible:bg-muted"
                            >
                              <span className="block text-sm font-semibold text-ink">{link.label}</span>
                              <span className="block text-xs text-ink-soft">{link.note}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
            <Link
              href="/pricing"
              aria-current={isOn(pathname, "/pricing") ? "page" : undefined}
              className={cn(
                "rounded-full px-3 py-2 text-sm font-medium transition-colors",
                isOn(pathname, "/pricing") ? "text-brand" : "text-ink-soft hover:text-ink",
              )}
            >
              Pricing
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <Link href={signedIn ? "/app/home" : "/login"} className="hidden rounded-full px-3 py-2 text-sm font-semibold text-ink-soft transition-colors hover:text-ink md:inline">
            {signedIn ? "My workspace" : "Log in"}
          </Link>
          <Link
            href={signedIn ? "/app/home" : "/intake"}
            className="inline-flex h-10 items-center whitespace-nowrap rounded-[10px] bg-brand px-4 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
          >
            {signedIn ? <><span className="sm:hidden">Workspace</span><span className="hidden sm:inline">Open workspace</span></> : "Start free"}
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
        <nav id="mobile-primary-navigation" className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-line bg-card px-4 pb-6 pt-2 lg:hidden" aria-label="Mobile primary">
          <div className="mx-auto grid max-w-6xl gap-4">
            {GROUPS.map((group) => (
              <section key={group.label}>
                <h2 className="pt-3 text-xs font-semibold uppercase tracking-[0.14em] text-brand">{group.label}</h2>
                <ul>
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="block border-b border-line py-3">
                        <span className="block font-display text-lg font-semibold text-ink">{link.label}</span>
                        <span className="block text-xs text-ink-soft">{link.note}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            <ul>
              <li><Link href="/pricing" className="block border-b border-line py-3 font-display text-lg font-semibold text-ink">Pricing</Link></li>
              <li>
                <Link href={signedIn ? "/app/home" : "/login"} className="block py-3 text-sm font-semibold text-ink-soft">
                  {signedIn ? "My workspace" : "Log in"}
                </Link>
              </li>
            </ul>
          </div>
        </nav>
      )}
    </header>
  );
}
