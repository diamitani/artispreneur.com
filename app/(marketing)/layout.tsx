import { MarketingPresentation } from "@/components/marketing/MarketingPresentation";
import { MarketingChrome } from "@/components/marketing/MarketingChrome";

export default function MarketingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <MarketingPresentation>
      <MarketingChrome>{children}</MarketingChrome>
    </MarketingPresentation>
  );
}
