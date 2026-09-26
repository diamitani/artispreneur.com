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
    <div className="min-h-screen bg-bg text-ink">
      <ConsoleSidebar collapsed={collapsed} email={email} />
      <div
        className={cn(
          ready && "transition-[padding] duration-200",
          collapsed ? "lg:pl-[76px]" : "lg:pl-72",
        )}
      >
        <MobileConsoleNav email={email} />
        <ConsoleTopBar collapsed={collapsed} onToggle={toggle} email={email} />
        <main id="main-content" className="min-h-[calc(100dvh-3.5rem)]">{children}</main>
      </div>
    </div>
  );
}
