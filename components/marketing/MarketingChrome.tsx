"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { ArtieNudges } from "@/components/nudges/ArtieNudges";
import { AgentNudges } from "@/components/agent/AgentNudges";
import ClarityTag from "@/components/marketing/ClarityTag";
import AnalyticsConsentBanner from "@/components/marketing/AnalyticsConsentBanner";
import PwaInstall from "@/components/pwa/PwaInstall";

const BARE_PATHS = new Set(["/investors", "/investirs"]);

export function MarketingChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname && BARE_PATHS.has(pathname)) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg font-sans text-ink">
      <SiteHeader />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <ArtieNudges />
      <AgentNudges />
      <ClarityTag />
      <AnalyticsConsentBanner />
      <PwaInstall />
    </div>
  );
}
