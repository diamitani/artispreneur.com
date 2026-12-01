import type { Metadata } from "next";
import { Suspense } from "react";
import { MarketplacePage } from "@/components/marketplace/MarketplacePage";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Marketplace: hire music pros, download AI agents | Artispreneur",
  absoluteTitle: true,
  description: "Book producers, vocalists, engineers and studios through Stripe, or download Artispreneur's music business playbooks for Claude, ChatGPT, Cursor and Grok.",
  path: "/marketplace",
});

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <MarketplacePage />
    </Suspense>
  );
}
