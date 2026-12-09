"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { ChatCircleDots, DotsThreeOutline, List, MagnifyingGlass, X } from "@phosphor-icons/react";
import { IA_SECTIONS, getSection, type SectionId } from "@/lib/ia";
import { NavigationLinks } from "./SectionNavigation";
import { navigationSection, activeNavigationHref, sectionLinks } from "@/lib/section-navigation";
import { cn } from "@/lib/utils";
import { BrandLockup } from "@/components/ui/primitives";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { SECTION_ICONS } from "./nav-icons";
import { sectionAccent } from "@/lib/section-themes";
import { CommandPalette, type PaletteSkill } from "./CommandPalette";

/** Sections on the phone tab bar; every other section lives behind "More". */
const MOBILE_TABS: SectionId[] = ["home", "agents", "catalog", "files"];

/**
 * App Shell v3 — the frame around every signed-in page.
 *
 * Desktop: left rail with all ten core sections as top-level doors; the
 * active section expands to show its pages, and the same pages run as tabs
 * under the top bar. Top bar: section name, ⌘K search, "Ask Artie".
 * Mobile: compact top bar + a bottom tab bar (four sections + "More",
 * which opens the full menu). Thumb-reachable, 390px-safe.
 */
export function AppShell({
  email,
  planLabel,
  skills,
  children,
}: {
  email?: string;
  planLabel: string;
  skills: PaletteSkill[];
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? "/app";
  const tab = useSearchParams()?.get("tab") ?? null;
  const activeId = navigationSection(pathname, tab);
  const active = activeId ? getSection(activeId) : null;
  // Full-height tools (Artie chat, a desk workspace) own the whole viewport.
  const immersive = pathname === "/app" || /^\/app\/desks\/[^/]+$/.test(pathname);
  // One sidebar rule: on Ask Artie the chat sidebar IS the rail (chats + page
  // links), so the standard rail stays out of the way. No double nav.
  const chatRoute = pathname === "/app";
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const openPalette = useCallback(() => setPaletteOpen(true), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => setDrawerOpen(false), [pathname, tab]);

  return (
    <div className="app-shell min-h-screen bg-white text-ink">
      {/* ---------------- Desktop rail ---------------- */}
      {!chatRoute ? (
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line bg-card lg:flex" aria-label="Workspace">
          <SidebarBody pathname={pathname} activeId={activeId} tab={tab} email={email} planLabel={planLabel} onSearch={openPalette} />
        </aside>
      ) : null}

      {/* ---------------- Mobile drawer ---------------- */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-[rgba(26,26,26,0.45)]" onClick={() => setDrawerOpen(false)} />
          <aside className="animate-drawer-in absolute inset-y-0 left-0 flex w-[min(20rem,86vw)] flex-col bg-card shadow-ap-xl" aria-label="Workspace">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full text-ink-soft hover:bg-muted"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarBody pathname={pathname} activeId={activeId} tab={tab} email={email} planLabel={planLabel} onSearch={openPalette} />
          </aside>
        </div>
      )}

      <div className={chatRoute ? "" : "lg:pl-64"} style={{ "--section-accent": sectionAccent(activeId) } as CSSProperties}>
        {/* ---------------- Top bar ---------------- */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-[rgba(255,255,255,0.92)] px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-full text-ink-soft hover:bg-muted lg:hidden"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            aria-expanded={drawerOpen}
          >
            <List className="h-5 w-5" />
          </button>
          <div className="lg:hidden">
            <BrandLockup href="/app/home" size={28} showWordmark={false} />
          </div>
          <p className="hidden truncate font-sans text-base font-semibold text-ink lg:block">{active?.label ?? "Workspace"}</p>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={openPalette}
              className="flex h-10 items-center gap-2 rounded-full border border-line bg-card px-3 text-sm text-ink-faint transition-colors hover:border-ink hover:text-ink sm:w-64"
              aria-label="Search pages and playbooks"
            >
              <MagnifyingGlass className="h-4 w-4" />
              <span className="hidden sm:inline">Search or run a playbook…</span>
              <kbd className="ml-auto hidden rounded border border-line px-1.5 text-[11px] sm:inline">⌘K</kbd>
            </button>
            {!chatRoute ? (
              <Link
                href="/app"
                className="hidden h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white transition-colors hover:bg-black sm:inline-flex"
              >
                <ChatCircleDots className="h-4 w-4" weight="fill" />
                Ask Artie
              </Link>
            ) : null}
          </div>
        </header>

        {active && !chatRoute && !active.flatNav && <NavigationLinks links={sectionLinks(activeId)} pathname={pathname} tab={tab} label={`${active.label} pages`} />}

        <main id="main-content" className={cn("min-h-[calc(100dvh-7rem)] lg:pb-0", !immersive && "pb-24")}>
          {children}
        </main>
      </div>

      {/* ---------------- Mobile tab bar ---------------- */}
      {!immersive && (
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {MOBILE_TABS.map((id) => {
          const s = getSection(id);
          const Icon = SECTION_ICONS[id];
          const on = id === activeId;
          return (
            <Link
              key={id}
              href={s.href}
              aria-current={on ? "page" : undefined}
              className={cn("flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold", on ? "text-brand" : "text-ink-faint")}
            >
              <Icon className="h-6 w-6" weight={on ? "fill" : "regular"} />
              {s.shortLabel}
            </Link>
          );
        })}
        {(() => {
          const on = !!activeId && !MOBILE_TABS.includes(activeId);
          const Icon = on && activeId ? SECTION_ICONS[activeId] : DotsThreeOutline;
          return (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="All sections"
              aria-expanded={drawerOpen}
              className={cn("flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold", on ? "text-brand" : "text-ink-faint")}
            >
              <Icon className="h-6 w-6" weight={on ? "fill" : "regular"} />
              {on && active ? active.shortLabel : "More"}
            </button>
          );
        })()}
      </nav>
      )}

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} skills={skills} />
    </div>
  );
}

function SidebarBody({
  pathname,
  activeId,
  tab,
  email,
  planLabel,
  onSearch,
}: {
  pathname: string;
  activeId: string | null;
  tab: string | null;
  email?: string;
  planLabel: string;
  onSearch: () => void;
}) {
  return (
    <>
      <div className="flex h-16 items-center px-5">
        <BrandLockup href="/app/home" size={34} />
      </div>

      <div className="px-3 pb-2">
        <Link
          href="/app/shop"
          className="flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-brand text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
        >
          Run a playbook
        </Link>
        <button
          type="button"
          onClick={onSearch}
          className="mt-2 flex h-10 w-full items-center gap-2 rounded-[10px] px-3 text-sm text-ink-soft transition-colors hover:bg-muted lg:hidden"
        >
          <MagnifyingGlass className="h-4 w-4" /> Search
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-2" aria-label="Sections">
        <ul className="space-y-0.5">
          {IA_SECTIONS.map((s) => {
            const Icon = SECTION_ICONS[s.id];
            const on = s.id === activeId;
            return (
              <li key={s.id}>
                <Link
                  href={s.href}
                  aria-current={on && pathname === s.href ? "page" : undefined}
                  className={cn(
                    "flex h-10 items-center gap-3 rounded-[10px] px-3 text-sm font-semibold transition-colors",
                    on ? "bg-[#f6f9fc] text-ink" : "text-ink-soft hover:bg-[#f6f9fc] hover:text-ink",
                  )}
                >
                  <Icon className={cn("h-5 w-5", on ? "text-brand" : "")} weight={on ? "fill" : "regular"} />
                  {s.label}
                </Link>
                {on && !s.flatNav && s.links.length > 1 && (
                  <ul className="mb-2 ml-[1.35rem] mt-1 space-y-0.5 border-l border-line pl-3">
                    {s.links.map((l) => {
                      const cur = activeNavigationHref(s.links, pathname, tab) === l.href;
                      return (
                        <li key={l.href}>
                          <Link
                            href={l.href}
                            aria-current={cur ? "page" : undefined}
                            className={cn(
                              "block rounded-md px-2 py-1.5 text-[13px] transition-colors",
                              cur ? "font-semibold text-brand" : "text-ink-soft hover:text-ink",
                            )}
                          >
                            {l.label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-line p-3">
        <div className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold-soft font-display text-sm font-bold text-gold-ink">
            {(email ?? "A").charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-ink" title={email}>{email ?? "Signed in"}</p>
            <p className="text-[11px] text-ink-faint">{planLabel} plan</p>
          </div>
          <SignOutButton email={email} iconOnly />
        </div>
      </div>
    </>
  );
}
