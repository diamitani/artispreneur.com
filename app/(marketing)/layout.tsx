import { MarketingPresentation } from "@/components/marketing/MarketingPresentation";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { ArtieNudges } from "@/components/nudges/ArtieNudges";
import { AgentNudges } from "@/components/agent/AgentNudges";
import ClarityTag from "@/components/marketing/ClarityTag";
import AnalyticsConsentBanner from "@/components/marketing/AnalyticsConsentBanner";
import PwaInstall from "@/components/pwa/PwaInstall";

export default function MarketingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <MarketingPresentation><div className="flex min-h-screen flex-col bg-bg font-sans text-ink">
      <SiteHeader />
      <main id="main-content" className="flex-1">{children}</main>
      <SiteFooter />
      <ArtieNudges />
      <AgentNudges />
      <ClarityTag />
      <AnalyticsConsentBanner />
      <PwaInstall />
    </div></MarketingPresentation>
  );
}
