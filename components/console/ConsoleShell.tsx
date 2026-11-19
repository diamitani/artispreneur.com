"use client";

import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import {
  ConsoleSidebar,
  ConsoleTopBar,
  MobileConsoleNav,
} from "./ConsoleSidebar";

const STORAGE_KEY = "console-sidebar-collapsed";

/**
 * The one shell for every authenticated surface: chat, projects, services,
 * overview, catalog, settings, My learning, and the course player.
 * Sidebar collapses to an icon rail; the choice persists in localStorage.
 */
export function ConsoleShell({
  email,
  children,
}: {
  email?: string;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      /* private mode — default expanded */
    }
    setReady(true);
  }, []);

  const toggle = useCallback(() => {
    setCollapsed((c) => {
      const next = !c;
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  return (
    <div className="min-h-screen bg-muted text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-ap focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <ConsoleSidebar collapsed={collapsed} email={email} />
      <div
        className={cn(
          ready && "transition-[padding] duration-200",
          collapsed ? "lg:pl-[var(--ap-rail-w)]" : "lg:pl-[var(--ap-sidebar-w)]",
        )}
      >
        <MobileConsoleNav email={email} />
        {/* Inset panel (shadcn sidebar-08 layout): content floats on the muted frame. */}
        <div className="lg:p-3 lg:pl-0">
          <div className="min-h-screen overflow-hidden bg-bg lg:min-h-[calc(100dvh-1.5rem)] lg:rounded-xl lg:border lg:border-line lg:shadow-ap">
            <ConsoleTopBar collapsed={collapsed} onToggle={toggle} email={email} />
            <main id="main-content" className="min-h-[calc(100dvh-var(--ap-topbar-h))]">{children}</main>
          </div>
        </div>
      </div>
    </div>
  );
}
